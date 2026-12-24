#!/usr/bin/env python3
"""Cut the Settling map (slides 09-12) into stackable layers.

Run it after tools/build_slides.py has rebuilt the slides. It reads
images/slides/settling/09-12.webp and writes images/slides/settling/layers/:

  aerial, map            opaque bases, with the influence rings painted out
  rings, rail, brown-line   transparent, placed above the base
  old-city, industry     flat tints, blended with "multiply" (see css/slides.css)

The rings are on all four slides, so their position comes from the existing
rings.webp. If the rings themselves ever move, that file has to be redrawn.

Usage:  pip install pillow numpy opencv-python-headless
        python3 tools/build_map_layers.py
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

DIR = Path(__file__).resolve().parent.parent / "images" / "slides" / "settling"
OUT = DIR / "layers"
BOX = (862, 253, 1956, 1316)  # the map on the 2732x1536 slide; same as "rect" in transitions.json

# the site outline, in layer pixels: kept when a ring runs along it
SITE = [(314, 260), (785, 106), (981, 383), (620, 552), (432, 726), (415, 719), (321, 958), (140, 849), (257, 650), (294, 461)]


def tidy(mask, close, min_area):
    """Drop stray pixels: join gaps up to `close` px, keep big blobs only."""
    joined = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((close, close), np.uint8))
    _, lab, stats, _ = cv2.connectedComponentsWithStats(joined)
    big = [i for i in range(1, len(stats)) if stats[i, cv2.CC_STAT_AREA] >= min_area]
    return np.isin(lab, big)


def fill(mask):
    out = np.zeros(mask.shape, np.uint8)
    contours, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(out, contours, -1, 1, cv2.FILLED)
    return cv2.morphologyEx(out, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0


def main():
    maps = {n: np.asarray(Image.open(DIR / f"{n:02d}.webp").convert("RGB").crop(BOX)) for n in (9, 10, 11, 12)}
    h, w = maps[9].shape[:2]
    old = np.asarray(Image.open(OUT / "rings.webp").convert("RGBA").resize((w, h)))[:, :, 3]
    band = cv2.dilate((old > 90).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0

    # ring pixels: the darkest thing inside the band, on the light map
    site = np.zeros((h, w), np.uint8)
    cv2.polylines(site, [np.array(SITE)], True, 1, 11)
    dark = band & (maps[10].max(axis=2) < 112) & (site == 0)
    hole = (cv2.dilate(dark.astype(np.uint8), np.ones((5, 5), np.uint8))).astype(np.uint8) * (site == 0)
    clean = {n: cv2.inpaint(m, hole, 4, cv2.INPAINT_TELEA) for n, m in maps.items()}

    ink = 1 - maps[10].max(axis=2) / np.maximum(clean[10].max(axis=2), 1).astype(float)
    ink = np.where(hole > 0, np.clip(ink, 0, 1), 0)

    def diff(a, b):
        return np.abs(clean[a].astype(int) - clean[b].astype(int)).max(axis=2)

    # lines added on slide 11
    axes = diff(10, 11) > 20
    rgb = clean[11].astype(int)
    khaki = (rgb[:, :, 0] - rgb[:, :, 2] > 18) & (rgb[:, :, 0] >= rgb[:, :, 1])
    khaki = cv2.dilate(khaki.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0

    rail = tidy(axes & ~khaki, 5, 4000)
    near_rail = cv2.dilate((rail & axes).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0

    def line(mask, close, area):
        keep = tidy(mask, close, area) & cv2.dilate(mask.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        alpha = cv2.GaussianBlur((keep * 255).astype(np.uint8), (3, 3), 0)
        return np.dstack([clean[11], alpha])

    # areas tinted on slide 12: old city on the west, industry on the east
    xx = np.mgrid[0:h, 0:w][1]
    tinted = diff(11, 12) > 9
    ratio = np.clip(clean[12] / np.maximum(clean[11], 1).astype(float) * 255, 0, 255).astype(np.uint8)
    ratio = cv2.medianBlur(ratio, 31)

    def tint(side):
        region = fill(tidy(tinted & side, 7, 20000))
        return np.dstack([ratio, cv2.GaussianBlur((region * 255).astype(np.uint8), (3, 3), 0)])

    layers = {
        "aerial": clean[9],
        "map": clean[10],
        "rings": np.dstack([np.zeros((h, w, 3), np.uint8), (ink * 255).astype(np.uint8)]),
        "rail": line(axes & ~khaki, 5, 4000),
        "brown-line": line(axes & (khaki | ~near_rail), 13, 250),
        "old-city": tint(xx < w * 0.45),
        "industry": tint(xx >= w * 0.45),
    }
    OUT.mkdir(parents=True, exist_ok=True)
    for name, arr in layers.items():
        Image.fromarray(arr).save(OUT / f"{name}.webp", "WEBP", quality=92, method=6)
    print("map layers", w, "x", h)


if __name__ == "__main__":
    main()
