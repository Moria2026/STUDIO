# Church on Balfour St (the "chapel" in the app's section), west front elevation.
# From Moria's photo (27 Nov 2026, PXL_20261127_083823518). Dimensions are estimates, not measured.
import sys, math; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(60, 760); X, Y = S.X, S.Y
TW, TH = 3.6, 15.4          # tower width, height to the battlement walk
gx0, gx1 = TW, 13.6         # gable wall
eave, apex = 7.0, 10.1
mid = (gx0 + gx1)/2
# 1 gable wall: one closed outline with stepped, pinnacled edges
def rake(x_from, x_to, y_from, y_to, n_teeth):
    f = lambda x: y_from + (y_to - y_from)*(x - x_from)/(x_to - x_from)
    s = 1 if x_to > x_from else -1; P = [(x_from, y_from)]
    L = abs(x_to - x_from)
    for i in range(1, n_teeth + 1):
        x = x_from + s*L*i/(n_teeth + 1); x2 = x + s*0.2
        P += [(x, f(x)), (x, f(x) + 0.26), (x + s*0.1, f(x) + 0.42), (x2, f(x2) + 0.26), (x2, f(x2))]
    P += [(x_to, y_to)]
    return P
left = rake(gx0, mid - 0.2, eave, apex, 9)
right = rake(gx1, mid + 0.2, eave, apex, 9)
gable = [(gx0, 0)] + left + right[::-1] + [(gx1, 0)]
body = [(gx0, 0), (gx0, eave), (mid - 0.2, apex), (mid + 0.2, apex), (gx1, eave), (gx1, 0)]
S.path(S.pts(gable, True), W_OUT, PAPER)
# stone courses on the gable, clipped to it
S.clip('gable', S.pts(body, True))
y = 0.35
while y < apex:
    S.path(f'M{X(gx0)} {Y(y)} H{X(gx1)}', W_TEX, extra='clip-path="url(#gable)"'); y += 0.35
# cross finial: one closed outline sitting on the apex
c = mid; b = apex
cross = [(c-0.1, b), (c-0.1, b+0.75), (c-0.35, b+0.75), (c-0.35, b+0.95), (c-0.1, b+0.95), (c-0.1, b+1.2),
         (c+0.1, b+1.2), (c+0.1, b+0.95), (c+0.35, b+0.95), (c+0.35, b+0.75), (c+0.1, b+0.75), (c+0.1, b)]
S.path(S.pts(cross, True), W_SEC, PAPER)
# rose window: two rings, tracery as a cross inside
rx, ry = mid, 6.1
for r, w in ((0.78, W_SEC), (0.6, W_OUT)):
    S.el.append(f'<circle cx="{X(rx)}" cy="{Y(ry)}" r="{r*M}" fill="{PAPER}" stroke="{INK}" stroke-width="{w}" vector-effect="non-scaling-stroke"/>')
S.path(f'M{X(rx-0.6)} {Y(ry)} H{X(rx+0.6)} M{X(rx)} {Y(ry-0.6)} V{Y(ry+0.6)}', W_TEX)
# 2 tower: one closed outline from the ground over the battlements
merl = [(0, TH), (0, TH+1.0), (0.7, TH+1.0), (0.7, TH+0.55), (1.15, TH+0.55), (1.15, TH+1.0), (2.45, TH+1.0),
        (2.45, TH+0.55), (2.9, TH+0.55), (2.9, TH+1.0), (TW, TH+1.0), (TW, TH)]
tower = [(0, 0)] + merl + [(TW, 0)]
S.path(S.pts(tower, True), W_OUT, PAPER)
S.clip('tower', S.pts(tower, True))
y = 0.35
while y < TH + 1.0:
    if any(sy - 0.33 < y < sy + 0.15 for sy in (TH, 10.4)): y += 0.35; continue
    S.path(f'M{X(0)} {Y(y)} H{X(TW)}', W_TEX, extra='clip-path="url(#tower)"'); y += 0.35
# string courses: lines that run exactly from edge to edge
for sy in (TH, 10.4):
    S.rect(0, sy - 0.18, TW, sy, W_SEC)
# twin lancet windows (closed shapes), lower and belfry
def lancet(x0, x1, y0, y1, k=0.75):
    arch = pointed(x0, x1, y1, k)
    return [(x0, y0)] + arch + [(x1, y0)]
def twin(cx, y0, y1, w=1.25):
    S.path(S.pts(lancet(cx - w/2 - 0.12, cx + w/2 + 0.12, y0 - 0.1, y1, 0.75), True), W_SEC, PAPER)   # surround
    S.path(S.pts(lancet(cx - w/2, cx + w/2, y0, y1, 0.75), True), W_OUT, PAPER)
    mull_top = arc_y(pointed(cx - w/2, cx + w/2, y1, 0.75), cx)
    S.path(f'M{X(cx)} {Y(y0)} V{Y(mull_top)}', W_SEC)
twin(TW/2, 4.3, 7.6)
twin(TW/2, 11.4, 13.6)
# 3 porch roof in front of the facade (tiled band), then the porch wall with its arch
roof = [(1.2, 4.4), (1.2, 4.6), (TW, 5.3), (gx1 + 0.6, 5.3), (gx1 + 0.6, 4.4)]
S.path(S.pts([(TW, 4.4)] + roof[2:], True), W_OUT, PAPER)
for k in range(1, 3):
    S.path(f'M{X(TW)} {Y(4.4 + k*0.3)} H{X(gx1 + 0.6)}', W_TEX)
S.rect(TW, 0, gx1 + 0.4, 4.4)
arch = [(5.2, 0), (5.2, 0.9)] + [(6.4 + 1.2*math.cos(a), 0.9 + 0.5*math.sin(a)) for a in [math.pi - math.pi*i/30 for i in range(31)]] + [(7.6, 0)]
S.path(S.pts(arch), W_SEC)
y = 0.35
S.clip('porch', S.pts([(TW, 0), (gx1 + 0.4, 0), (gx1 + 0.4, 4.4), (TW, 4.4)], True) + ' ' + S.pts(arch, True), 'evenodd')
while y < 4.4:
    S.path(f'M{X(TW)} {Y(y)} H{X(gx1 + 0.4)}', W_TEX, extra='clip-path="url(#porch)"'); y += 0.35
# 4 person, ground, scale bar
S.person(11.0)
S.ground(-1.5, gx1 + 2.0)
S.scalebar(0, -1.4)
S.save(HERE + '/build/church-balfour_elevation.svg', TH + 2.0, -2.2, gx1 + 2.5)
print('ok')
