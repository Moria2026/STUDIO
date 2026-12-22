# Rectifies Moria's facade photos (perspective -> flat rectangle) into cover/facades/<name>.webp with an alpha channel.
# Usage: python3 facades.py [name ...]      photos are read from tools/section/photos/ (not committed; see facades.json).
import json, os, sys
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
MAXW, MAXKB, PXM = 1600, 150, 60      # at most 1600 px wide, about 60 px per metre
cfg = json.load(open(HERE + '/facades.json'))
def build(name, c):
    im = cv2.imread(f"{HERE}/photos/{c['photo']}")
    if im is None: raise SystemExit('missing photo ' + c['photo'])
    w_px = min(MAXW, int(c['width_m'] * PXM)); h_px = round(w_px * c['height_m'] / c['width_m'])
    src = np.float32(c['corners']); dst = np.float32([[0, 0], [w_px, 0], [w_px, h_px], [0, h_px]])
    out = cv2.warpPerspective(im, cv2.getPerspectiveTransform(src, dst), (w_px, h_px), flags=cv2.INTER_AREA)
    k = w_px / 1600.0     # patch and mask coordinates are given for a 1600 px wide facade
    for p in c.get('patch', []):   # a small obstacle covered with clean wall from elsewhere (source mirror-tiled, feathered edge)
        x0, y0, x1, y1 = [round(v * k) for v in p['dest']]; sx0, sy0, sx1, sy1 = [round(v * k) for v in p['src']]
        src_ = out[sy0:sy1, sx0:sx1]; tile = np.hstack([src_, src_[:, ::-1]] * (((x1 - x0) // max(1, sx1 - sx0)) + 2))[:, :x1 - x0]
        tile = cv2.resize(tile, (x1 - x0, y1 - y0)) if tile.shape[0] != y1 - y0 else tile
        f = max(1, round(p.get('feather', 12) * k)); a = np.zeros((y1 - y0, x1 - x0), np.float32); a[:, f:-f] = 1; a[:f, :] = 0
        a = cv2.GaussianBlur(a, (0, 0), f / 2.5)[..., None]
        out[y0:y1, x0:x1] = (tile * a + out[y0:y1, x0:x1] * (1 - a)).astype(np.uint8)
    alpha = np.full((h_px, w_px), 255, np.uint8)
    for poly in c.get('mask_out', []):   # regions outside the building, in rectified pixels
        cv2.fillPoly(alpha, [np.array(poly, np.int32)], 0)
    rgba = np.dstack([out, alpha])
    fn = f'{ROOT}/cover/facades/{name}.webp'
    for q in range(85, 20, -5):
        cv2.imwrite(fn, rgba, [cv2.IMWRITE_WEBP_QUALITY, q])
        if os.path.getsize(fn) <= MAXKB * 1024: break
    print(name, w_px, 'x', h_px, 'q', q, os.path.getsize(fn)//1024, 'KB')
for n, c in cfg.items():
    if n.startswith('_') or (len(sys.argv) > 1 and n not in sys.argv[1:]): continue
    build(n, c)
