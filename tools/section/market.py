# Ramla market, entrance seen from the street: front elevation.
# From Moria's photo (27 Nov 2026, PXL_20261127_071723834). Dimensions are estimates, not measured.
import sys; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(60, 520); X, Y = S.X, S.Y
W = 19.0
c0, c1, c2, c3 = 0.6, 5.6, 13.4, 18.4   # column centrelines
cw = 0.14                                # half column width
vs = 4.8                                 # vault springing = top of portal beam
beam_h = 0.45
inner_x0, inner_x1 = c1 + cw, c2 - cw    # inner faces of the central columns
outer = pointed(inner_x0, inner_x1, vs, 0.58)
inner = pointed(inner_x0, inner_x1, vs, 0.58, off=0.25)
crown = max(b for a, b in outer)
sign0, sign1 = crown + 0.35, crown + 1.35
# side roof bands: quadratic curves, closed shapes
def bez(p0, p1, p2, n=30):
    return [((1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0], (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1]) for t in [i/n for i in range(n+1)]]
def band(x_in, x_out, y_in, y_out, bulge, th=0.25):
    mid = ((x_in+x_out)/2, (y_in+y_out)/2 + bulge)
    up = bez((x_in, y_in), mid, (x_out, y_out)); lo = [(a, b - th) for a, b in up]
    return up, lo
def y_at(P, x):
    for (a, b), (c, d) in zip(P, P[1:]):
        if min(a, c) <= x <= max(a, c): return b + (d-b)*(x-a)/(c-a)
L_up, L_lo = band(c1 - cw, c0 - 0.5, vs - beam_h - 0.05, 3.5, 0.8)
R_up, R_lo = band(c2 + cw, c3 + 0.5, vs - beam_h - 0.05, 3.5, 0.8)
# 1 outer columns (their tops tuck under the roof band, which is drawn next)
for c, lo in ((c0, L_lo), (c3, R_lo)):
    S.rect(c - cw, 0, c + cw, y_at(lo, c) + 0.1)
# 2 roof bands
for up, lo in ((L_up, L_lo), (R_up, R_lo)):
    S.path(S.pts(up + lo[::-1], True), W_OUT, PAPER)
    S.path(S.pts(lo), 0)  # no extra line
# 3 central columns, ground to the sign
for c in (c1, c2):
    S.rect(c - cw, 0, c + cw, sign0)
# 4 portal beam between the inner faces
S.rect(inner_x0, vs - beam_h, inner_x1, vs)
# 5 vault: lattice inside the inner line, then the rib ring as one closed shape
S.clip('vault', S.pts(inner, True))
mx = (inner_x0 + inner_x1)/2
for k in range(-9, 10):
    x = mx + k*1.05
    S.path(f'M{X(x)} {Y(vs)} L{X(x+5)} {Y(vs+5*1.25)} M{X(x)} {Y(vs)} L{X(x-5)} {Y(vs+5*1.25)}', W_TEX, extra='clip-path="url(#vault)"')
S.path(S.pts(outer + inner[::-1], True), W_OUT, PAPER)
# the photo (cover/facades, see strip.py) shows only through the portal opening: the frame, columns, roofs and sign stay drawn
S.clip('opening', S.pts([(inner_x0, 0.05), (inner_x1, 0.05), (inner_x1, vs - beam_h), (inner_x0, vs - beam_h)], True) + ' ' + S.pts(inner + [inner[0]], True))
# 6 sign band, resting on the two central columns
S.rect(c0 - cw, sign0, c3 + cw, sign1)
# 7 stalls between the columns
lx0, lx1 = c0 + cw, c1 - cw
S.rect(lx0, 0, lx1, 2.6)
for k in range(1, 5):
    xx = lx0 + k*(lx1 - lx0)/5
    S.path(f'M{X(xx)} {Y(0)} V{Y(2.6)}', W_TEX)
S.path(f'M{X(lx0)} {Y(1.3)} H{X(lx1)}', W_TEX)
rx0, rx1 = c2 + cw, c3 - cw
S.rect(rx0, 0, rx1, 2.8)
k = 1
while k*0.18 < 2.8 - 0.05:
    S.path(f'M{X(rx0)} {Y(k*0.18)} H{X(rx1)}', W_TEX); k += 1
S.rect(rx0, 2.8, rx1, 3.25)
# 8 person, scale bar, ground (ground last: it covers every column foot)
# a market crowd: small overlapping groups, back figures first and a touch smaller
S.crowd([(6.75, 'm', 0.93, 0), (8.95, 'w', 0.92, 0), (9.35, 'm', 0.94, 0), (11.9, 'walk', 0.93, 0), (15.2, 'm', 0.92, 0),
         (2.4, 'w', 1.0, 1), (2.85, 'walk', 1.0, 0), (6.3, 'w', 1.0, 0), (7.05, 'c', 1.0, 0), (8.2, 'walk', 1.02, 1),
         (9.75, 'w', 1.0, -1), (10.15, 'c', 1.0, 0), (11.4, 'm', 1.04, 1), (12.75, 'walk', 0.98, 0),
         (15.7, 'w', 0.98, 1), (16.25, 'c', 1.0, 0), (-0.6, 'walk', 1.0, 0), (19.5, 'w', 1.0, 1)])
# excavations recorded by the market (IAA Hadashot, from her app data). Positions are the report's range centre,
# measured from the market point (centre of this drawing, x = 9.5): report 25040 (2015) 7 m west,
# report 13695 (2013) 7 m west and 27 m south (projected onto this cut). Size and depth are schematic.
S.dig(0.4, 4.6, 0.6, 2.6, walls=[(1.0, 1.6, 1.1), (3.6, 4.1, 0.8)], tag='חפירה 2015')
S.dig(5.2, 8.2, 0.8, 2.4, walls=[(6.4, 6.9, 0.9)], tag='חפירה 2013, 27 מ׳ דרומה')
S.ground(-1.5, W + 1.5)
S.scalebar(0, -3.0)
S.save(HERE + '/build/market_entrance_elevation.svg', sign1 + 0.8, -3.6, W + 2)
print('ok', round(crown, 2))
