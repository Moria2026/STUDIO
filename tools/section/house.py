# Ottoman-period stone house in the old city, between the market and the Great Mosque, street front elevation.
# From Moria's photo (27 Nov 2026, PXL_20261127_073606306.MP). Dimensions are estimates from stone courses, not measured.
import sys; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(60, 560); X, Y = S.X, S.Y
P0, P1 = 6.55, 7.95     # projecting pier on the right
# 1 main block: one closed outline with the ruined top edge, then the pier and its sloping foot
top = [(0.0, 9.9), (0.25, 9.9), (0.25, 10.35), (1.6, 10.3), (3.2, 10.05), (4.6, 9.85), (5.6, 9.6), (P0, 9.4)]
main = [(0, 0)] + top + [(P0, 0)]
S.path(S.pts(main, True), W_OUT, PAPER)
pier = [(P0, 0), (P0, 9.4), (P0 + 0.25, 9.4), (P0 + 0.25, 8.75), (P1, 8.75), (P1, 2.9), (8.25, 2.3), (8.45, 1.2), (8.6, 0)]
S.path(S.pts(pier, True), W_OUT, PAPER)
# 2 stone courses, clipped to each mass; the lower storey has taller courses
def courses(cid, outline, x0, x1, hi):
    S.clip(cid, S.pts(outline, True))
    y = 0
    while True:
        y += 0.42 if y < 3.3 else 0.3
        if y >= hi: break
        S.path(f'M{X(x0)} {Y(y)} H{X(x1)}', W_TEX, extra=f'clip-path="url(#{cid})"')
courses('mainc', main, 0, P0, 10.4)
courses('pierc', pier, P0, 8.6, 9.4)
# big blocks of the lower storey: staggered head joints, each one running exactly between two course lines
import random; random.seed(7)
y, row = 0.0, 0
while y + 0.42 <= 3.36 + 1e-6:
    x = 0.35*(row % 2) + 0.4
    while x < 8.3:
        x0, x1 = (0, P0) if x < P0 else (P0, 8.6)
        cid = 'mainc' if x < P0 else 'pierc'
        if x0 + 0.1 < x < x1 - 0.1:
            S.path(f'M{X(x)} {Y(y)} V{Y(min(y + 0.42, 3.36))}', W_TEX, extra=f'clip-path="url(#{cid})"')
        x += 0.62 + random.uniform(-0.12, 0.12)
    y += 0.42; row += 1
# change of masonry between the storeys: one line edge to edge of the main block
S.path(f'M{X(0)} {Y(3.36)} H{X(P0)}', W_SEC)
# 3 twin window of the upper floor: lintel, two openings, mullion, bars
wx0, wx1, wy0, wy1 = 4.05, 5.6, 6.1, 7.7
S.rect(wx0 - 0.2, wy1, wx1 + 0.2, wy1 + 0.32, W_SEC)          # lintel
S.rect(wx0 - 0.12, wy0 - 0.18, wx1 + 0.12, wy0, W_SEC)         # sill
S.rect(wx0, wy0, wx1, wy1, W_OUT, PAPER)
mx = (wx0 + wx1)/2
S.rect(mx - 0.08, wy0, mx + 0.08, wy1, W_SEC)
for k in (1, 2, 3):
    yy = wy0 + k*(wy1 - wy0)/4
    S.path(f'M{X(wx0)} {Y(yy)} H{X(mx - 0.08)} M{X(mx + 0.08)} {Y(yy)} H{X(wx1)}', W_TEX)
# 4 ground-floor opening (a blocked doorway, broken open), and the iron plaque
S.rect(4.3, 0.5, 5.2, 2.55, W_OUT, PAPER)
S.rect(0.5, 3.0, 1.35, 3.5, W_SEC, PAPER)
# 5 ground (no people: a quiet, closed building)
S.ground(-1.5, 10.1)
S.scalebar(0, -1.4)
S.save(HERE + '/build/ottoman-house_elevation.svg', 11.4, -2.2, 10.6)
print('ok')
