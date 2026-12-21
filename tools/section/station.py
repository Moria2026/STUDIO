# Ottoman Ramla railway station (1891), platform elevation.
# After the historic photo "תחנת רכבת רמלה בתקופה העות׳מאנית", ישראל נגלית לעין, יד בן צבי (images/history/station-ottoman.webp in the app).
# Dimensions are estimates from one photo, not measured.
import sys, math; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
S = Sheet(60, 560); X, Y = S.X, S.Y
gf, cor, eave = 4.2, 4.5, 8.0       # ground floor top, cornice top, eave
L1, M1, R1 = 7.4, 10.0, 16.0        # left block end, middle end, wing end
wing_eave, wing_apex = 8.4, 11.0
# 1 hipped roof of the left block (behind the wing)
roof = [(-0.4, eave), (1.6, 9.9), (M1, 9.9), (M1, eave)]
S.path(S.pts(roof, True), W_OUT, PAPER)
for k in range(1, 6):
    yy = eave + k*0.32
    xl = -0.4 + (1.6 + 0.4)*(yy - eave)/(9.9 - eave)
    S.path(f'M{X(xl)} {Y(yy)} H{X(M1)}', W_TEX)
# 2 walls of the left block and middle bay (one outline)
S.rect(0, 0, M1, eave)
# 3 wing: wall and gable as one closed outline, then the bargeboard band along the rakes
wing = [(M1, 0), (M1, wing_eave), ((M1 + R1)/2, wing_apex), (R1, wing_eave), (R1, 0)]
S.path(S.pts(wing, True), W_OUT, PAPER)
ap = (M1 + R1)/2
barge = [(M1 - 0.35, wing_eave - 0.2), (ap, wing_apex + 0.25), (R1 + 0.35, wing_eave - 0.2), (R1 + 0.35, wing_eave - 0.45),
         (ap, wing_apex), (M1 - 0.35, wing_eave - 0.45)]
S.path(S.pts(barge, True), W_OUT, PAPER)
# small gable vent
S.path(S.pts([(ap - 0.45, 9.0), (ap, 9.6), (ap + 0.45, 9.0)], True), W_SEC, PAPER)
# 4 cornice band between the floors, running exactly between the outer edges of each block
S.rect(0, gf, M1, cor, W_SEC)
S.rect(M1, gf, R1, cor, W_SEC)
# balcony parapet in the middle bay (upper floor)
S.rect(L1, cor, M1, cor + 0.9, W_SEC)
# 5 openings
def window(x0, x1, y0, y1, shutters=True):
    S.rect(x0, y0, x1, y1, W_OUT)
    if shutters:
        xm = (x0 + x1)/2
        S.path(f'M{X(xm)} {Y(y0)} V{Y(y1)}', W_SEC)
        y = y0 + 0.25
        while y < y1 - 0.1:
            S.path(f'M{X(x0)} {Y(y)} H{X(x1)}', W_TEX); y += 0.25
def arched(x0, x1, y0, ys, sill=True):
    r = (x1 - x0)/2; c = x0 + r
    P = [(x0, y0), (x0, ys)] + [(c + r*math.cos(a), ys + r*math.sin(a)) for a in [math.pi - math.pi*i/30 for i in range(31)]] + [(x1, y0)]
    S.path(S.pts(P, True), W_OUT, PAPER)
window(2.4, 3.6, 0.9, 3.4)          # tall ground-floor window, left block
window(3.9, 4.7, 6.0, 7.2, False)   # small upper window
arched(8.1, 9.1, 1.2, 2.8)          # arched window, middle bay
S.path(f'M{X(8.1)} {Y(1.2)} H{X(9.1)}', W_SEC)
for x0 in (10.9, 12.6, 14.3):       # three arched openings in the wing
    arched(x0, x0 + 1.1, 0, 2.6)
S.rect(12.0, 3.4, 14.0, 4.1, W_SEC)  # station name board
window(11.5, 14.5, 5.3, 7.4)        # wide shuttered window, wing upper floor
# 6 platform edge, person, ground, scale bar
S.person(6.0)
S.ground(-1.5, R1 + 2.0)
S.scalebar(0, -1.4)
S.save(HERE + '/build/ottoman-station_elevation.svg', wing_apex + 1.2, -2.2, R1 + 2.5)
print('ok')
