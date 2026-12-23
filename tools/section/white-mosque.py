# White Mosque compound, Ramla: a west-east cut through the courtyard, looking north to the White Tower.
# Courtyard 93 x 84 m (Israel MFA, via Wikipedia). Three vaulted cisterns under the courtyard: western, southern
# and eastern, barrel-vaulted on piers (HURI, via Wikipedia). Their sizes and depths are not published in what
# I could read, so the cisterns are schematic: placed by their named side of the courtyard, sizes estimated.
import sys; import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
CX = 3.9                          # tower centre line (the tower face runs 0..7.8)
S = Sheet(80 + 47*M, 1280); X, Y = S.X, S.Y
xw, xe = CX - 46.5, CX + 46.5      # courtyard west and east walls (inner faces)
# 1 cisterns, cut across their vaults (schematic)
# The cut runs west-east through the south part of the courtyard (looking north to the tower), so it passes
# through the southern cistern only. The western and eastern cisterns lie off the cut line: dashed, beyond.
for x0, x1, bays, name, beyond in ((xw + 5, xw + 17, 3, 'המאגר המערבי, מחוץ לקו החתך', True),
                                   (CX - 10, CX + 8, 4, 'המאגר הדרומי, חתוך', False),
                                   (xe - 17, xe - 5, 3, 'המאגר המזרחי, מחוץ לקו החתך', True)):
    fl = S.cistern(x0, x1, 0.6, 4.6, bays, beyond=beyond)
    S.label((x0 + x1)/2, fl - 1.4, name)
# 2 enclosure walls at both ends, cut: solid poché, ruined tops
for a, b in ((xw - 1.2, xw), (xe, xe + 1.2)):
    S.path(S.pts([(a, 0), (b, 0), (b, 3.2), (a, 3.4)], True), W_CUT, POCHE)
# 3 the tower beyond, in elevation, at the middle of the north side
EMBED = True
exec(open(HERE + '/tower.py').read())
# 4 ground: the courtyard surface between the walls, and the street outside them
S.ground(xw - 4.0, xe + 4.0)
S.label(CX, -9.3, 'חצר המסגד הלבן, 93 מ׳')
S.scalebar(xw - 3, -9.0)
S.save(HERE + '/build/white-mosque_section.svg', 30.5, -10.2, xe + 4.5, left_px=int(X(xw - 4.0)))
print('ok')
