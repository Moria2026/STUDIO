# Saint Joseph de l'Apparition, Herzl St: gate pillars and iron gate in the boundary wall, the stone convent
# building with its tiled roof and timber porch behind. From Moria's photo (27 Nov 2026, PXL_20261127_071553589).
# Dimensions are estimates from the photo, not measured.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import *; from bits import *
S = Sheet(60, 560); X, Y = S.X, S.Y
B0, B1, EV, RG = 1.0, 16.0, 4.6, 6.6       # building ends, eaves, ridge
# 1 the building behind (back first): stone wall, hipped tile roof, windows
S.rect(B0, 0, B1, EV, W_OUT, PAPER)
courses(S, [(B0, 0), (B1, 0), (B1, EV), (B0, EV)], B0, B1, 0, EV, 0.34)
roof = [(B0 - 0.4, EV), (B1 + 0.4, EV), (B1 - 1.8, RG), (B0 + 1.8, RG)]
S.path(S.pts(roof, True), W_OUT, PAPER)
y = EV + 0.22
while y < RG - 0.05:                                    # tile courses, clipped to the roof
    t = (y - EV)/(RG - EV); a = B0 - 0.4 + 2.2*t; b = B1 + 0.4 - 2.2*t
    S.path(f'M{X(a)} {Y(y)} H{X(b)}', W_TEX); y += 0.22
for c in (3.2, 4.6, 12.6):
    window(S, c - 0.4, 1.3, c + 0.4, 3.3, 2)
# timber porch with a gable over the entrance
P0, P1 = 7.0, 10.6
for xx in (P0 + 0.1, P1 - 0.4): S.rect(xx, 0, xx + 0.3, 3.4, W_SEC, PAPER)
S.path(S.pts([(P0 - 0.3, 3.4), (P1 + 0.3, 3.4), ((P0 + P1)/2, 4.9)], True), W_OUT, PAPER)
S.path(S.pts([(P0 + 0.2, 3.55), (P1 - 0.2, 3.55), ((P0 + P1)/2, 4.62)], True), W_TEX)
door(S, 8.2, 9.4, 2.6)
S.path(f'M{X(8.8)} {Y(1.5)} V{Y(2.3)} M{X(8.55)} {Y(2.05)} H{X(9.05)}', W_SEC)   # small cross on the door
# 2 boundary wall in front, kept low so the building reads over it
WH = 2.1
for a, b in ((-0.5, 5.6), (11.9, 17.5)):
    S.rect(a, 0, b, WH, W_OUT, PAPER)
    courses(S, [(a, 0), (b, 0), (b, WH), (a, WH)], a, b, 0, WH, 0.42)
    S.rect(a - 0.05, WH, b + 0.05, WH + 0.12, W_SEC, PAPER)
# 3 gate pillars with pyramid caps
def pillar(a):
    S.rect(a, 0, a + 1.2, 3.5, W_OUT, PAPER)
    courses(S, [(a, 0), (a + 1.2, 0), (a + 1.2, 3.5), (a, 3.5)], a, a + 1.2, 0, 3.5, 0.45)
    S.rect(a - 0.12, 3.5, a + 1.32, 3.78, W_OUT, PAPER)
    S.path(S.pts([(a - 0.05, 3.78), (a + 1.25, 3.78), (a + 0.6, 4.4)], True), W_OUT, PAPER)
pillar(5.6); pillar(10.7)
# 4 iron gate: solid lower leaves, bars above, arched top with the cross and the name
g0, g1 = 6.8, 10.7
S.rect(g0, 0, g1, 1.6, W_OUT, PAPER); S.path(f'M{X((g0 + g1)/2)} {Y(0)} V{Y(1.6)}', W_SEC)
S.path(f'M{X(g0)} {Y(3.3)} H{X(g1)}', W_SEC)
cx, r = (g0 + g1)/2, (g1 - g0)/2
arch = [(cx + r*math.cos(math.pi*i/30), 3.3 + 0.75*math.sin(math.pi*i/30)) for i in range(31)]
S.path(S.pts(arch), W_SEC)
for k in range(1, 16):
    xx = g0 + k*(g1 - g0)/16
    top = 3.3 + 0.75*math.sqrt(max(0, 1 - ((xx - cx)/r)**2)) + 0.12
    S.path(f'M{X(xx)} {Y(1.6)} V{Y(top)}', W_TEX)
S.path(f'M{X(cx)} {Y(4.05)} V{Y(4.75)} M{X(cx - 0.25)} {Y(4.5)} H{X(cx + 0.25)}', W_OUT)
S.el.append(f'<text x="{X(cx)}" y="{Y(3.38)}" text-anchor="middle" font-family="Arial" font-size="7" fill="{INK}">SAINT JOSEPH DE L&#39;APPARITION</text>')
S.ground(-1.5, 18.5)
S.scalebar(0, -1.4)
S.save(os.path.dirname(os.path.abspath(__file__)) + '/build/st-joseph_elevation.svg', RG + 1.0, -2.2, 19.2)
print('ok')
