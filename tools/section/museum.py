# Ramla Museum (the Mandate-era municipality building), street front elevation.
# From Moria's photo (27 Nov 2026, PXL_20261127_074426902). Dimensions are estimates, not measured.
# The Brown Line's corridor (TTL/72/B, official SHP in her Drive) runs along the street 3-10 m in front of this
# facade, parallel to the cut, so the light rail is drawn dashed in front of the building.
import sys, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import *
S = Sheet(60, 640); X, Y = S.X, S.Y
W, H1, H = 22.0, 6.4, 11.0
# 1 the block, roof eave
S.rect(0, 0, W, H)
S.rect(-0.15, H, W + 0.15, H + 0.25, W_SEC)
# courses: taller blocks below the storey line, finer above; kept out of the openings (evenodd clip)
def lancet(x0, x1, y0, ys, k=0.62):
    return [(x0, y0)] + pointed(x0, x1, ys, k) + [(x1, y0)]
up = [lancet(c - 0.58, c + 0.58, 7.5, 9.3) for c in (1.97, 6.46, 10.24, 13.96, 17.78, 20.03)]
low = [lancet(c - 0.65, c + 0.65, 1.4, 3.8) for c in (6.5, 14.0)]
shop = [(16.5, 1.3), (21.6, 1.3), (21.6, 5.7), (16.5, 5.7)]
holes = up + low + [shop]
S.clip('wall', S.pts([(0, 0), (W, 0), (W, H), (0, H)], True) + ' ' + ' '.join(S.pts(h, True) for h in holes)
       + ' ' + S.pts([(16.3, 0), (21.8, 0), (21.8, 1.3), (16.3, 1.3)], True), 'evenodd')
y = 0
while True:
    y += 0.42 if y < H1 else 0.32
    if y >= H - 0.05: break
    if abs(y - H1) < 0.12: continue
    S.path(f'M{X(0)} {Y(y)} H{X(W)}', W_TEX, extra='clip-path="url(#wall)"')
S.path(f'M{X(0)} {Y(H1)} H{X(W)}', W_SEC)          # storey line
# 2 upper pointed windows, each with a stone surround, and a mullion
for w in up:
    x0, x1 = w[0][0], w[-1][0]
    S.path(S.pts(lancet(x0 - 0.2, x1 + 0.2, 7.3, 9.3, 0.62), True), W_SEC, PAPER)
    S.path(S.pts(w, True), W_OUT, PAPER)
    S.path(f'M{X(x0)} {Y(8.0)} H{X(x1)}', W_TEX)
# 3 ground floor: two pointed windows with tracery bars, an oculus, the glazed shopfront with a balustrade
for w in low:
    x0, x1 = w[0][0], w[-1][0]; xm = (x0 + x1)/2
    S.path(S.pts(lancet(x0 - 0.2, x1 + 0.2, 1.25, 3.8, 0.62), True), W_SEC, PAPER)
    S.path(S.pts(w, True), W_OUT, PAPER)
    S.path(f'M{X(xm)} {Y(1.4)} V{Y(arc_y(w[1:-1], xm))}', W_TEX)
    for yy in (2.2, 3.0):
        S.path(f'M{X(x0)} {Y(yy)} H{X(x1)}', W_TEX)
S.el.append(f'<circle cx="{X(10.2)}" cy="{Y(5.3)}" r="{0.45*M}" fill="{PAPER}" stroke="{INK}" stroke-width="{W_OUT}" vector-effect="non-scaling-stroke"/>')
S.path(S.pts(shop, True), W_OUT, PAPER)
S.path(f'M{X(16.5)} {Y(3.5)} H{X(21.6)} M{X(19.05)} {Y(1.3)} V{Y(5.7)}', W_TEX)
S.rect(16.3, 1.05, 21.8, 1.3, W_SEC)                 # balustrade rail
for i in range(15):
    bx = 16.5 + i*0.36
    S.path(S.pts([(bx, 0), (bx + 0.16, 0), (bx + 0.16, 1.05), (bx, 1.05)], True), W_TEX, PAPER)
# 4 (the Brown Line in front of the facade is left out for now; it will be added later)
tx1 = 24.0
# 5 ground
S.ground(-1.5, tx1 + 1.0)
S.scalebar(0, -1.6)
S.save(os.path.dirname(os.path.abspath(__file__)) + '/build/ramla-museum_elevation.svg', H + 1.4, -2.4, tx1 + 1.5)
print('ok')
