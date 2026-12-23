# The planned "city around the metro" district at Ramla Central, street elevation, in the app's metro pink.
# Heights and layout follow the project's two future-development slides (images/slides/history/62.webp, 63.webp):
# pairs of residential towers and slabs of 7-25 floors (drawn lower, 7-16, so they fit the app's view) on podiums with shops, a station entrance in the middle.
# Schematic: the real plan gives no dimensions. 3.3 m per floor, ground floor 5 m.
import sys, math; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(60, 560); X, Y = S.X, S.Y
FL, GF = 3.3, 5.0
P = lambda pts, w=W_OUT, fill=PAPER: S.path(S.pts(pts, True), w, fill, ink=PINK)
L = lambda d, w=W_TEX: S.path(d, w, ink=PINK)

def tree(x, h=4.2, r=1.7):
    S.path(f'M{X(x)} {Y(0)} V{Y(h - r*0.6)}', W_SEC, ink=PINK)
    pts = [(x + r*math.cos(2*math.pi*i/36) * (1 + .1*math.sin(5*2*math.pi*i/36)), h + r*math.sin(2*math.pi*i/36)) for i in range(36)]
    S.path(S.pts(pts, True), W_SEC, PAPER, extra='stroke-dasharray="3 2"', ink=PINK)

def block(x0, x1, floors, bay=3.0, balconies=False, step=None):
    """A residential block: ground-floor shopfront, floor lines, window bays, optional balcony band and a stepped top."""
    H = GF + (floors - 1)*FL
    pts = [(x0, 0), (x0, H)]
    if step:                                        # (setback in m, floors that are set back)
        sb, sf = step
        Hs = H - sf*FL
        pts = [(x0, 0), (x0, Hs), (x0 + sb, Hs), (x0 + sb, H), (x1 - sb, H), (x1 - sb, Hs), (x1, Hs), (x1, 0)]
    else:
        pts += [(x1, H), (x1, 0)]
    P(pts)
    # floor lines and window ticks, kept inside the walls
    for f in range(floors):
        y = GF + f*FL
        if f:
            L(f'M{X(x0)} {Y(y)} H{X(x1)}')
        if f < floors - 1:
            xs = x0 + bay/2
            while xs + 0.55 < x1 - bay/2 + 0.01:
                ytop = y + FL - 0.6
                if not (step and ytop > H - step[1]*FL and not (x0 + step[0] <= xs <= x1 - step[0])):
                    P([(xs - 0.5, y + 0.8), (xs + 0.5, y + 0.8), (xs + 0.5, ytop), (xs - 0.5, ytop)], W_TEX)
                xs += bay
        if balconies and 1 <= f < floors - 1 and f % 2 == 1:
            P([(x0 - 0.4, y), (x0 + (x1 - x0)*0.45, y), (x0 + (x1 - x0)*0.45, y + 0.12), (x0 - 0.4, y + 0.12)], W_SEC)
    # ground floor shopfront: glass bays between thin piers, with an awning line
    xs = x0 + 0.6
    while xs + 2.2 < x1:
        P([(xs, 0.3), (xs + 2.2, 0.3), (xs + 2.2, GF - 1.0), (xs, GF - 1.0)], W_TEX)
        xs += 2.8
    L(f'M{X(x0)} {Y(GF - 0.7)} H{X(x1)}', W_SEC)
    return H

# back row first (so nearer, lower blocks hide the feet of the taller ones)
W = 132.0
block(36, 58, 16, bay=3.0, step=(2.5, 3))      # tall tower
block(62, 82, 14, bay=3.0, step=(2.5, 3))      # its twin, slightly lower
block(4, 26, 10, bay=3.0, balconies=True)
block(88, 112, 12, bay=3.0, balconies=True)
block(114, W - 6, 7, bay=3.0)
# station entrance in the gap between the towers: a canopy over a stair, pink
cx0, cx1 = 58.4, 61.6
P([(cx0, 0), (cx0, 4.4), (cx1, 4.4), (cx1, 0)], W_OUT)
P([(cx0 - 0.8, 4.4), (cx1 + 0.8, 4.4), (cx1 + 0.8, 4.7), (cx0 - 0.8, 4.7)], W_OUT)
L(f'M{X(cx0 + 0.4)} {Y(0)} V{Y(3.6)}', W_SEC); L(f'M{X(cx1 - 0.4)} {Y(0)} V{Y(3.6)}', W_SEC)
S.label((cx0 + cx1)/2, 5.7, 'כניסה למטרו', 10, ink=PINK)
# the street: trees
for tx in (2, 28, 34, 84, 86, 110, 112):
    tree(tx, 4.0 + (tx % 3)*0.5)
# --- below the ground: Ramla Central station, drawn like the rest of the cut: solid cut walls, light voids, the black tunnel runs through
PF = PINK_FILL
SX0, SX1 = 6.0, 126.0
roof_d, conc_d, mezz_d, rail_d, base_d, wall_d = 15.5, 23.5, 30.5, 37.5, 40.5, 48.0
T0, T1 = 30.44, 38.75                      # the tunnel band in lab.js (metres below the street), so the black meets the black
WALL = 2.0
R = lambda x0, y0, x1, y1, fill, w=0: S.path(S.pts([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], True), w, fill, ink=PINK)
# 1 the solid cut: slabs and diaphragm walls in one pink block
R(SX0 - WALL, -roof_d, SX1 + WALL, -base_d - 1.0, PINK)
for x0, x1 in ((SX0 - WALL, SX0), (SX1, SX1 + WALL)):
    R(x0, -roof_d, x1, -wall_d, PINK)
# 2 the voids, light pink
R(SX0, -roof_d - 1.0, SX1, -conc_d, PF)                       # upper hall (above the concourse)
R(SX0, -conc_d - 0.9, SX1, -(T0 - 0.8), PF)                    # concourse to the platform level
R(30, -(T0 - 0.8), 102, -T0, PINK)                             # the platform-hall roof, a slab inside the void
# 3 the platform hall is the tunnel: the same black band, running through both end walls
R(SX0 - WALL, -T0, SX1 + WALL, -T1, '#000')
for k in range(int((SX1 - SX0 + 2*WALL)/1.0)):
    xk = SX0 - WALL + k*1.0
    R(xk, -T0 - 0.4, xk + 0.05, -T1 + 0.5, '#2a2a2a')           # ring joints, as in the tunnel
L(f'M{X(SX0 - WALL)} {Y(-T0 - 0.45)} H{X(SX1 + WALL)}', W_SEC)
S.path(f'M{X(SX0 - WALL)} {Y(-T0 - 0.8)} H{X(SX1 + WALL)}', 1.4, ink=PINK)   # lit strip
R(18, -T1 + 1.0, 114, -T1, PINK)                                 # platform edge
# 4 the descent: a solid-walled stair shaft from the canopy, through the ground, to the concourse
import math as _m
slope = _m.radians(35); run = conc_d/_m.tan(slope)
ax, bx = 58.4, 61.6
tw = 0.9                                                         # wall thickness
shaft = [(ax, 0), (bx, 0), (bx - run, -conc_d), (ax - run, -conc_d)]
outer = [(ax - tw, 0), (bx + tw, 0), (bx - run + tw, -conc_d - tw), (ax - run - tw, -conc_d - tw)]
P(outer, W_SEC, PINK)
P(shaft, W_SEC, PF)
steps = []
n = int(conc_d/0.32)
for i in range(n):
    t0, t1 = i*0.32, (i + 1)*0.32
    xa0 = bx - t0/_m.tan(slope); xa1 = bx - t1/_m.tan(slope)
    steps += [(xa0, -t0), (xa1, -t0), (xa1, -t1)]
S.path(S.pts([(bx - 0.0, 0)] + steps[1:], False), W_TEX, ink=PINK)
# 5 lift shafts: solid walls, white car
for lx in (44.0, 88.0):
    R(lx, -conc_d - 0.9, lx + 2.6, -T0 + 0.8, PINK)
    R(lx + 0.4, -conc_d - 0.9, lx + 2.2, -T0 + 0.8, PF)
    R(lx + 0.5, -mezz_d + 3.2, lx + 2.1, -mezz_d + 0.4, PAPER, W_TEX)
S.label(66, -roof_d + 2.3, 'תחנת רמלה מרכז · חתך אורך סכמטי', 10, ink=PINK)
S.label(112, -conc_d + 1.0, 'אולם כרטוס 23.5 מ׳', 9, ink=PINK)
S.label(112, -T1 - 1.6, 'פסים 37.5 מ׳', 9, ink=PINK)
S.label(16, -roof_d + 2.3, 'גג 15.5 מ׳', 9, ink=PINK)
S.ground(-1.5, W + 1.5)
S.label(W/2, -2.8, 'בינוי עתידי: העיר סביב המטרו (המחשה)', 11, ink=PINK)
S.save(HERE + '/build/future-district_elevation.svg', GF + 15*FL + 5, -50.0, W + 2)
print('ok')
