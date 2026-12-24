# Great Mosque of Ramla (former Crusader church), north wall along the street, elevation.
# From Moria's photo (27 Nov 2026, PXL_20261127_073734602), taken at an angle; the length shown is the part in her photo.
# Dimensions are estimates, not measured.
import sys, math; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(60, 600); X, Y = S.X, S.Y
L, H = 30.0, 9.4          # wall length shown, height to the top of the cornice
cor = 0.45                # cornice band
# 1 roof vaults behind the parapet: low arcs, drawn first so the wall hides their feet
for i in range(6):
    a, b = 1.0 + i*4.8, 1.0 + i*4.8 + 4.6
    P = [(a + (b - a)*t/20, H - 0.2 + 0.9*math.sin(math.pi*t/20)) for t in range(21)]
    S.path(S.pts(P, True), W_SEC, PAPER)
# 2 wall, cornice band
S.rect(0, 0, L, H)
S.rect(-0.1, H - cor, L + 0.1, H, W_SEC)
# courses, kept out of the openings
def lancet(x0, x1, y0, ys, k=0.62):
    return [(x0, y0)] + pointed(x0, x1, ys, k) + [(x1, y0)]
door1 = lancet(2.2, 5.2, 0, 3.0, 0.62)     # moulded portal
door1o = lancet(1.75, 5.65, 0, 3.0, 0.62)
door2 = lancet(7.4, 9.2, 0, 2.5, 0.62)
wins = [lancet(x, x + 1.1, 5.0, 6.5, 0.55) for x in (11.6, 17.4, 23.2)]
holes = [door1o, door2] + wins
S.clip('wall', S.pts([(0, 0), (L, 0), (L, H - cor), (0, H - cor)], True) + ' ' + ' '.join(S.pts(h, True) for h in holes), 'evenodd')
y = 0
while True:
    y += 0.42
    if y >= H - cor - 0.05: break
    S.path(f'M{X(0)} {Y(y)} H{X(L)}', W_TEX, extra='clip-path="url(#wall)"')
# 3 openings: the moulded portal (outer ring, then the opening), the plain door, three arched windows
S.path(S.pts(door1o, True), W_SEC, PAPER)
S.path(S.pts(door1, True), W_OUT, EARTH)
S.path(S.pts(door2, True), W_OUT, EARTH)
for w in wins:
    S.path(S.pts(w, True), W_OUT, PAPER)
    xm = (w[0][0] + w[-1][0])/2
    S.path(f'M{X(xm)} {Y(5.0)} V{Y(arc_y(w[1:-1], xm))}', W_TEX)
# 4 a few people on the pavement: the street is a busy crossing by the market
S.crowd([(13.0, 'walk', 1.0, 0), (26.5, 'm', 1.0, 1)])
S.ground(-1.5, L + 1.5)
S.scalebar(0, -1.4)
S.save(HERE + '/build/great-mosque_elevation.svg', H + 1.5, -2.2, L + 2)
print('ok')
