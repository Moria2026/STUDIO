# Cut-outs from Moria's street photos (27.11.2026) for the stretches of the street that have no facade photo:
# trees, palms, a lamp post and a wall, keyed out of the blue sky. Each one is used once.
# The sources are in tools/section/street_src/ (not committed; Drive folder "תמונות רמלה"). Coordinates are in the 2212-px-wide
# preview of each photo (multiply by 1.84 for the 4080-px original). Heights in metres are estimates from the surroundings.
# Usage: python3 street_cutouts.py     -> cover/facades/street-*.webp and build/cutouts.json (x is set later, by fillers.py)
import json, os
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); K = 1.84
def sky_alpha(a):
    r, g, b = [a[..., i].astype(np.int16) for i in range(3)]
    sky = (b > g + 14) & (b > r + 38) & (b > 110)
    sky = cv2.morphologyEx(sky.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(bool)
    al = (~sky).astype(np.uint8)*255
    al = cv2.erode(al, np.ones((3, 3), np.uint8))                         # no blue fringe
    return cv2.GaussianBlur(al, (0, 0), 0.9)
def crop(name, box):
    im = cv2.imread(f'{HERE}/street_src/{name}.jpg')[..., ::-1]
    x0, y0, x1, y1 = [round(v*K) for v in box]
    return im[y0:y1, x0:x1].copy()
out = []
def save(fn, rgb, alpha, h_m, max_w=1500):
    """h_m: the height of the cut-out on the street, in metres; its width follows the picture."""
    h, w = alpha.shape; wm = w/h*h_m
    s = min(1.0, max_w/w, 1400/h); rgb = cv2.resize(rgb, (round(w*s), round(h*s)), interpolation=cv2.INTER_AREA); alpha = cv2.resize(alpha, (round(w*s), round(h*s)), interpolation=cv2.INTER_AREA)
    im = Image.fromarray(np.dstack([rgb, alpha]))
    for q in range(80, 30, -5):
        im.save(f'{ROOT}/cover/facades/{fn}.webp', 'WEBP', quality=q, method=6, alpha_quality=80)
        if os.path.getsize(f'{ROOT}/cover/facades/{fn}.webp') <= 130*1024: break
    out.append({'name': fn, 'file': f'cover/facades/{fn}.webp', 'width_m': round(wm, 2), 'height_m': h_m})
    print(fn, im.size, round(wm, 1), 'x', h_m, 'm', os.path.getsize(f'{ROOT}/cover/facades/{fn}.webp')//1024, 'KB')
def keyed(fn, name, box, h_m):
    c = crop(name, box); save(fn, c, sky_alpha(c), h_m)
# the park behind its iron fence: a big broadleaf tree, palms, cypresses and a stone building, standing on the fence wall
keyed('street-park', 'park', (520, 400, 2212, 985), 16.5)
# a conifer on the left of the park photo
keyed('street-conifer', 'park', (35, 255, 395, 880), 17.0)
# a tall date palm in the lane (its trunk is cut where the roofs begin)
keyed('street-date-palm', 'palm', (1070, 665, 1235, 928), 12.0)
# a teal street lamp: the top (against the sky) is cut out; the pole is extended down to the pavement with its own colour
c = crop('lamp', (990, 70, 1445, 780)); al = sky_alpha(c)
pole = c[300:600, 20:80].reshape(-1, 3); col = np.median(pole[(pole[:, 1] > pole[:, 0] + 40)], axis=0).astype(np.uint8)
H = c.shape[0]; ext = 620                                                   # pixels of pole below the cut, to reach the ground
rgb = np.vstack([c, np.tile(col, (ext, c.shape[1], 1))]); alpha = np.vstack([al, np.zeros((ext, c.shape[1]), np.uint8)])
px = np.where(al[H - 30] > 128)[0]; px = px[(px > 0) & (px < 120)]                # the pole's columns at the cut
if len(px): alpha[H:, px.min():px.max() + 1] = 255
rgb = rgb.astype(np.float32); rgb[H:, :px.min()] = 0; rgb[H:, px.max() + 1:] = 0
save('street-lamp', rgb.astype(np.uint8), alpha, 9.0)
# the mural of the pool of arches on a garden wall: the wall is straightened (perspective) so its top is level
im = cv2.imread(f'{HERE}/street_src/mural.jpg')[..., ::-1]
src = np.float32([[0, 197*K], [2112*K, 337*K], [2112*K, 1488*K], [0, 1500*K]]); W, Hh = 1700, 1000
M = cv2.getPerspectiveTransform(src, np.float32([[0, 0], [W, 0], [W, Hh], [0, Hh]]))
wall = cv2.warpPerspective(im, M, (W, Hh), flags=cv2.INTER_AREA)
save('street-mural', wall, np.full((Hh, W), 255, np.uint8), 4.6)
json.dump(out, open(HERE + '/build/cutouts.json', 'w'), indent=0)
