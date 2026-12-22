# Imports Moria's ready-made facade photos (rectified, sky removed, 80 px per metre; from facade-photos/ she supplied)
# into cover/facades/<name>.webp and writes facades.json, the placement strip.py reads.
# Usage: python3 facades.py <facade-photos dir>     (the dir holds placement.json and photos/*.png)
import json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
MAXW, KB = 1600, 220
HIDE_RECT = {'minaret_elevation', 'st-joseph_elevation', 'industrial-hall_section'}   # the drawing stays outside the photo's rectangle
src = sys.argv[1]
place = json.load(open(src + '/placement.json'))
out = {}
for k, v in place.items():
    name = v['drawing'][:-4]
    im = Image.open(f"{src}/{v['file']}").convert('RGBA')
    if im.width > MAXW: im = im.resize((MAXW, round(im.height*MAXW/im.width)), Image.LANCZOS)
    fn = f'{ROOT}/cover/facades/{name}.webp'
    for q in range(80, 30, -5):
        im.save(fn, 'WEBP', quality=q, method=6, alpha_quality=80)
        if os.path.getsize(fn) <= KB*1024: break
    print(name, im.size, 'q', q, os.path.getsize(fn)//1024, 'KB')
    s = v['in_sheet']
    out[name] = {'x': s['x'], 'y': s['y'], 'width': s['width'], 'height': s['height'], 'hide': 'rect' if name in HIDE_RECT else 'sheet', 'note': v.get('note', '')}
json.dump(out, open(HERE + '/facades.json', 'w'), indent=1, ensure_ascii=False)
