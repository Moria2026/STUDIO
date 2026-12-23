# Old stone ground floor with pointed-arch openings and a blue double door, plastered rooms built on top later,
# beside a new seven-storey block. From Moria's photo (27 Nov 2026, PXL_20261127_075956107).
# Dimensions are estimates from the photo, not measured.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style import *; from bits import *
S = Sheet(60, 560); X, Y = S.X, S.Y
GF = 4.0
# 1 new block on the right (behind its own garden wall): 7 storeys of 3.0 m over a 3.4 m entrance floor
N0, N1 = 13.6, 25.5
FH = 3.0; top = 3.4 + 6*FH
S.rect(N0, 0, N1, top, W_OUT, PAPER)
S.rect(N0 - 0.1, top, N1 + 0.1, top + 0.25, W_SEC, PAPER)
for k in range(6):
    y = 3.4 + k*FH
    S.path(f'M{X(N0)} {Y(y)} H{X(N1)}', W_SEC)
    S.rect(N0 + 0.8, y + 0.0, N0 + 7.6, y + 0.22, W_SEC, PAPER)           # balcony slab
    rail(S, N0 + 0.8, N0 + 7.6, y + 0.22, 1.0, 6)
    window(S, N0 + 1.8, y + 0.9, N0 + 6.2, y + 2.5, 3, False, False)
    window(S, N0 + 8.6, y + 1.0, N0 + 10.4, y + 2.2, 0, True, False)
S.rect(N0, 0, N1, 1.4, W_OUT, PAPER)                                     # garden wall
S.rect(N0 + 0.5, 0, N0 + 2.3, 1.4, W_SEC, PAPER)                         # gate
# 2 the old house: stone ground floor, plastered additions above
O1 = 13.6
S.rect(0, GF, 7.2, GF + 5.6, W_OUT, PAPER)                              # pink two-storey addition (left)
S.rect(7.2, GF, 13.0, GF + 3.0, W_OUT, PAPER)                           # one-storey addition
S.rect(8.6, GF, 12.4, GF + 9.2, W_OUT, PAPER)                           # tall room on top (middle)
shutter(S, 1.6, GF + 3.0, 3.4, GF + 4.3, 0.12)
shutter(S, 9.3, GF + 4.2, 10.8, GF + 5.4, 0.12)
window(S, 10.3, GF + 7.4, 11.6, GF + 8.4, 0, False, False)
window(S, 7.5, GF + 0.6, 8.1, GF + 2.6, 0, False, False)
gf = [(0, 0), (O1, 0), (O1, GF), (0, GF)]
S.path(S.pts(gf, True), W_OUT, PAPER)
holes = [[(1.6, 1.6), (2.6, 1.6), (2.6, 3.2), (1.6, 3.2)], [(4.1, 1.6), (5.1, 1.6), (5.1, 3.2), (4.1, 3.2)]]
courses(S, gf, 0, O1, 0, GF, 0.36, holes)
for a, b in ((1.6, 2.6), (4.1, 5.1)): window(S, a, 1.6, b, 3.2, 3, True, True)
door(S, 6.4, 7.6, 2.4, 2)                                                # old timber door
window(S, 8.4, 1.6, 10.0, 2.7, 5, True, False)
# pointed arch over the blue door, and the pointed gateway beside it
S.path(S.pts([(10.4, 2.6)] + pointed(10.4, 11.6, 2.6, 0.62) + [(11.6, 2.6)], True), W_OUT, PAPER)
door(S, 10.5, 11.5, 2.5, 2, True)
S.path(S.pts([(12.0, 0)] + [(12.0, 2.6)] + pointed(12.0, 13.4, 2.6, 0.62)[1:-1] + [(13.4, 2.6), (13.4, 0)], True), W_OUT, PAPER)
S.rect(12.1, 0, 13.3, 1.9, W_SEC, PAPER)
S.ground(-1.5, 26.5)
S.scalebar(0, -1.4)
S.save(os.path.dirname(os.path.abspath(__file__)) + '/build/old-new-houses_elevation.svg', top + 1.2, -2.2, 27.2)
print('ok')
