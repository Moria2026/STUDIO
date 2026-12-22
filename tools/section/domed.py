# Two-storey Ottoman stone building with a dome, old city (by the marble yard, the minaret behind),
# street elevation behind the site hoarding. From Moria's photos (27 Nov 2026, PXL_20261127_073451803, 073633707).
# Dimensions are estimates from the photos, not measured. The building is not identified by name.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import *; from bits import *
S = Sheet(60, 560); X, Y = S.X, S.Y
W, H, F = 13.0, 8.3, 4.4
# 1 dome on the left part, behind the parapet: drum then a shallow dome
dc, dr = 3.6, 2.9
S.rect(dc - dr - 0.1, H, dc + dr + 0.1, H + 0.6, W_OUT, PAPER)
dome = [(dc + dr*math.cos(math.pi*i/40), H + 0.6 + 0.62*dr*math.sin(math.pi*i/40)) for i in range(41)]
S.path(S.pts(dome, True), W_OUT, PAPER)
# 2 main block, its ragged parapet in one outline
top = [(0, H), (1.0, H + 0.15), (W - 3.0, H + 0.15), (W - 2.2, H - 0.1), (W - 1.0, H + 0.1), (W, H)]
body = [(0, 0)] + top + [(W, 0)]
S.path(S.pts(body, True), W_OUT, PAPER)
holes = []
win = [(5.6, 6.5), (7.1, 8.0), (10.0, 10.9)]
for a, b in win: holes.append([(a, F + 1.2), (b, F + 1.2), (b, F + 2.7), (a, F + 2.7)])
courses(S, body, 0, W, 0, H + 0.2, 0.36, holes)
S.path(f'M{X(0)} {Y(F)} H{X(W)}', W_SEC)                       # floor band
for a, b in win:                                              # empty openings, frames gone
    S.rect(a, F + 1.2, b, F + 2.7, W_OUT, PAPER)
    S.rect(a - 0.15, F + 2.7, b + 0.15, F + 2.95, W_SEC, PAPER)
# ground-floor pointed arch (seen over the hoarding)
a0, a1 = 8.0, 11.8
arch = [(a0, 0)] + pointed(a0, a1, 1.6, 0.6) + [(a1, 0)]
S.path(S.pts(arch, True), W_OUT, PAPER)
# 3 site hoarding in front, corrugated
S.rect(-0.6, 0, W + 0.8, 2.3, W_OUT, PAPER)
xx = -0.6 + 0.15
while xx < W + 0.8 - 0.05:
    S.path(f'M{X(xx)} {Y(0)} V{Y(2.3)}', W_TEX); xx += 0.15
S.ground(-2.0, W + 2.0)
S.scalebar(0, -1.4)
S.save(os.path.dirname(os.path.abspath(__file__)) + '/build/domed-ottoman_elevation.svg', H + 3.2, -2.2, W + 2.6)
print('ok')
