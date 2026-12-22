# The market as one whole scene: Moria's photo of the market entrance (PXL_20261127_071723834) at its own scale, not cut to the
# drawing's outline. The edges dissolve softly instead of ending on a hard rectangle, the light is warmed and a little hazy,
# so the picture has the atmosphere of the place. The ground line stays the photo's own bottom edge.
# Usage: python3 market_scene.py <market.png of facade-photos>   -> cover/facades/market_entrance_elevation.webp
import sys, os, json
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
im = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)      # 1336x1264 at 80 px/m
H, W = im.shape[:2]
rng = np.random.default_rng(7)
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
# 1 colour: warm, a touch more contrast, haze that grows with height (the street's dusty light)
im[..., 0] *= 1.04; im[..., 2] *= 0.95
im = (im - 128)*1.06 + 128
haze = np.clip(1 - ys/H, 0, 1)[..., None]**1.6*0.22
im = im*(1 - haze) + np.array([252, 240, 222], np.float32)*haze
# 2 a soft vignette, stronger toward the corners
vx = (xs - W/2)/(W/2); vg = 1 - 0.16*np.clip(vx**2 + ((ys - H*0.55)/(H*0.6))**2 - 0.35, 0, 1.4)
im *= vg[..., None]
# 3 edges: dissolve on the left, right and top over about a metre, with a wobble so it never reads as a straight cut; the bottom stays on the ground line
noise = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 28); noise /= np.abs(noise).max()
d = np.minimum(np.minimum(xs, W - 1 - xs), ys) + noise*42
a = np.clip(d/95.0, 0, 1); a = a*a*(3 - 2*a)
rgba = np.dstack([np.clip(im, 0, 255).astype(np.uint8), (a*255).astype(np.uint8)])
fn = ROOT + '/cover/facades/market_entrance_elevation.webp'
img = Image.fromarray(rgba)
for q in range(85, 30, -5):
    img.save(fn, 'WEBP', quality=q, method=6, alpha_quality=85)
    if os.path.getsize(fn) <= 220*1024: break
json.dump({'x': 92.0, 'y': -112.0, 'width': W/2, 'height': H/2}, open(HERE + '/build/market_front_place.json', 'w'))
print('market scene', W, H, 'q', q, os.path.getsize(fn)//1024, 'KB')
