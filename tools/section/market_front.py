# A photographic "front elevation" of the market entrance, composed from Moria's photo of the market (PXL_20261127_071723834).
# There is no photo of the entrance seen from the front, so this is a photomontage: the geometry is the drawing's (market.py),
# the surfaces (blue sign, steel, roof membrane, stalls, shutter) are taken from the photo, and the portal opening is the photo itself.
# Usage: python3 market_front.py <market.png of facade-photos>   -> cover/facades/market_entrance_elevation.webp
import sys, os, math, json
import numpy as np, cv2
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE); from style import pointed
ph = np.array(Image.open(sys.argv[1]).convert('RGB'))          # 1336x1264, 80 px/m, x = 0.8 m + u/80, ground at v = 1264
PX = 80; X0, X1 = -0.5, 19.5
c0, c1, c2, c3, cw, vs, bh = 0.6, 5.6, 13.4, 18.4, 0.14, 4.8, 0.45
ix0, ix1 = c1 + cw, c2 - cw
outer = pointed(ix0, ix1, vs, 0.58); inner = pointed(ix0, ix1, vs, 0.58, off=0.25)
crown = max(b for a, b in outer); s0, s1 = crown + 0.35, crown + 1.35
TOP = s1 + 0.1
W, H = round((X1 - X0)*PX), round(TOP*PX)
P = lambda x, y: ((x - X0)*PX, (TOP - y)*PX)
def bez(p0, p1, p2, n=30): return [((1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0], (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1]) for t in [i/n for i in range(n+1)]]
def band(xi, xo, yi, yo, bulge, th=0.25):
    up = bez((xi, yi), ((xi + xo)/2, (yi + yo)/2 + bulge), (xo, yo)); return up + [(a, b - th) for a, b in up[::-1]]
def mask(poly):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([P(*p) for p in poly], fill=255)
    return np.array(m.filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(0.7)))[..., None]/255.0
out = np.zeros((H, W, 3), np.float32); alpha = np.zeros((H, W, 1), np.float32)
def put(tex, poly):
    global out, alpha
    m = mask(poly); out = tex*m + out*(1 - m); alpha = np.maximum(alpha, m)
def photo_tex(u0, v0, u1, v1, x0, y0, x1, y1):
    """The photo crop (pixels) stretched over the metre rectangle on the canvas."""
    c = cv2.resize(ph[v0:v1, u0:u1], (round((x1 - x0)*PX), round((y1 - y0)*PX)), interpolation=cv2.INTER_AREA).astype(np.float32)
    t = np.zeros((H, W, 3), np.float32); ox, oy = round(P(x0, y1)[0]), round(P(x0, y1)[1])
    t[max(0, oy):oy + c.shape[0], max(0, ox):ox + c.shape[1]] = c[max(0, -oy):, max(0, -ox):][:H - max(0, oy), :W - max(0, ox)]
    return t
rng = np.random.default_rng(4)
def steel(x0, y0, x1, y1, base=(58, 61, 66)):
    """Dark painted steel, with a soft highlight on the left and fine noise, as in the photo's columns."""
    xs = (np.arange(W)[None, :, None]/PX + X0 - x0)/max(1e-3, (x1 - x0))
    g = 1.0 + 0.35*np.clip(1 - xs*2.2, 0, 1) - 0.1*np.clip(xs, 0, 1)
    return np.clip(np.array(base, np.float32)*g + rng.normal(0, 3.5, (H, W, 1)), 0, 255)
# 1 roof bands: membrane (cream, from the photo's ceiling) with a steel edge
mem = lambda: photo_tex(60, 230, 330, 300, X0, 0, X1, TOP)   # a plain strip of the cream membrane stretched over the canvas
L = band(c1 - cw, c0 - 0.5, vs - bh - 0.05, 3.5, 0.8); R = band(c2 + cw, c3 + 0.5, vs - bh - 0.05, 3.5, 0.8)
for b in (L, R):
    put(steel(0, 0, 1, 1, (70, 70, 72)), b)
    k = len(b)//2; top = b[:k]; low = b[k:][::-1]
    inner_ = [((a + c)/2, (bb + d)/2 + 0.02) for (a, bb), (c, d) in zip(top, low)]
    put(mem(), top + [(a, bb - 0.15) for a, bb in top[::-1]])
# 2 outer columns, central columns
col = lambda c, y1: [(c - cw, 0), (c + cw, 0), (c + cw, y1), (c - cw, y1)]
for c in (c0, c3): put(steel(c - cw, 0, c + cw, 3.6), col(c, 3.7))
# 3 stalls: the left stall and the right shutter, from the photo
put(photo_tex(0, 1000, 440, 1264, c0 + cw, 0, c1 - cw, 2.6), [(c0 + cw, 0), (c1 - cw, 0), (c1 - cw, 2.6), (c0 + cw, 2.6)])
put(photo_tex(1160, 900, 1305, 1250, c2 + cw, 0, c3 - cw, 2.8), [(c2 + cw, 0), (c3 - cw, 0), (c3 - cw, 2.8), (c2 + cw, 2.8)])   # shutter slats stretch sideways without a seam
put(steel(0, 0, 1, 1, (170, 172, 175)), [(c2 + cw, 2.8), (c3 - cw, 2.8), (c3 - cw, 3.25), (c2 + cw, 3.25)])
# 4 the portal opening: the photo itself (rectangle below the beam, then the vault)
opening = [(ix0, 0), (ix1, 0), (ix1, vs - bh), (ix0, vs - bh)]
put(photo_tex(0, 0, 1336, 1264, 0.8, 0, 0.8 + 1336/PX, 1264/PX), opening)
put(photo_tex(0, 0, 1336, 1264, 0.8, 0, 0.8 + 1336/PX, 1264/PX), inner + [inner[0]])
# 5 beam, central columns, sign band
put(steel(ix0, vs - bh, ix1, vs, (52, 55, 60)), [(ix0, vs - bh), (ix1, vs - bh), (ix1, vs), (ix0, vs)])
for c in (c1, c2): put(steel(c - cw, 0, c + cw, s0), col(c, s0))
# the vault's ribs: a steel ring around the opening
ring = outer + inner[::-1]; put(steel(0, 0, 1, 1, (64, 66, 70)), ring)
sign = blue = np.array(ph[10:70, 20:60].reshape(-1, 3).mean(0), np.float32)
base = np.tile(blue, (H, W, 1)) + rng.normal(0, 2, (H, W, 1))
sx0, sx1 = c0 - cw, c3 + cw
tex = base.copy(); a = round(P(c0 - cw + 2.4, 0)[0]); b = a + 1100; y0 = round(P(0, s1)[1]); tex[y0:y0 + 80, a:b] = ph[0:80, 0:1100]
put(tex, [(sx0, s0), (sx1, s0), (sx1, s1), (sx0, s1)])
# 6 a thin dark edge to each shape so the montage reads as one object, then write the file
a8 = (alpha[..., 0]*255).astype(np.uint8)
edge = cv2.dilate(a8, np.ones((3, 3), np.uint8)) - cv2.erode(a8, np.ones((3, 3), np.uint8))
out = out*(1 - 0.35*(edge[..., None]/255.0))
rgba = np.dstack([np.clip(out, 0, 255).astype(np.uint8), a8])
im = Image.fromarray(rgba)
fn = ROOT + '/cover/facades/market_entrance_elevation.webp'
for q in range(85, 30, -5):
    im.save(fn, 'WEBP', quality=q, method=6, alpha_quality=90)
    if os.path.getsize(fn) <= 220*1024: break
json.dump({'x': 60 + X0*40, 'y': round(520 - TOP*40, 2), 'width': W/2, 'height': H/2}, open(HERE + '/build/market_front_place.json', 'w'))
print('market front', W, H, 'q', q, os.path.getsize(fn)//1024, 'KB; place x', 60 + X0*40, 'y', 520 - TOP*40, 'w', W/2, 'h', H/2)
