# The White Tower, Ramla: one face, elevation.
# After the 1916 photo used in the app (history page, p. 47) and the tower's known massing.
# Openings and storey heights are estimates from photographs, not a measured survey.
import sys; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
EMBED = globals().get('EMBED', False)
if not EMBED: S = Sheet(80, 1280)
X, Y = S.X, S.Y
W = 7.8; P = 0.9                     # face width, corner pilaster width
levels = [0, 6.5, 12.0, 17.0, 21.5, 25.5]
top = levels[-1]
lw0, lw1, lh = (W - 4.0)/2, (W + 4.0)/2, 29.2
# 1 upper lantern, behind the parapet line
lantern = [(lw0, top), (lw0, lh), (lw1, lh), (lw1, top)]
S.path(S.pts(lantern, True), W_OUT, PAPER)
S.rect(lw0 - 0.15, lh, lw1 + 0.15, lh + 0.3, W_SEC)
# 2 main shaft: one outline
S.rect(0, 0, W, top, W_OUT)
# stone courses inside the field between the pilasters, clipped
S.clip('field', S.pts([(P, 0), (W - P, 0), (W - P, levels[4]), (W, levels[4]), (W, top), (0, top), (0, levels[4]), (P, levels[4])], True))
y = 0.45
while y < top:
    if any(lv - 0.37 < y < lv + 0.15 for lv in levels[1:]): y += 0.45; continue
    S.path(f'M{X(0)} {Y(y)} H{X(W)}', W_TEX, extra='clip-path="url(#field)"'); y += 0.45
# 3 corner pilasters: full-height bands whose edges meet the string courses
for x0 in (0, W - P):
    S.rect(x0, 0, x0 + P, levels[4], W_SEC)
# 4 string courses, each exactly the face width
for lv in levels[1:]:
    S.rect(0, lv - 0.22, W, lv, W_SEC)
# 5 openings: closed pointed shapes
def opening(cx, w, y0, ys, k=0.7):
    pts = [(cx - w/2, y0)] + pointed(cx - w/2, cx + w/2, ys, k) + [(cx + w/2, y0)]
    S.path(S.pts(pts, True), W_OUT, PAPER)
c = W/2
opening(c, 1.7, 0, 3.0)                 # doorway
opening(c, 0.7, 8.6, 10.2)              # storey 2
opening(c, 0.8, 13.4, 15.2)             # storey 3
for dx in (-1.35, 0, 1.35):             # storey 4, triple
    opening(c + dx, 0.9, 18.2, 19.9)
for dx in (-1.55, 0, 1.55):             # storey 5, triple and larger
    opening(c + dx, 1.15, 22.1, 24.0)
opening(c, 1.1, top + 0.6, 27.6)        # lantern opening
# 6 person, ground, scale bar
if not EMBED:
    S.person(W + 1.2)
    S.ground(-1.5, W + 3.0)
    S.scalebar(0, -1.6)
    S.save(HERE + '/build/white-tower_elevation.svg', lh + 1.2, -2.4, W + 3.5)
    print('ok')
