# Pool of the Arches, transverse section. Redrawn after the published section 2-2
# (Toueg et al. 2025, 'Atiqot 119). Proportions read off the published drawing; not a measured survey.
import sys; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(80, 560); X, Y = S.X, S.Y
bays, span, pier, spring, wall = 5, 4.0, 1.1, 4.0, 0.9
width = bays*span + (bays+1)*pier
arch_h = max(b for a, b in pointed(0, span, 0, 0.58))
v_spring = spring + arch_h + 0.6
vaults = [pointed(pier/2 + i*(span+pier), pier/2 + i*(span+pier) + span + pier, v_spring, 0.5) for i in range(bays)]
v_top = max(b for a, b in vaults[0])
roof = v_top + 0.45               # crown of each hump (shallow, as in the published section 2-2)
valley = roof - 0.6               # where two neighbouring vault backs meet
street = valley + 0.05            # ground level: the vault backs rise about 0.55 m above it, as in the photographs
def hump(i, n=24):
    a = pier/2 + i*(span+pier); c = span + pier; h = roof - valley; R = (c*c/4 + h*h)/(2*h); xm = a + c/2
    return [(a + c*k/n, valley + (math.sqrt(R*R - (a + c*k/n - xm)**2) - (R - h))) for k in range(n+1)]
humps = [hump(i) for i in range(bays)]
outer = [(-wall, -0.7), (width+wall, -0.7), (width+wall, valley)]
for H in reversed(humps): outer += H[::-1]
outer += [(-wall, valley)]
WATER, WL = '#D6D5D1', 2.2
S.ground_px = Y(street)
# void outline: hall walls up to the springing, then the vault intradoses joined at their shared feet
void = [(0, 0), (0, v_spring), (pier/2, v_spring)]
for V in vaults: void += V[1:]
void += [(width, v_spring), (width, 0)]
# 1 earth (soft tint, no outline) around the cistern
S.path(S.pts([(-3, street), (width+3, street), (width+3, -0.7), (-3, -0.7)], True), 0, EARTH)
S.path(f'M{X(-3)} {Y(street)} H{X(width/2 + 30)}', W_CUT*1.3)   # ground line first: the vault backs are drawn over it
# 2 cut masonry: one evenodd shape (outer block minus the void), so every edge is continuous
S.path(S.pts(outer, True) + ' ' + S.pts(void, True),
       W_CUT, POCHE, extra='fill-rule="evenodd"')
# 3 arcade wall beyond (elevation): stone courses clipped to the wall face, then the openings
ops = []
for i in range(bays):
    x = pier + i*(span+pier)
    ops.append([(x, 0)] + pointed(x, x+span, spring, 0.58) + [(x+span, 0)])
face = S.pts([(0, 0), (width, 0), (width, v_spring), (0, v_spring)], True)
S.clip('wallface', face + ' ' + ' '.join(S.pts(o, True) for o in ops), 'evenodd')
c = 1
while c*0.42 < v_spring:
    y = c*0.42
    S.path(f'M{X(0)} {Y(y)} H{X(width)}', W_TEX, extra='clip-path="url(#wallface)"')
    j = 0
    while j*0.9 < width:
        xx = j*0.9 + (0.45 if c % 2 else 0)
        S.path(f'M{X(xx)} {Y(y-0.42)} V{Y(y)}', W_TEX, extra='clip-path="url(#wallface)"'); j += 1
    c += 1
for o in ops: S.path(S.pts(o), W_OUT)   # open at the floor: the floor line already closes them
# water: the cistern is full; the hall below the waterline is filled and ruled with fine ripples
S.path(S.pts([(0, 0), (width, 0), (width, WL), (0, WL)], True), 0, WATER)
for k in (0.5, 1.1, 1.7):
    S.path(f'M{X(0)} {Y(k)} ' + ' '.join(f'Q{X(j*1.2+0.3)} {Y(k+0.08)} {X(j*1.2+0.6)} {Y(k)}' for j in range(int(width/1.2))), W_TEX)
S.path(f'M{X(0)} {Y(WL)} H{X(width)}', W_SEC)
# the wall face meets the vault zone along one line
S.path(f'M{X(0)} {Y(v_spring)} H{X(width)}', W_SEC)
# 4 lunettes in the vault ends, closed
for i in range(bays):
    x = pier/2 + i*(span+pier) + 1.1
    L = pointed(x, x + span + pier - 2.2, v_spring + 0.15, 0.5)
    S.path(S.pts(L, True), W_SEC)
# 5 a grated hatch at the crown of every vault (ventilation and draw openings, seen in the photographs)
for i in range(bays):
    cx = pier/2 + i*(span+pier) + (span+pier)/2
    S.path(S.pts([(cx-0.3, v_top-0.02), (cx-0.3, roof), (cx+0.3, roof), (cx+0.3, v_top-0.02)], True), W_SEC, PAPER)
    S.path(S.pts([(cx-0.42, roof), (cx-0.42, roof+0.14), (cx+0.42, roof+0.14), (cx+0.42, roof)], True), W_SEC, POCHE)
    for g in (-0.2, 0, 0.2): S.path(f'M{X(cx+g)} {Y(roof)} V{Y(roof+0.14)}', W_TEX, ink=PAPER)
# 6 rowing boats on the water, with seated passengers
def boat(cx, riders, facing=1):
    f = lambda P: [(cx + a*facing, WL + b) for a, b in P]
    hull = [(-2.1, 0.34), (-1.0, 0.2), (0, 0.17), (1.0, 0.2), (2.1, 0.34), (1.8, -0.1), (1.1, -0.28), (-1.1, -0.28), (-1.8, -0.1)]
    S.path(S.pts(f(hull), True), W_SEC, PAPER)
    S.path(S.pts(f([(-2.0, 0.28), (2.0, 0.28)]), False), W_TEX)
    for tx in (-0.9, 0.2, 1.2): S.path(S.pts(f([(tx-0.12, 0.2), (tx+0.12, 0.2)]), False), W_OUT)   # thwarts
    for rx, rk in riders:
        legs = [(rx-0.2, 0.3), (rx+0.5, 0.35), (rx+0.5, 0.0), (rx+0.34, 0.0), (rx+0.34, 0.2), (rx-0.2, 0.2)]
        torso = [(rx-0.2, 0.3), (rx+0.2, 0.3), (rx+0.14, 1.02), (rx-0.17, 1.02)]
        S.path(S.pts(f(legs), True), W_SEC, PAPER); S.path(S.pts(f(torso), True), W_SEC, PAPER)
        S.el.append(f'<circle cx="{S.X(cx + rx*facing)}" cy="{S.Y(WL + 1.2)}" r="{0.12*M}" fill="{PAPER}" stroke="{INK}" stroke-width="{W_SEC}" vector-effect="non-scaling-stroke"/>')
    S.path(S.pts(f([(0.6, 0.75), (1.9, -0.45)]), False), W_SEC)  # an oar into the water
boat(pier + 1*(span+pier) + 2.2, [(0.1, 'm')])
boat(pier + 3*(span+pier) + 1.6, [(-0.5, 'w'), (0.5, 'm')], -1)
# the wells' ground level is the grates themselves: nothing stands above the street
# IAA report 279 (2002), 'water and drainage finds', 25 m east of the pool's point (range centre); schematic
pc = width/2
x0 = pc + 23; S.path(S.pts([(x0, street - 0.6), (x0 + 4, street - 0.6), (x0 + 4, street - 2.6), (x0, street - 2.6)], True), W_OUT*1.3, PAPER, extra='stroke-dasharray="9 5"')
S.rect(x0 + 1.4, street - 2.6, x0 + 2.6, street - 1.9, W_SEC, POCHE)   # a channel, schematic
S.label(x0 + 2, street - 3.2, 'ממצאי מים וניקוז 2002', 10)
S.label(width/2, -1.6, 'בריכת הקשתות')

S.gx = (X(-3), X(x0 + 7))
S.scalebar(0, -1.6)
S.save(HERE + '/build/pool-of-arches_section.svg', street + 1.2, -2.4, x0 + 7.5)
print('ok', round(street, 1), 'hump above ground', round(roof - street + 0.14, 2))
