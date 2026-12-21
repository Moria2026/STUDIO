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
# --- below the ground: Ramla Central station in longitudinal section (levels from section 1-1 of TAMA 101/A; length and layout schematic)
PF = PINK_FILL
SX0, SX1 = 6.0, 126.0
roof_d, conc_d, mezz_d, rail_d, base_d, wall_d = 15.5, 23.5, 30.5, 37.5, 40.5, 48.0
P([(SX0, -roof_d), (SX1, -roof_d), (SX1, -base_d), (SX0, -base_d)], W_OUT)                 # the box, empty inside
P([(SX0 - 2.0, -roof_d), (SX1 + 2.0, -roof_d), (SX1 + 2.0, -roof_d - 0.9), (SX0 - 2.0, -roof_d - 0.9)], W_SEC, PF)   # roof slab
P([(SX0 - 2.0, -base_d), (SX1 + 2.0, -base_d), (SX1 + 2.0, -base_d - 1.0), (SX0 - 2.0, -base_d - 1.0)], W_SEC, PF)   # base slab
for x0, x1 in ((SX0 - 2.0, SX0), (SX1, SX1 + 2.0)):                                       # diaphragm walls, deeper than the box
    P([(x0, -roof_d), (x1, -roof_d), (x1, -wall_d), (x0, -wall_d)], W_SEC, PF)
P([(SX0, -conc_d), (SX1, -conc_d), (SX1, -conc_d - 0.8), (SX0, -conc_d - 0.8)], W_SEC, PF)   # concourse floor
P([(30, -mezz_d), (102, -mezz_d), (102, -mezz_d - 0.7), (30, -mezz_d - 0.7)], W_SEC, PF)     # intermediate floor
P([(18, -rail_d + 0.5), (114, -rail_d + 0.5), (114, -base_d), (18, -base_d)], W_SEC, PF)    # platform block, a little above the rails
L(f'M{X(SX0)} {Y(-rail_d)} H{X(SX1)}', W_OUT)                                                 # the track: same depth as the tunnel
L(f'M{X(SX0)} {Y(-rail_d + 0.25)} H{X(SX1)}', W_TEX)
# the descent: an inclined escalator hall from the entrance canopy to the concourse, and two lift shafts down to the platform
import math as _m
slope = _m.radians(35); run = conc_d/_m.tan(slope)
ax, bx = 58.4, 61.6
P([(ax, 0), (bx, 0), (bx - run, -conc_d), (ax - run, -conc_d)], W_OUT)
n = int(conc_d/_m.sin(slope)/1.3)
for i in range(1, n):
    t = i*1.3*_m.sin(slope)
    xa, xb = ax - t/_m.tan(slope), bx - t/_m.tan(slope)
    L(f'M{X(xa)} {Y(-t)} L{X(xb)} {Y(-t)}', W_TEX)
for lx in (44.0, 88.0):
    P([(lx, -conc_d - 0.8), (lx + 2.6, -conc_d - 0.8), (lx + 2.6, -rail_d + 0.5), (lx, -rail_d + 0.5)], W_OUT)
    P([(lx + 0.5, -mezz_d - 0.9), (lx + 2.1, -mezz_d - 0.9), (lx + 2.1, -mezz_d - 2.9), (lx + 0.5, -mezz_d - 2.9)], W_TEX)
S.label(66, -roof_d + 1.5, 'תחנת רמלה מרכז · חתך אורך סכמטי', 10, ink=PINK)
S.label(112, -conc_d + 0.9, 'אולם כרטוס 23.5 מ׳', 9, ink=PINK)
S.label(112, -mezz_d + 0.9, 'קומת ביניים 30.5 מ׳', 9, ink=PINK)
S.label(122.0, -rail_d - 1.6, 'פסים 37.5 מ׳', 9, ink=PINK)
S.label(16, -roof_d + 1.5, 'גג 15.5 מ׳', 9, ink=PINK)
S.ground(-1.5, W + 1.5)
S.label(W/2, -2.8, 'בינוי עתידי: העיר סביב המטרו (המחשה)', 11, ink=PINK)
S.save(HERE + '/build/future-district_elevation.svg', GF + 15*FL + 5, -50.0, W + 2)
print('ok')
