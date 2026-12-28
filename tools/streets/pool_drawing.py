# Pool of the Arches, cut east-west along one of its six aisles: four groin-vaulted bays (24 bays in all, 6 aisles x 4,
# archnet / showcaves), each with a small opening in the roof (about 55 cm). Outer length about 23 m (north wall 24 m,
# south wall 20.5 m, biblewalks), chamber about 8 m high (archnet), floor about 9 m below the garden (showcaves).
# Arch and vault shapes as in the earlier drawing after Toueg et al. 2025; not a measured survey.
# Needs style.py from the section drawings package (section-drawings/scripts). Output: tools/streets/pool-of-arches_section.svg
import sys; sys.path.insert(0, '/home/user/draw')
from style import *
S = Sheet(80, 560); X, Y = S.X, S.Y
bays, span, pier, spring, wall = 4, 4.0, 1.1, 2.7, 0.9
width = bays*span + (bays+1)*pier
arch_h = max(b for a, b in pointed(0, span, 0, 0.58))
v_spring = spring + arch_h + 0.3
vaults = [pointed(pier/2 + i*(span+pier), pier/2 + i*(span+pier) + span + pier, v_spring, 0.54) for i in range(bays)]
v_top = max(b for a, b in vaults[0])
roof = v_top + 0.7
street = roof + 0.3
S.ground_px = Y(street)
# void outline: hall walls up to the springing, then the vault intradoses joined at their shared feet
void = [(0, 0), (0, v_spring), (pier/2, v_spring)]
for V in vaults: void += V[1:]
void += [(width, v_spring), (width, 0)]
# 1 earth (soft tint, no outline) around the cistern
S.path(S.pts([(-3, street), (width+3, street), (width+3, -0.7), (width+wall, -0.7), (width+wall, roof),
              (-wall, roof), (-wall, -0.7), (-3, -0.7)], True), 0, EARTH)
# 2 cut masonry: one evenodd shape (outer block minus the void), so every edge is continuous
S.path(S.pts([(-wall, -0.7), (width+wall, -0.7), (width+wall, roof), (-wall, roof)], True) + ' ' + S.pts(void, True),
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
# the wall face meets the vault zone along one line
S.path(f'M{X(0)} {Y(v_spring)} H{X(width)}', W_SEC)
# 4 lunettes in the vault ends, closed
for i in range(bays):
    x = pier/2 + i*(span+pier) + 1.1
    L = pointed(x, x + span + pier - 2.2, v_spring + 0.15, 0.75)
    S.path(S.pts(L, True), W_SEC)
# 5 a small opening above every bay: cut open through the roof, their sides land exactly on the vault line
for i in range(bays):
    V = vaults[i]; cx = pier/2 + i*(span+pier) + (span+pier)/2
    xl, xr = cx - 0.275, cx + 0.275
    yl, yr = arc_y(V, xl), arc_y(V, xr)
    S.path(S.pts([(xl, yl - 0.08), (xl, street), (xr, street), (xr, yr - 0.08)] + [(a, b - 0.08) for a, b in V if xl < a < xr][::-1], True), 0, PAPER)
    left = [p for p in V if p[0] < xl][-3:][::-1]; right = [p for p in V if p[0] > xr][:3]
    S.path(S.pts([(xl, street), (xl, yl)] + left), W_CUT); S.path(S.pts([(xr, street), (xr, yr)] + right), W_CUT)
# 6 water level, person, ground at street level, scale bar
S.path(f'M{X(0)} {Y(2.2)} H{X(width)}', W_SEC, extra='stroke-dasharray="7 5"')
S.person(pier + 1*(span+pier) + 1.4)
# above: a garden at street level, nothing built; the openings end flush with it
# IAA report 279 (2002), 'water and drainage finds', 25 m east of the pool's point (range centre); schematic
pc = width/2
x0 = pc + 23; S.path(S.pts([(x0, street - 0.6), (x0 + 4, street - 0.6), (x0 + 4, street - 2.6), (x0, street - 2.6)], True), W_OUT*1.3, PAPER, extra='stroke-dasharray="9 5"')
S.rect(x0 + 1.4, street - 2.6, x0 + 2.6, street - 1.9, W_SEC, POCHE)   # a channel, schematic
S.label(x0 + 2, street - 3.2, 'ממצאי מים וניקוז 2002', 10)
S.label(width/2, -1.6, 'בריכת הקשתות')
S.path(f'M{X(-3)} {Y(street)} H{X(x0 + 7)}', W_CUT*1.3)
S.gx = (X(-3), X(x0 + 7))
# (no scale bar: the section has one for the whole street)
S.save('pool-of-arches_section.svg', street + 1.2, -2.4, x0 + 7.5)
print('ok', round(street, 1))
