# Ruined industrial hall, roofless: a section across the hall. The cut passes through the two long side walls
# and their brick piers (poché); the back wall with its doorway is seen beyond. Rubble on the floor.
# From Moria's photo (27 Nov 2026, PXL_20261127_082255703). Dimensions are estimates from the photo, not measured.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import *; from bits import *
S = Sheet(60, 560); X, Y = S.X, S.Y
L, R, T = 0.0, 15.0, 0.6            # inner faces of the side walls, wall thickness
WH, PH = 3.6, 5.2                   # wall height, pier height (the piers once carried the roof)
# 1 back wall beyond: stone, lower and ruined at the top, with a doorway and a blocked window
back = [(L, 0), (L, 3.3), (3.0, 3.4), (5.5, 3.2), (9.0, 3.35), (12.5, 3.15), (R, 3.3), (R, 0)]
S.path(S.pts(back, True), W_OUT, PAPER)
dw = [(6.2, 0), (8.2, 0), (8.2, 2.3), (6.2, 2.3)]
courses(S, back, L, R, 0, 3.4, 0.38, [dw])
S.rect(6.2, 0, 8.2, 2.3, W_OUT, PAPER)
S.rect(6.0, 2.3, 8.4, 2.55, W_SEC, PAPER)                            # lintel
S.rect(10.0, 0.6, 11.2, 1.7, W_SEC, PAPER)                           # blocked window
S.rect(2.0, 0.5, 3.2, 1.6, W_SEC, PAPER)
# 2 cut side walls with their piers, as poché
for a in (L - T, R):
    S.path(S.pts([(a, 0), (a + T, 0), (a + T, PH), (a, PH)], True), W_CUT, POCHE)
    S.path(f'M{X(a)} {Y(WH)} H{X(a + T)}', W_SEC)                    # where the wall stops and the pier goes on
# 3 rubble and rubbish on the floor
import random; random.seed(3)
x = L + 0.4
while x < R - 0.5:
    w = random.uniform(0.25, 0.7); h = random.uniform(0.06, 0.22)
    S.path(S.pts([(x, 0), (x + w*0.15, h), (x + w*0.8, h*0.8), (x + w, 0)], True), W_TEX, PAPER)
    x += w + random.uniform(0.2, 0.9)
S.ground(-2.0, R + 2.0)
S.scalebar(0, -1.4)
S.save(os.path.dirname(os.path.abspath(__file__)) + '/build/industrial-hall_section.svg', PH + 1.2, -2.2, R + 2.6)
print('ok')
