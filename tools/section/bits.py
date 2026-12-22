# Small shared pieces for the street elevations added on Dec 22 (stone courses, windows, doors, shutters).
import math
from style import *
_n = [0]
def courses(S, outline, x0, x1, y0, y1, h=0.38, holes=()):
    """Horizontal stone courses clipped to a closed outline (list of points); holes are outlines kept clear."""
    _n[0] += 1; cid = f'c{_n[0]}'
    d = S.pts(outline, True) + ''.join(' ' + S.pts(o, True) for o in holes)
    S.clip(cid, d, 'evenodd')
    y = y0 + h
    while y < y1 - 0.05:
        S.path(f'M{S.X(x0)} {S.Y(y)} H{S.X(x1)}', W_TEX, extra=f'clip-path="url(#{cid})"'); y += h
def window(S, x0, y0, x1, y1, bars=3, sill=True, frame=True):
    if sill: S.rect(x0 - 0.12, y0 - 0.14, x1 + 0.12, y0, W_SEC)
    S.rect(x0, y0, x1, y1, W_OUT, PAPER)
    for k in range(1, bars + 1):
        xx = x0 + k*(x1 - x0)/(bars + 1)
        S.path(f'M{S.X(xx)} {S.Y(y0)} V{S.Y(y1)}', W_TEX)
    if frame: S.path(f'M{S.X(x0)} {S.Y((y0 + y1)/2)} H{S.X(x1)}', W_TEX)
def shutter(S, x0, y0, x1, y1, step=0.12):
    S.rect(x0, y0, x1, y1, W_OUT, PAPER)
    y = y0 + step
    while y < y1 - 0.02:
        S.path(f'M{S.X(x0)} {S.Y(y)} H{S.X(x1)}', W_TEX); y += step
def door(S, x0, x1, h, leaves=2, diamonds=False):
    S.rect(x0, 0, x1, h, W_OUT, PAPER)
    if leaves == 2:
        m = (x0 + x1)/2; S.path(f'M{S.X(m)} {S.Y(0)} V{S.Y(h)}', W_SEC)
        cs = [(x0 + m)/2, (m + x1)/2]
    else: cs = [(x0 + x1)/2]
    if diamonds:
        for c in cs:
            for cy in (h*0.3, h*0.68):
                r = min(0.22, (x1 - x0)/(4*leaves) + 0.05)
                S.path(S.pts([(c, cy - r*1.6), (c + r, cy), (c, cy + r*1.6), (c - r, cy)], True), W_TEX)
def rail(S, x0, x1, y, h=0.9, n=None):
    S.path(f'M{S.X(x0)} {S.Y(y + h)} H{S.X(x1)}', W_SEC)
    k = n or max(2, int((x1 - x0)/0.12))
    for i in range(k + 1):
        xx = x0 + i*(x1 - x0)/k
        S.path(f'M{S.X(xx)} {S.Y(y)} V{S.Y(y + h)}', W_TEX)
