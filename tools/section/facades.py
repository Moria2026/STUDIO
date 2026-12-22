# Imports Moria's ready-made facade photos (rectified, sky removed, 80 px per metre; from facade-photos/ she supplied)
# into cover/facades/<name>.webp and writes facades.json, the placement strip.py reads.
# Usage: python3 facades.py <facade-photos dir>     (the dir holds placement.json and photos/*.png)
import json, os, sys
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
MAXW, KB = 1600, 220
HIDE_OVERLAY = {'market_entrance_elevation'}   # the drawing stays whole; the photo shows only through the portal opening
HIDE_RECT = {'minaret_elevation', 'st-joseph_elevation', 'industrial-hall_section'}   # the drawing stays outside the photo's rectangle
RET = json.load(open(HERE + '/facades_retouch.json')) if os.environ.get('RETOUCH', '1') != '0' else {}
def retouch(im, r):
    a = np.array(im); H, W = a.shape[:2]
    if 'level_top' in r:   # shear: top edge becomes level, verticals and the ground line stay put
        yl, yr, yo, cut = r['level_top']
        ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
        top = yl + (yr - yl)*xs/W
        t = (ys - yo)/(H - yo)
        src_y = np.where(ys >= yo, top + t*(H - top), top + (ys - yo))
        a = cv2.remap(a, xs, src_y.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        a[:cut, :, 3] = 0
    for p in r.get('patch', []):   # cover a small obstacle with clean wall from the same photo
        x0, y0, x1, y1 = p['dest']; sx0, sy0, sx1, sy1 = p['src']
        t = a[sy0:sy1, sx0:sx1]; t = np.hstack([t, t[:, ::-1]]*(((x1 - x0)//(sx1 - sx0)) + 2))[:, :x1 - x0]
        f = p.get('feather', 10); m = np.zeros((y1 - y0, x1 - x0), np.float32); m[:, f:-f] = 1; m[:f] = 0
        m = cv2.GaussianBlur(m, (0, 0), f/2.5)[..., None]
        a[y0:y1, x0:x1] = (t*m + a[y0:y1, x0:x1]*(1 - m)).astype(np.uint8)
    if 'silhouette' in r:
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(r['silhouette'], np.int32)], 255)
        a[..., 3] = (a[..., 3].astype(np.uint16)*m//255).astype(np.uint8)
    return Image.fromarray(a)
src = sys.argv[1]
place = json.load(open(src + '/placement.json'))
out = {}
for k, v in place.items():
    name = v['drawing'][:-4]
    im = Image.open(f"{src}/{v['file']}").convert('RGBA')
    if name in RET: im = retouch(im, RET[name])
    if im.width > MAXW: im = im.resize((MAXW, round(im.height*MAXW/im.width)), Image.LANCZOS)
    fn = f'{ROOT}/cover/facades/{name}.webp'
    for q in range(80, 30, -5):
        im.save(fn, 'WEBP', quality=q, method=6, alpha_quality=80)
        if os.path.getsize(fn) <= KB*1024: break
    print(name, im.size, 'q', q, os.path.getsize(fn)//1024, 'KB')
    s = v['in_sheet']
    out[name] = {'x': s['x'], 'y': s['y'], 'width': s['width'], 'height': s['height'], 'hide': 'overlay' if name in HIDE_OVERLAY else 'rect' if name in HIDE_RECT else 'sheet', 'note': v.get('note', '')}
json.dump(out, open(HERE + '/facades.json', 'w'), indent=1, ensure_ascii=False)
# the market has no photo of its front: a photomontage built from the market photo replaces its webp (see market_front.py)
import subprocess
subprocess.run(['python3', HERE + ('/market_front.py' if os.environ.get('MARKET') == 'montage' else '/market_scene.py'), f"{src}/photos/market.png"], check=True)
pl = json.load(open(HERE + '/build/market_front_place.json'))
out['market_entrance_elevation'].update(pl, hide='sheet')
json.dump(out, open(HERE + '/facades.json', 'w'), indent=1, ensure_ascii=False)
