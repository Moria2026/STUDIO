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

Usage:  pip install pymupdf pillow numpy opencv-python-headless
        python3 tools/build_slides.py [--originals DIR] [--pages 9-12]

--pages rebuilds only those PDF pages, and leaves every other slide and the
JSON files untouched. The Settling maps (pages 9-12) are also cut into
transparent layers, in images/slides/settling/layers/.
Needs `pdftotext` (poppler) for the alt text.
"""
import argparse, io, json, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import pymupdf
from PIL import Image, ImageFilter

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


# Settling maps (pages 9-12): the influence-rings picture is embedded opaque and
# hides the map below it. These are its strips, top to bottom.
RINGS = [845, 841, 837, 842, 835, 833, 836, 834, 846]
MAP_PAGES = (9, 10, 11, 12)
MAP_RECT = (431.0, 126.4, 978.2, 658.3)  # PDF points
LAYER_ZOOM = 2


def multiply_rings(doc, page):
    """Blend the rings over the map instead of letting them cover it."""
    x = page.get_contents()[0]
    data = doc.xref_stream(x)
    gs = doc.get_new_xref()
    doc.update_object(gs, "<</Type/ExtGState/BM/Multiply/ca 1/CA 1>>")
    doc.xref_set_key(page.xref, "Resources/ExtGState/GSrings", f"{gs} 0 R")
    for img in page.get_images(full=True):
        if img[0] in RINGS:
            draw = b"/" + img[7].encode() + b" Do"
            assert data.count(draw) == 1, draw
            data = data.replace(draw, b"/GSrings gs " + draw)
    doc.update_stream(x, data)


def tidy(mask, close, min_area, solid=False):
    """Drop stray pixels: join gaps up to `close` px, keep big blobs only."""
    import cv2
    m = mask.astype(np.uint8)
    joined = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((close, close), np.uint8))
    _, lab, stats, _ = cv2.connectedComponentsWithStats(joined)
    big = np.isin(lab, [i for i in range(1, len(stats)) if stats[i, cv2.CC_STAT_AREA] >= min_area])
    if not solid:
        return (big & mask) * np.uint8(255)
    out = np.zeros_like(m)  # fill the holes inside the area
    contours, _ = cv2.findContours(big.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(out, contours, -1, 255, cv2.FILLED)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))
    return cv2.morphologyEx(out, cv2.MORPH_OPEN, k)


def build_map_layers():
    """Cut pages 9-12 into stackable layers that share one frame."""
    doc = pymupdf.open(PDF)
    maps = {}
    for num in MAP_PAGES:
        page = doc[num - 1]
        page.clean_contents()
        x = page.get_contents()[0]
        data = doc.xref_stream(x)
        for img in page.get_images(full=True):
            if img[0] in RINGS:
                data = data.replace(b"/" + img[7].encode() + b" Do", b"")
        doc.update_stream(x, data)
        pix = page.get_pixmap(matrix=pymupdf.Matrix(LAYER_ZOOM, LAYER_ZOOM), clip=pymupdf.Rect(MAP_RECT), alpha=False)
        maps[num] = np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w, 3)
    h, w = maps[9].shape[:2]

    strips = [pymupdf.Pixmap(pymupdf.csGRAY, pymupdf.Pixmap(doc, x)) for x in RINGS]
    ink = 255 - np.vstack([np.frombuffer(s.samples, np.uint8).reshape(s.h, s.w) for s in strips])
    ink = np.asarray(Image.fromarray(ink).resize((w, h), Image.LANCZOS))

    def changed(a, b, limit):  # pixels that page b adds on top of page a
        return np.abs(maps[a].astype(int) - maps[b].astype(int)).max(axis=2) > limit

    _, xx = np.mgrid[0:h, 0:w]
    axes, areas = changed(10, 11, 24), changed(11, 12, 14)
    rgb = maps[11].astype(int)
    brown = (rgb[:, :, 0] - rgb[:, :, 2] > 12) & (rgb[:, :, 0] >= rgb[:, :, 1])
    brown = np.asarray(Image.fromarray(brown).filter(ImageFilter.MaxFilter(5)))
    layers = {
        "aerial": maps[9],
        "map": maps[10],
        "rings": np.dstack([np.zeros((h, w, 3), np.uint8), ink]),
        "rail": np.dstack([maps[11], tidy(axes & ~brown, 3, 6000)]),
        "brown-line": np.dstack([maps[11], tidy(axes & brown, 13, 400)]),
        # the two areas do not touch: old city on the west, industry on the east
        "old-city": np.dstack([maps[12], tidy(areas & (xx < w * 0.45), 9, 20000, solid=True)]),
        "industry": np.dstack([maps[12], tidy(areas & (xx >= w * 0.45), 9, 20000, solid=True)]),
    }
    outdir = ROOT / "images" / "slides" / "settling" / "layers"
    outdir.mkdir(parents=True, exist_ok=True)
    for name, arr in layers.items():
        Image.fromarray(arr).save(outdir / f"{name}.webp", "WEBP", quality=90, method=6)
    print("map layers", w, "x", h)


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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--originals", help="local folder with the original image/PDF files (kept outside the repo)")
    ap.add_argument("--pages", help="rebuild only these PDF pages, e.g. 9-12")
    args = ap.parse_args()
    only = None
    if args.pages:
        a, _, b = args.pages.partition("-")
        only = range(int(a), int(b or a) + 1)
    doc = pymupdf.open(PDF)
    if args.originals:
        apply_originals(doc, args.originals)
    removed = {}
    for page in doc:
        n = strip_notes(doc, page)
        if n:
            removed[page.number + 1] = n
        if page.number + 1 in MAP_PAGES:
            multiply_rings(doc, page)
    with tempfile.TemporaryDirectory() as td:
        clean_pdf = Path(td) / "clean.pdf"
        doc.save(clean_pdf)
        for tab, pages in TABS.items():
            outdir = ROOT / "images" / "slides" / tab
            outdir.mkdir(parents=True, exist_ok=True)
            for old in outdir.glob("*.webp") if only is None else ():
                old.unlink()
            slides = []
            for num in pages:
                if num in SKIP or (only is not None and num not in only):
                    continue
                page = doc[num - 1]
                zoom = WIDTH_PX / page.rect.width
                pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
                name = f"{num:02d}.webp"
                data, bg = to_webp(pix)
                (outdir / name).write_bytes(data)
                if only is not None:
                    continue
                alt = subprocess.run(
                    ["pdftotext", "-f", str(num), "-l", str(num), "-layout", str(clean_pdf), "-"],
                    capture_output=True, text=True, check=True,
                ).stdout
                alt = " ".join(alt.replace("\u202b", "").replace("\u202c", "").replace("\u202a", "").split())
                slides.append({"page": num, "src": f"images/slides/{tab}/{name}", "bg": bg, "alt": alt})
            if only is not None:
                continue
            (ROOT / "data" / "slides" / f"{tab}.json").write_text(
                json.dumps({"tab": tab, "slides": slides}, ensure_ascii=False, indent=1) + "\n",
                encoding="utf-8",
            )
            print(tab, len(slides), "slides")
    if only is None or set(only) & set(MAP_PAGES):
        build_map_layers()
    print("notes removed on pages:", removed)


if __name__ == "__main__":
    sys.exit(main())
