# Stone minaret on a street corner near the market, elevation.
# From Moria's photos (27 Nov 2026, PXL_20261127_072939357 and 073208867). Dimensions are estimates, not measured.
import sys, math; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(60, 700); X, Y = S.X, S.Y
c = 2.6                        # centre line
bw, bh, ch = 2.8, 4.8, 0.6     # square base: width, height, chamfered top
sd, sh = 2.3, 3.7              # round shaft: diameter, height above the base
y_sh0 = bh + ch; y_sh1 = y_sh0 + sh
kb = 0.55                      # corbel band height
pd, ph = 3.0, 0.85             # balcony parapet: diameter, height
y_p0 = y_sh1 + kb; y_p1 = y_p0 + ph
ud, uh = 1.45, 1.35            # upper drum
y_u1 = y_p1 + uh
rim = 0.18                     # ring under the cap
cone_h = 1.0
x = lambda d: (c - d/2, c + d/2)
# 1 base with its chamfer, one closed outline
b0, b1 = x(bw); s0, s1 = x(sd)
base = [(b0, 0), (b0, bh), (s0, y_sh0), (s1, y_sh0), (b1, bh), (b1, 0)]
S.path(S.pts(base, True), W_OUT, PAPER)
S.clip('base', S.pts(base, True))
y = 0.0
while True:
    y += 0.4
    if y >= y_sh0: break
    S.path(f'M{X(b0)} {Y(y)} H{X(b1)}', W_TEX, extra='clip-path="url(#base)"')
S.path(f'M{X(b0)} {Y(bh)} H{X(b1)}', W_SEC)
# 2 shaft
S.rect(s0, y_sh0, s1, y_sh1)
S.clip('shaft', S.pts([(s0, y_sh0), (s1, y_sh0), (s1, y_sh1), (s0, y_sh1)], True))
y = y_sh0
while True:
    y += 0.3
    if y >= y_sh1 - 0.05: break
    S.path(f'M{X(s0)} {Y(y)} H{X(s1)}', W_TEX, extra='clip-path="url(#shaft)"')
for sx, sy in ((c - 0.25, y_sh0 + 1.6), (c + 0.55, y_sh0 + 1.2)):   # two slit windows
    S.rect(sx - 0.07, sy, sx + 0.07, sy + 0.45, W_SEC)
# 3 corbels: small brackets that run from the shaft face up to the parapet's underside
p0, p1 = x(pd)
n = 7
for i in range(n):
    a = math.pi*(i + 0.5)/n
    ct = c - (pd/2 - 0.14)*math.cos(a); cb = c - (sd/2 - 0.1)*math.cos(a); w = 0.12 + 0.05*math.sin(a)
    S.path(S.pts([(ct - w, y_p0), (cb - w*0.6, y_sh1), (cb + w*0.6, y_sh1), (ct + w, y_p0)], True), W_SEC, PAPER)
# the corbels sit on the shaft top; the band between them is drawn as the shaft's top line
S.path(f'M{X(s0)} {Y(y_sh1)} H{X(s1)}', W_SEC)
# 4 balcony parapet, slab line at its foot
S.rect(p0, y_p0, p1, y_p1)
S.path(f'M{X(p0)} {Y(y_p0 + 0.15)} H{X(p1)}', W_TEX)
# 5 upper drum with a small opening, ring, cone, finial
u0, u1 = x(ud)
S.rect(u0, y_p1, u1, y_u1)
S.rect(c - 0.18, y_p1 + 0.25, c + 0.18, y_p1 + 0.9, W_SEC)
r0, r1 = x(ud + 0.2)
S.rect(r0, y_u1, r1, y_u1 + rim)
apex = y_u1 + rim + cone_h
cone = pointed(u0, u1, y_u1 + rim, 1.0)
apex = max(b for a, b in cone)
S.path(S.pts(cone, True), W_OUT, PAPER)
R = 0.17; cy = apex + 0.35 + R
S.path(f'M{X(c)} {Y(apex)} V{Y(cy - R)}', W_SEC)
# crescent, horns up: a circle minus a smaller circle set higher, as one evenodd shape
ri, cyi = R*0.85, cy + 0.5*R
circ = lambda cx, cy, r: f'M{X(cx - r)} {Y(cy)} A{r*M} {r*M} 0 1 0 {X(cx + r)} {Y(cy)} A{r*M} {r*M} 0 1 0 {X(cx - r)} {Y(cy)} Z'
d = cyi - cy; yy = (R*R - ri*ri + d*d)/(2*d); xx = math.sqrt(R*R - yy*yy)
S.el.append(f'<path d="M{X(c - xx)} {Y(cy + yy)} A{R*M} {R*M} 0 1 0 {X(c + xx)} {Y(cy + yy)} '
            f'A{ri*M} {ri*M} 0 0 1 {X(c - xx)} {Y(cy + yy)} Z" fill="{INK}" stroke="none"/>')
# 6 ground
S.ground(-1.5, 6.7)
S.scalebar(0, -1.4)
S.save(HERE + '/build/minaret_elevation.svg', apex + 1.3, -2.2, 7.2)
print('ok', round(apex, 1))
