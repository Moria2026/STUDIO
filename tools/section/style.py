# Shared drawing style for the Ramla section. Every element is a closed path or a line whose ends
# sit exactly on another element's edge. Shapes are drawn back to front with a paper fill, so anything
# behind is hidden instead of crossing. Joins are mitred and caps are butt, so nothing overshoots.
import math, os
STRIP = os.environ.get('STRIP') == '1'
M = 40
INK, POCHE, EARTH, PAPER = '#3a2e26', '#8a7563', '#e3d9cc', '#FFFFFF'
PINK, PINK_FILL = '#F037B0', '#FBD3EE'   # metro pink, from the app (cover/lab.js)
W_CUT, W_OUT, W_SEC, W_TEX = 2.2, 1.1, 0.6, 0.3
class Sheet:
    def __init__(self, x0=60, g=520):
        self.x0, self.g, self.el, self.defs = x0, g, [], []
        self.gx = None  # x extent of the heavy ground line in px, for joining sheets into a strip
        self.ground_px = g  # street level in px; a section that goes below ground sets this to its street line
    def X(self, m): return round(self.x0 + m*M, 2)
    def Y(self, m): return round(self.g - m*M, 2)
    def pts(self, P, close=False):
        return 'M' + ' L'.join(f'{self.X(a)} {self.Y(b)}' for a, b in P) + (' Z' if close else '')
    def path(self, d, w=0, fill='none', extra='', ink=None):
        st = f'stroke="{ink or INK}" stroke-width="{w}"' if w else 'stroke="none"'
        self.el.append(f'<path d="{d}" fill="{fill}" {st} stroke-linejoin="miter" stroke-miterlimit="10" '
                       f'stroke-linecap="butt" vector-effect="non-scaling-stroke" {extra}/>')
    def rect(self, x0, y0, x1, y1, w=W_OUT, fill=PAPER, extra=''):
        self.path(self.pts([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], True), w, fill, extra)
    def clip(self, cid, d, rule='nonzero'):
        self.defs.append(f'<clipPath id="{cid}"><path d="{d}" clip-rule="{rule}"/></clipPath>')
    def person(self, x, kind='m', s=1.0, bag=0):
        """A figure as one closed outline plus a head. kind: m (trousers), w (dress), c (child).
        s scales the height; bag=+1/-1 hangs a bag on the right/left hand. Paper fill hides what is behind."""
        if kind == 'c': s *= 0.68
        f = lambda P: [(x + a*s, b*s) for a, b in P]
        if kind == 'w':
            P = [(-0.24, 0), (0.24, 0), (0.15, 0.9), (0.16, 1.42), (-0.16, 1.42), (-0.15, 0.9)]
        else:
            P = [(-0.2, 0), (-0.06, 0), (0, 0.7), (0.06, 0), (0.2, 0), (0.13, 0.85), (0.17, 1.42), (-0.17, 1.42), (-0.13, 0.85)]
        if kind == 'walk':  # stride: legs apart, one shorter step
            P = [(-0.34, 0), (-0.19, 0), (0, 0.66), (0.12, 0), (0.27, 0), (0.13, 0.85), (0.17, 1.42), (-0.17, 1.42), (-0.13, 0.85)]
        self.path(self.pts(f(P), True), W_SEC, PAPER)
        if bag:
            bx = 0.2*bag
            B = [(bx, 0.55), (bx + 0.22*bag, 0.55), (bx + 0.22*bag, 0.85), (bx, 0.85)]
            self.path(self.pts(f(B), True), W_SEC, PAPER)
        self.el.append(f'<circle cx="{self.X(x)}" cy="{self.Y(1.58*s)}" r="{0.12*M*s}" fill="{PAPER}" stroke="{INK}" '
                       f'stroke-width="{W_SEC}" vector-effect="non-scaling-stroke"/>')
    def crowd(self, specs):
        """specs: list of (x, kind, scale, bag), drawn in the given order (back first)."""
        for sp in specs: self.person(*sp)
    def dig(self, x0, x1, d0, d1, walls=(), tag=''):
        """An excavation below the street as a dashed outline from depth d0 to d1 (metres, positive down),
        with wall remains as small closed blocks. Position and depth are schematic unless a report gives them."""
        P = [(x0, -d0), (x1, -d0), (x1, -d1), (x0, -d1)]
        self.path(self.pts(P, True), W_OUT*1.3, PAPER, extra='stroke-dasharray="9 5"')
        for (a, b, h) in walls:
            self.rect(a, -d1, b, -d1 + h, W_SEC, POCHE)
        if tag:
            self.label((x0 + x1)/2, -d1 - 0.55, tag, 10)
    def car(self, x, facing=1, ink=None):
        """A private car in side view, about 4.3 m long, standing on the ground at x (its middle)."""
        f = lambda P: [(x + a*facing, b) for a, b in P]
        body = [(-2.15, 0.35), (-2.15, 0.85), (-1.9, 0.95), (-1.0, 1.0), (-0.45, 1.45), (0.95, 1.45), (1.55, 0.98),
                (2.1, 0.85), (2.15, 0.35)]
        self.path(self.pts(f(body), True), W_SEC, PAPER, ink=ink)
        win = [(-0.35, 1.0), (0.2, 1.0), (0.2, 1.36), (-0.3, 1.36)], [(0.32, 1.0), (1.3, 1.0), (0.9, 1.36), (0.32, 1.36)]
        for wv in win: self.path(self.pts(f(wv), True), W_TEX, PAPER, ink=ink)
        for wx in (-1.35, 1.35):
            self.el.append(f'<circle cx="{self.X(x + wx*facing)}" cy="{self.Y(0.33)}" r="{0.33*M}" fill="{PAPER}" '
                           f'stroke="{ink or INK}" stroke-width="{W_SEC}" vector-effect="non-scaling-stroke"/>')
    def label(self, x, y, text, size=11, ink=None):
        """A Hebrew label centred at (x, y) metres. Marked so the preview renderer can order it right to left."""
        self.el.append(f'<text class="he" x="{self.X(x)}" y="{self.Y(y)}" text-anchor="middle" direction="rtl" '
                       f'font-family="Arial" font-size="{size}" fill="{ink or INK}">{text}</text>')
    def cistern(self, x0, x1, top, h, bays, roof=0.8, wall=0.8, k=0.5, beyond=False):
        """A vaulted underground cistern cut across its vaults: one evenodd poché block minus the void.
        top = depth of the roof's upper face below the ground (m), h = clear height inside."""
        y_top = -top; y_in = y_top - roof; y_fl = y_in - h
        pier = 0.8; span = (x1 - x0 - (bays - 1)*pier)/bays
        rise = span/2 if k == 0.5 else max(b for a, b in pointed(0, span, 0, k))
        ys = y_in - rise
        voids = []   # one void per bay; the cut passes through the row of pillars, so pillars stand floor to vault
        for i in range(bays):
            a = x0 + i*(span + pier)
            voids.append([(a, y_fl), (a, ys)] + pointed(a, a + span, ys, k)[1:-1] + [(a + span, ys), (a + span, y_fl)])
        block = [(x0 - wall, y_fl - 0.6), (x1 + wall, y_fl - 0.6), (x1 + wall, y_top), (x0 - wall, y_top)]
        if beyond:   # not on the cut line: outline only, dashed, no poché
            d = self.pts(block, True) + ' ' + ' '.join(self.pts(v, True) for v in voids)
            self.path(d, W_OUT*1.3, 'none', extra='stroke-dasharray="9 5"')
        else:
            self.path(self.pts(block, True) + ' ' + ' '.join(self.pts(v, True) for v in voids), W_CUT, POCHE, extra='fill-rule="evenodd"')
        return y_fl
    def scalebar(self, x, y):
        if STRIP: return
        X, Y = self.X, self.Y
        self.path(f'M{X(x)} {Y(y)} H{X(x+5)}', W_SEC)
        for v, t in ((0, 0.1), (1, 0.07), (5, 0.1)):
            self.path(f'M{X(x+v)} {Y(y-t)} V{Y(y+t)}', W_SEC)
            self.el.append(f'<text x="{X(x+v)}" y="{Y(y)+16}" text-anchor="middle" font-family="Arial" font-size="11" fill="{INK}">{v}</text>')
        self.el.append(f'<text x="{X(x+5)+10}" y="{Y(y)+4}" font-family="Arial" font-size="11" fill="{INK}">m</text>')
    def ground(self, x0, x1, step=0.5):
        for k in range(int((x1-x0)/step)):
            xx = x0 + 0.25 + k*step
            self.path(f'M{self.X(xx)} {self.Y(0)} L{self.X(xx-0.25)} {self.Y(-0.25)}', W_TEX)
        self.path(f'M{self.X(x0)} {self.Y(0)} H{self.X(x1)}', W_CUT*1.3)
        self.gx = (self.X(x0), self.X(x1))
    def save(self, fn, top_m, bottom_m, right_m, left_px=0):
        top, bot = int(self.Y(top_m)), int(self.Y(bottom_m))
        Wd = int(self.X(right_m))
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{left_px} {top} {Wd-left_px} {bot-top}" '
               f'width="{Wd-left_px}" height="{bot-top}" data-ground="{self.ground_px}" data-gx="{self.gx[0]} {self.gx[1]}"><defs>' + ''.join(self.defs) + '</defs>\n' + '\n'.join(self.el) + '</svg>')
        open(fn, 'w').write(svg)
def pointed(x0, x1, ys, k, off=0.0, n=40):
    """Points of a two-centred pointed arch from x0 to x1 springing at ys. off shrinks the radius (inner line)."""
    s = x1 - x0; R = k*s; cL, cR = x0 + R, x1 - R; mid = x0 + s/2
    aL = math.acos((mid - cL)/R); aR = math.acos((mid - cR)/R); r = R - off
    P = [(cL + r*math.cos(math.pi - (math.pi - aL)*i/n), ys + r*math.sin(math.pi - (math.pi - aL)*i/n)) for i in range(n+1)]
    P += [(cR + r*math.cos(aR - aR*i/n), ys + r*math.sin(aR - aR*i/n)) for i in range(1, n+1)]
    return P
def arc_y(P, x):
    """Height of a pointed-arch polyline at x (linear between samples)."""
    for (a, b), (c, d) in zip(P, P[1:]):
        if min(a, c) <= x <= max(a, c) and a != c:
            return b + (d - b)*(x - a)/(c - a)
    raise ValueError(x)
