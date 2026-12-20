#!/usr/bin/env python3
"""Build slide images for the presentation-style tabs from docs/research-slides.pdf.

Content is rendered exactly as in the PDF. The only things removed are the
turquoise editing-note boxes (and the text inside them) that the author drew
on top of some pages; pages marked with a big turquoise X are skipped.

Usage:  pip install pymupdf pillow && python3 tools/build_slides.py
Needs `pdftotext` (poppler) for the alt text.
"""
import io, json, re, subprocess, sys, tempfile
from pathlib import Path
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
    doc = pymupdf.open(PDF)
    removed = {}
    for page in doc:
        n = strip_notes(doc, page)
        if n:
            removed[page.number + 1] = n
    with tempfile.TemporaryDirectory() as td:
        clean_pdf = Path(td) / "clean.pdf"
        doc.save(clean_pdf)
        for tab, pages in TABS.items():
            outdir = ROOT / "images" / "slides" / tab
            outdir.mkdir(parents=True, exist_ok=True)
            for old in outdir.glob("*.webp"):
                old.unlink()
            slides = []
            for num in pages:
                if num in SKIP:
                    continue
                page = doc[num - 1]
                zoom = WIDTH_PX / page.rect.width
                pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
                name = f"{num:02d}.webp"
                data, bg = to_webp(pix)
                (outdir / name).write_bytes(data)
                alt = subprocess.run(
                    ["pdftotext", "-f", str(num), "-l", str(num), "-layout", str(clean_pdf), "-"],
                    capture_output=True, text=True, check=True,
                ).stdout
                alt = " ".join(alt.replace("\u202b", "").replace("\u202c", "").replace("\u202a", "").split())
                slides.append({"page": num, "src": f"images/slides/{tab}/{name}", "bg": bg, "alt": alt})
            (ROOT / "data" / "slides" / f"{tab}.json").write_text(
                json.dumps({"tab": tab, "slides": slides}, ensure_ascii=False, indent=1) + "\n",
                encoding="utf-8",
            )
            print(tab, len(slides), "slides")
    print("notes removed on pages:", removed)


if __name__ == "__main__":
    sys.exit(main())
