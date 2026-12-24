#!/usr/bin/env python3
"""Build slide images for the presentation-style tabs from docs/research-slides.pdf.

Content is rendered exactly as in the PDF. The only things removed are the
turquoise editing-note boxes (and the text inside them) that the author drew
on top of some pages; pages marked with a big turquoise X are skipped.

Optional --originals DIR: the PDF only embeds low-resolution copies of the
pictures. tools/source-map.json says which original file (looked up by name
under DIR, which stays outside the repo) each embedded picture came from and
how it is framed. Each one is re-cut from the original at higher resolution,
in exactly the same frame, so the slide content does not change.

Preferred: --pdf FILE, a full-quality export (300 ppi, transparency kept) of the
InDesign file made for the app. The file stays outside the repo; docs/ holds a
reduced copy of it. --originals only works with the older low-resolution PDF
that source-map.json was made for.

Usage:  pip install pymupdf pillow numpy opencv-python-headless
        python3 tools/build_slides.py [--pdf FILE | --originals DIR] [--alt FILE]
Needs `pdftotext` (poppler) for the alt text of pages not covered by --alt.
"""
import argparse, hashlib, io, json, re, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "docs" / "research-slides.pdf"

# Page ranges per tab, as decided by the project owner (1-based PDF pages).
TABS = {
    "metro": range(1, 9),
    "settling": range(9, 19),
    "history": range(19, 70),
}
# Skipped pages: marked with a big turquoise X by the author, or (5) only a
# title plus an editing note.
SKIP = {5, 13, 16, 17, 20, 22, 45}

WIDTH_PX = 2732  # 2x the 1366pt page width

# The only PDF whose picture ids match tools/source-map.json.
ORIGINALS_PDF_SHA256 = "3a5055928549f06675cc0a3493d4f889aa98398369fcbf497ea1fff481477fd7"

# Editing notes: turquoise fill, then the note text, then a black outline.
NOTE_RE = re.compile(rb"\.17 \.81 \.746 scn.*? ET (/CS\d+ CS 0 0 0 SCN 4 M )?[-\d. ]+ re S ", re.S)


def strip_notes(doc, page):
    page.clean_contents()
    xrefs = page.get_contents()
    assert len(xrefs) == 1, f"page {page.number + 1}: unexpected content streams"
    data = doc.xref_stream(xrefs[0])
    # Drop the box, its text and its outline, but keep the graphics-state setup
    # (black fill, stroke colour space) that later content may rely on.
    new, n = NOTE_RE.subn(lambda m: b"0 0 0 scn " + (m.group(1) or b""), data)
    if n:
        doc.update_stream(xrefs[0], new)
    return n


def load_original(files, entry):
    """Original as a BGR array, in the same coordinates the map was made in."""
    import cv2
    path = files[entry["file"]]
    if "pdf_page" not in entry:
        return cv2.imread(str(path), cv2.IMREAD_COLOR)
    page = pymupdf.open(path)[entry["pdf_page"]]
    z = entry["zoom"]
    pix = page.get_pixmap(matrix=pymupdf.Matrix(z, z), colorspace=pymupdf.csRGB, alpha=False)
    rgb = np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w, 3)
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)


def apply_originals(doc, originals):
    """Swap the low-res embedded pictures for re-cuts of the original files."""
    import cv2
    files = {}
    for f in Path(originals).rglob("*"):
        if f.is_file():
            files.setdefault(f.name, f)
    entries = json.loads((ROOT / "tools" / "source-map.json").read_text(encoding="utf-8"))
    done = 0
    for e in entries:
        if e["file"] not in files:
            print("missing original:", e["file"], "(page", e["page"], ")")
            continue
        x, page = e["xref"], doc[e["page"] - 1]
        info = next(i for i in page.get_image_info(xrefs=True) if i["xref"] == x)
        pix = pymupdf.Pixmap(doc, x)
        if pix.colorspace is None or pix.colorspace.n != 3:
            pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
        w, h = pix.w, pix.h
        emb = cv2.cvtColor(np.frombuffer(pix.samples, np.uint8).reshape(h, w, pix.n)[:, :, :3], cv2.COLOR_RGB2BGR)
        H = np.array(e["H"])  # embedded pixels -> original pixels
        sc = float(np.sqrt(abs(np.linalg.det(H[:2, :2]))))
        # 2 px per PDF point on the slide, plus a margin, never above the original's detail
        k = min(sc, (info["bbox"][2] - info["bbox"][0]) * 2 * 1.25 / w, 4096 / max(w, h))
        if k < 1.25:
            continue
        orig = load_original(files, e)
        r = k / sc
        if r < 0.67:  # pre-shrink so the warp samples near 1:1
            orig = cv2.resize(orig, None, fx=r, fy=r, interpolation=cv2.INTER_AREA)
            H = np.diag([r, r, 1]) @ H
        else:
            r = 1.0
        wo, ho = round(w * k), round(h * k)
        M = H @ np.diag([1 / k, 1 / k, 1])
        flags = cv2.WARP_INVERSE_MAP | cv2.INTER_CUBIC
        warped = cv2.warpPerspective(orig, M, (wo, ho), flags=flags, borderMode=cv2.BORDER_REPLICATE)
        ones = np.full(orig.shape[:2], 255, np.uint8)
        valid = cv2.warpPerspective(ones, M, (wo, ho), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR) > 250
        valid = cv2.erode(valid.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        base = cv2.resize(emb, (wo, ho), interpolation=cv2.INTER_CUBIC)
        # sanity: the re-cut must look like the embedded picture (same colours, same place)
        a = cv2.GaussianBlur(cv2.resize(warped, (w, h), interpolation=cv2.INTER_AREA), (0, 0), 2).astype(float)
        b = cv2.GaussianBlur(emb, (0, 0), 2).astype(float)
        diff = float(np.abs(a - b)[cv2.resize(valid.astype(np.uint8), (w, h)).astype(bool)].mean())
        if diff > 30:
            print(f"skip page {e['page']} xref {x}: differs from the embedded picture ({diff:.0f})")
            continue
        out = np.where(valid[:, :, None], warped, base)
        rgb = np.ascontiguousarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))
        newpix = pymupdf.Pixmap(pymupdf.csRGB, wo, ho, rgb.tobytes(), False)
        smask = doc.xref_get_key(x, "SMask")
        if smask[0] == "xref":
            m = pymupdf.Pixmap(doc, int(smask[1].split()[0]))
            alpha = cv2.resize(np.frombuffer(m.samples, np.uint8).reshape(m.h, m.w), (wo, ho), interpolation=cv2.INTER_CUBIC)
            rgba = np.dstack([rgb, alpha])
            newpix = pymupdf.Pixmap(pymupdf.csRGB, wo, ho, np.ascontiguousarray(rgba).tobytes(), True)
        page.replace_image(x, pixmap=newpix)
        done += 1
    print(f"replaced {done} of {len(entries)} embedded pictures with the originals")


def edge_color(img):
    """Background for letterboxing: the corner colour if all 4 corners agree, else white."""
    w, h = img.size
    pts = [img.getpixel(xy) for xy in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3))]
    if all(max(abs(a - b) for a, b in zip(pts[0], q)) < 14 for q in pts):
        return "#%02x%02x%02x" % pts[0]
    return "#ffffff"


def to_webp(pix):
    img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
    out = io.BytesIO()
    img.save(out, "WEBP", quality=92, method=6)
    return out.getvalue(), edge_color(img)


def render(job):
    pdf, num = job
    with pymupdf.open(pdf) as doc:
        page = doc[num - 1]
        zoom = WIDTH_PX / page.rect.width
        return to_webp(page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False))


def main():
    ap = argparse.ArgumentParser()
    src = ap.add_mutually_exclusive_group()
    src.add_argument("--pdf", help="full-quality PDF export to render instead of docs/research-slides.pdf")
    src.add_argument("--originals", help="local folder with the original image/PDF files (kept outside the repo)")
    ap.add_argument("--alt", help='JSON {"page": "text"} taken from the InDesign text frames, used as alt text '
                    "(pdftotext would also pick up the lettering inside placed drawings)")
    args = ap.parse_args()
    alts = json.loads(Path(args.alt).read_text(encoding="utf-8-sig")) if args.alt else {}
    if args.originals and hashlib.sha256(PDF.read_bytes()).hexdigest() != ORIGINALS_PDF_SHA256:
        sys.exit("--originals does not fit the current docs/research-slides.pdf; use --pdf")
    doc = pymupdf.open(args.pdf or PDF)
    if args.originals:
        apply_originals(doc, args.originals)
    removed = {}
    # In a --pdf export the notes are already hidden in the InDesign file.
    for page in [] if args.pdf else doc:
        n = strip_notes(doc, page)
        if n:
            removed[page.number + 1] = n
    with tempfile.TemporaryDirectory() as td:
        clean_pdf = Path(td) / "clean.pdf"
        doc.save(clean_pdf)
        nums = [n for pages in TABS.values() for n in pages if n not in SKIP]
        with ProcessPoolExecutor(max_workers=4) as pool:
            images = dict(zip(nums, pool.map(render, [(str(clean_pdf), n) for n in nums])))
        for tab, pages in TABS.items():
            outdir = ROOT / "images" / "slides" / tab
            outdir.mkdir(parents=True, exist_ok=True)
            for old in outdir.glob("*.webp"):
                old.unlink()
            slides = []
            for num in pages:
                if num in SKIP:
                    continue
                name = f"{num:02d}.webp"
                data, bg = images[num]
                (outdir / name).write_bytes(data)
                if str(num) in alts:
                    alt = alts[str(num)]
                else:
                    alt = subprocess.run(
                        ["pdftotext", "-f", str(num), "-l", str(num), "-layout", str(clean_pdf), "-"],
                        capture_output=True, encoding="utf-8", check=True,
                    ).stdout
                    alt = " ".join(alt.replace("\u202b", "").replace("\u202c", "").replace("\u202a", "").split())
                slides.append({"page": num, "src": f"images/slides/{tab}/{name}", "bg": bg, "alt": alt})
            (ROOT / "data" / "slides" / f"{tab}.json").write_text(
                json.dumps({"tab": tab, "slides": slides}, ensure_ascii=False, indent=1) + "\n",
                encoding="utf-8",
                newline="\n",
            )
            print(tab, len(slides), "slides")
    print("notes removed on pages:", removed)


if __name__ == "__main__":
    sys.exit(main())
