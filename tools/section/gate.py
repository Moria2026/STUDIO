# Arched gateway beside the Great Mosque (green dome behind), street elevation.
# From Moria's photo (27 Nov 2026, PXL_20261127_074021073). Dimensions are estimates, not measured.
import sys, math; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(60, 560); X, Y = S.X, S.Y
W, H = 7.2, 4.55
# 1 the dome behind, drawn first so the wall hides its lower half
dc, dr, dy = 4.4, 1.7, H - 0.4
dome = [(dc + dr*math.cos(math.pi*i/40), dy + 0.95*dr*math.sin(math.pi*i/40)) for i in range(41)]
S.path(S.pts(dome, True), W_SEC, PAPER)
# 2 wall block with a row of small merlons along the top, as one closed outline
top = [(0, H)]
k, step = 0, 0.32
x = 0.08
while x + 0.16 < W:
    top += [(x, H), (x, H + 0.16), (x + 0.16, H + 0.16), (x + 0.16, H)]
    x += step
top += [(W, H)]
wall = [(0, 0)] + top + [(W, 0)]
S.path(S.pts(wall, True), W_OUT, PAPER)
# 3 the arch: a slightly pointed outer ring and its recess
a0, a1, ys = 2.25, 5.15, 1.75
outer = pointed(a0 - 0.42, a1 + 0.42, ys, 0.6)
inner = pointed(a0, a1, ys, 0.6)
ring = [(a0 - 0.42, 0)] + outer + [(a1 + 0.42, 0), (a1, 0)] + inner[::-1] + [(a0, 0)]
recess = [(a0, 0)] + inner + [(a1, 0)]
# courses on the wall, kept out of the arch opening (evenodd clip)
S.clip('wallc', S.pts(wall, True) + ' ' + S.pts([(a0 - 0.42, 0)] + outer + [(a1 + 0.42, 0)], True), 'evenodd')
y = 0
while True:
    y += 0.38
    if y >= H - 0.05: break
    S.path(f'M{X(0)} {Y(y)} H{X(W)}', W_TEX, extra='clip-path="url(#wallc)"')
S.path(S.pts(ring, True), W_OUT, PAPER)
# voussoir joints: radial lines across the ring
cx = (a0 + a1)/2
for t in [i/12 for i in range(1, 12)]:
    i = int(t*(len(inner) - 1))
    (xa, ya), (xb, yb) = inner[i], outer[i]
    S.path(f'M{X(xa)} {Y(ya)} L{X(xb)} {Y(yb)}', W_TEX)
# recess back wall, then the blocked doorway in it and a small rosette above
S.path(S.pts(recess, True), W_SEC, EARTH)
d0, d1, dh = 2.98, 4.65, 2.55
S.rect(d0, 0, d1, dh, W_SEC, PAPER)
S.clip('door', S.pts([(d0, 0), (d1, 0), (d1, dh), (d0, dh)], True))
y = 0
while True:
    y += 0.3
    if y >= dh - 0.05: break
    S.path(f'M{X(d0)} {Y(y)} H{X(d1)}', W_TEX, extra='clip-path="url(#door)"')
S.el.append(f'<circle cx="{X(cx)}" cy="{Y(3.25)}" r="{0.13*M}" fill="{PAPER}" stroke="{INK}" stroke-width="{W_SEC}" vector-effect="non-scaling-stroke"/>')
# 4 ground
S.ground(-1.5, W + 1.5)
S.scalebar(0, -1.4)
S.save(HERE + '/build/mosque-gate_elevation.svg', dy + dr + 0.8, -2.2, W + 2)
print('ok')
