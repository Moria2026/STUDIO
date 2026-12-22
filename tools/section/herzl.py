# Mandate-period building on Herzl St, street elevation: two storeys, curved balconies, arched bay; shops below.
# From Moria's photo (27 Nov 2026, PXL_20261127_071355865). Dimensions are estimates from the photo, not measured.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import *; from bits import *
S = Sheet(60, 560); X, Y = S.X, S.Y
G1, G2 = 4.3, 7.9                       # first-floor level, roof level
# low wing on the right first, so the main block's edge sits over it
S.rect(13.2, 0, 18.4, 4.9, W_OUT, PAPER)
S.rect(13.2, 4.9, 18.4, 5.25, W_SEC, PAPER)
S.path(S.pts([(13.6, 5.25), (13.6, 6.2), (17.9, 6.7), (17.9, 5.25)], False), W_SEC)   # pergola
for xx in (14.1, 16.6): S.rect(xx, 0, xx + 1.9, 3.3, W_OUT, PAPER)                       # two shopfronts
# main block: one outline with the stepped corner bay and the roof slab overhang
body = [(0, 0), (13.2, 0), (13.2, 6.9), (12.6, 6.9), (12.6, G2 + 0.35), (8.9, G2 + 0.35), (8.9, G2), (0, G2)]
S.path(S.pts(body, True), W_OUT, PAPER)
S.rect(-0.4, G2, 8.9, G2 + 0.3, W_OUT, PAPER)                     # roof slab
courses(S, body, 0, 13.2, G1, G2 + 0.35, 0.36)
S.path(f'M{X(0)} {Y(G1)} H{X(13.2)}', W_SEC)                       # shop fascia line
# shops: three roller shutters and a grilled kiosk
for a, b in ((0.4, 3.9), (4.5, 8.0)): shutter(S, a, 0, b, 3.6, 0.16)
S.rect(9.0, 0, 12.4, 3.0, W_OUT, PAPER)
for k in range(1, 9): S.path(f'M{X(9.0 + k*0.378)} {Y(0)} V{Y(3.0)}', W_TEX)
S.rect(9.0, 3.0, 12.4, 3.6, W_SEC, PAPER)                           # sign box
# corner bay: pilasters, arched fanlight and window
for xx in (8.95, 12.15): S.rect(xx, G1, xx + 0.4, G2 + 0.35, W_SEC, PAPER)
wx0, wx1 = 10.05, 11.45
S.rect(wx0, G1 + 0.9, wx1, G1 + 2.3, W_OUT, PAPER)
arc = [(wx0 + (wx1 - wx0)/2 + (wx1 - wx0)/2*math.cos(math.pi*i/30), G1 + 2.45 + 0.6*math.sin(math.pi*i/30)) for i in range(31)]
S.path(S.pts(arc, True), W_OUT, PAPER)
S.path(f'M{X((wx0 + wx1)/2)} {Y(G1 + 0.9)} V{Y(G1 + 2.3)}', W_TEX)
# two pairs of small windows above the curved balconies
for c in (1.9, 6.1):
    for d in (-0.75, 0, 0.75): window(S, c + d - 0.2, G1 + 2.1, c + d + 0.2, G1 + 2.65, 1, False, False)
# curved balconies: slab with a rounded front and a light rail
def balcony(a, b):
    S.rect(a, G1, b, G1 + 0.95, W_OUT, PAPER)
    S.path(f'M{X(a)} {Y(G1 + 0.3)} H{X(b)}', W_TEX)
    rail(S, a + 0.1, b - 0.1, G1 + 0.95, 0.55)
for a, b in ((0.6, 4.2), (4.8, 8.4), (9.6, 11.9)): balcony(a, b)
S.person(2.2, 'walk', 1.0)
S.ground(-1.5, 19.6)
S.scalebar(0, -1.4)
S.save(os.path.dirname(os.path.abspath(__file__)) + '/build/herzl-mandate_elevation.svg', G2 + 1.4, -2.2, 20.2)
print('ok')
