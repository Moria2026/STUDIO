# One-storey stone house with a blocked pointed-arch tympanum over a blue double door, a reed screen on the low
# front wall, and its plastered neighbour with a pergola. From Moria's photo (27 Nov 2026, PXL_20261127_075746876).
# Dimensions are estimates from the photo, not measured.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import *; from bits import *
S = Sheet(60, 560); X, Y = S.X, S.Y
# 1 neighbour on the left: plastered block with a pergola on the roof terrace
S.rect(0, 0, 6.2, 3.4, W_OUT, PAPER)
S.rect(2.0, 3.4, 6.2, 4.9, W_OUT, PAPER)                          # set-back upper room
window(S, 3.3, 3.7, 4.5, 4.5, 3, False, False)
S.rect(1.6, 5.5, 6.6, 5.75, W_SEC, PAPER)                         # pergola beam
for xx in (1.75, 6.3): S.rect(xx, 3.4, xx + 0.15, 5.5, W_SEC, PAPER)
S.rect(0.3, 0, 1.6, 1.7, W_SEC, PAPER)                             # garden gate
# 2 the stone house
H0, H1 = 6.6, 16.0
S.rect(H0, 0, H1, 4.6, W_OUT, PAPER)
S.rect(H0 - 0.05, 4.6, H1 + 0.05, 4.8, W_SEC, PAPER)               # roof edge
courses(S, [(H0, 2.6), (H1, 2.6), (H1, 4.6), (H0, 4.6)], H0, H1, 2.6, 4.6, 0.33)
S.path(f'M{X(H0)} {Y(2.6)} H{X(H1)}', W_SEC)                       # plaster below, stone above
ta0, ta1 = 13.0, 15.0                                               # blocked pointed tympanum over the door
S.path(S.pts([(ta0, 2.8)] + pointed(ta0, ta1, 2.8, 0.62) + [(ta1, 2.8)], True), W_SEC, PAPER)
door(S, 13.2, 14.8, 2.6, 2, True)
shutter(S, 8.6, 1.6, 10.0, 2.55, 0.1)
S.rect(8.4, 3.2, 10.3, 3.9, W_SEC, PAPER)                           # old bracket frame on the wall
# water heater on the roof
S.rect(9.4, 4.8, 10.2, 6.2, W_OUT, PAPER)
S.path(f'M{X(10.2)} {Y(5.0)} L{X(11.6)} {Y(4.8)}', W_SEC)
# 3 low front wall with the reed screen, gate posts
S.rect(H0, 0, 12.6, 0.9, W_OUT, PAPER)
reed = [(H0 + 0.1, 0.9)] + [(H0 + 0.1 + i*0.3, 2.35 + 0.18*math.sin(i*0.55)) for i in range(20)] + [(12.5, 0.9)]
S.path(S.pts(reed, True), W_SEC, PAPER)
xx = H0 + 0.25
while xx < 12.45:
    yt = 2.35 + 0.18*math.sin((xx - H0 - 0.1)/0.3*0.55) - 0.05
    S.path(f'M{X(xx)} {Y(0.9)} V{Y(yt)}', W_TEX); xx += 0.12
rail(S, H0 + 0.1, 12.5, 0.9, 0.55, 20)
for a in (12.6, 15.2): S.rect(a, 0, a + 0.4, 1.35, W_OUT, PAPER)
S.ground(-1.5, 17.5)
S.scalebar(0, -1.4)
S.save(os.path.dirname(os.path.abspath(__file__)) + '/build/arch-house_elevation.svg', 7.2, -2.2, 18.1)
print('ok')
