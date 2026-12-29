# Completes the trees whose crowns were cut by the panorama or by removing the sky.
# The missing leaves are clumps copied from the same tree, set behind the photograph, so nothing that was photographed is covered
# (except for its pale sky fringe, and the crowns marked front=True, which stand before a building). The added leaves are a reconstruction, not a photograph.
# Reads tools/streets/originals/fronts-*.webp, writes cover/fronts/*.webp. Usage: python3 tools/streets/complete_trees.py
import os
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# front -> trees: the box its leaves are copied from, the parts of its crown to fill (ellipses: centre x, centre y, radius x, radius y), options
TREES = {
    'dani-mas': [((566, 112, 722, 190), [(596, 152, 33, 34), (612, 134, 32, 25), (648, 140, 30, 28), (676, 138, 38, 29), (694, 152, 30, 34), (656, 168, 28, 20)], dict(haze=True)),
                 ((1185, 122, 1288, 210), [(1226, 152, 34, 26), (1262, 146, 24, 24)], {})],
    'sadeh-south-east': [((70, 72, 188, 165), [(112, 112, 44, 36), (142, 104, 40, 35), (168, 124, 24, 30)], {}),
                         ((1460, 150, 1515, 178), [(1503, 160, 16, 11)], {})],
    'herzl-north': [((525, 45, 628, 112), [(618, 74, 32, 32), (638, 104, 23, 26)], dict(front=True)),
                    ((1488, 100, 1590, 170), [(1508, 116, 17, 22), (1526, 126, 20, 17)], {})],
    'herzl-south': [((1360, 92, 1515, 185), [(1440, 116, 38, 20), (1492, 128, 26, 25)], {})],
    'hagana-south': [((858, 45, 925, 170), [(882, 72, 25, 32), (900, 92, 20, 26)], dict(dense=.8)),
                     ((1006, 92, 1040, 165), [(1021, 120, 19, 26), (1023, 152, 16, 24)], {}),
                     ((1078, 45, 1130, 185), [(1110, 74, 22, 36), (1099, 122, 23, 36), (1135, 122, 18, 32)], {}),
                     ((1150, 90, 1200, 185), [(1177, 116, 27, 30), (1171, 155, 19, 26)], {}),
                     ((1522, 20, 1578, 120), [(1549, 56, 25, 38), (1550, 94, 20, 26)], {})]}

def leafy(a):                                                         # pixels that are leaves: opaque, not bright, not blue
    r, g, b, al = (a[..., i].astype(float) for i in range(4))
    return (al > 235) & (r + g + b < 420) & (g >= b - 6) & (r >= b - 6) & (g > r*.72)

for name, trees in TREES.items():
    src = np.array(Image.open(f'{ROOT}/tools/streets/originals/fronts-{name}.webp').convert('RGBA')); H, W = src.shape[:2]
    rng = np.random.default_rng(7); base = src.astype(float); leaves = leafy(src); back = np.zeros((H, W, 4)); front = np.zeros((H, W, 4))
    def noise(n, s): return np.array(Image.fromarray((rng.random((n, n))*255).astype('uint8')).filter(ImageFilter.GaussianBlur(s)), float)
    for (x0, y0, x1, y1), crown, o in trees:
        target = front if o.get('front') else back; R = 8; n = 2*R + 1
        for need in (.8, .65, .5, .35):                                    # airy trees have fewer solid patches
            good = np.array([(x, y) for y in range(max(y0, R), min(y1, H - R)) for x in range(max(x0, R), min(x1, W - R)) if leaves[y - R:y + R + 1, x - R:x + R + 1].mean() > need])
            if len(good) > 40: break
        assert len(good) > 5, (name, x0, len(good))
        spots = []
        for cx, cy, rx, ry in crown:
            for _ in range(int(rx*ry*.16*o.get('dense', 1))):
                t = rng.random()*2*np.pi; q = np.sqrt(rng.random())
                spots.append((cx + (rx - R*.6)*q*np.cos(t), cy + (ry - R*.6)*q*np.sin(t), (cy - ry, cy + ry)))
        rng.shuffle(spots)
        yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
        for px, py, _ in spots:
            px, py = int(round(px)), int(round(py))
            if not (R <= px < W - R and R <= py < H - R): continue
            near = good[np.argsort(np.abs(good[:, 1] - py) + rng.random(len(good))*30)[:40]]      # leaves from about the same height: the same light
            sx, sy = near[rng.integers(len(near))]; p = base[sy - R:sy + R + 1, sx - R:sx + R + 1].copy(); ok = leaves[sy - R:sy + R + 1, sx - R:sx + R + 1]
            f = noise(n, 1.3); f = (f - f.mean())/(f.std() + 1e-6)
            m = np.clip((1 - np.hypot(xx, yy)/R)*3.2 + f*.55 - .55, 0, 1)*ok
            if rng.random() < .5: p, m = p[:, ::-1], m[:, ::-1]
            rgb = p[..., :3]*rng.uniform(.9, 1.06); t = target[py - R:py + R + 1, px - R:px + R + 1]; m = m[..., None]
            al = m + t[..., 3:]*(1 - m); t[..., :3] = np.where(al > 0, (rgb*m + t[..., :3]*t[..., 3:]*(1 - m))/np.maximum(al, 1e-6), 0); t[..., 3:] = al
    # the photograph over the new leaves; its pale sky fringe gives way to them
    A = base[..., 3]/255; lum = base[..., :3].mean(2); sky = np.array(Image.fromarray(((A < .5)*255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0
    fade = np.where(sky, np.clip((lum - 72)/45, 0, 1), 0)
    for (x0, y0, x1, y1), crown, o in trees:
        if o.get('haze'): fade[y0:y1, x0:x1] = np.maximum(fade[y0:y1, x0:x1], np.clip((lum[y0:y1, x0:x1] - 120)/60, 0, 1))
    A2 = A*(1 - fade*np.minimum(back[..., 3], 1)); B = back[..., 3]; out = A2 + B*(1 - A2)
    rgb = (base[..., :3]*A2[..., None] + back[..., :3]*(B*(1 - A2))[..., None])/np.maximum(out, 1e-6)[..., None]
    crownpx = np.array(Image.fromarray((leaves*255).astype('uint8')).filter(ImageFilter.BoxBlur(3)))/255.            # the photographed crown, without stray leaf-coloured pixels
    f = front[..., 3]*np.clip((.62 - crownpx)/.2, 0, 1); out2 = f + out*(1 - f)
    rgb = (front[..., :3]*f[..., None] + rgb*(out*(1 - f))[..., None])/np.maximum(out2, 1e-6)[..., None]
    res = np.dstack([rgb, out2*255]).round().clip(0, 255).astype('uint8'); keep = (B <= 0) & (f <= 0); res[keep] = src[keep]
    Image.fromarray(res).save(f'{ROOT}/cover/fronts/{name}.webp', quality=92, alpha_quality=100, method=6); print(name, 'done')
