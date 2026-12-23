# Fills the stretches of the street that have no photo (the White Mosque courtyard, the pool of arches, the station junction)
# with plain frontal buildings, walls and cypresses in the same language as the photos: the surfaces are cut from Moria's own
# photos (the stone of the museum wall, its cream plaster, the cypresses over its roof) and given the same soft grain.
# Usage: python3 fillers.py <photo-section dir>    -> cover/facades/fill-*.webp and build/fillers.json (read by photo_section.py)
import json, os, sys, random
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
src = sys.argv[1]; PPM = 40; G = 520; random.seed(11)
mus = np.array(Image.open(src + '/photos/ramla-museum.png').convert('RGBA'))          # 80 px per metre
def crop(a, x0, y0, x1, y1): return a[y0:y1, x0:x1, :3]
STONE = crop(mus, 640, 700, 960, 940)           # ashlar of the museum's ground floor
PLASTER = crop(mus, 60, 445, 960, 525)          # the cream wall above, between the windows
LEAF = np.array(Image.open(src + '/photos/ramla-museum.png').convert('RGBA'))[2:96, 500:710, :3]   # cypress foliage over the roof
def tile(tex, w, h):
    """Mirror-tiled texture of w x h pixels (no visible seams)."""
    t = cv2.resize(tex, (tex.shape[1]//2, tex.shape[0]//2), interpolation=cv2.INTER_AREA)       # 40 px per metre
    row = np.hstack([t, t[:, ::-1]]*(w//t.shape[1]//2 + 2)); full = np.vstack([row, row[::-1]]*(h//t.shape[0]//2 + 2))
    return full[:h, :w].astype(np.float32)
def grain(a, s=3.0):
    return np.clip(a + np.random.default_rng(5).normal(0, s, a.shape[:2])[..., None], 0, 255)
def save(name, rgb, alpha, x_units, bottom_m=0):
    h, w = alpha.shape
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), alpha]))
    fn = f'{ROOT}/cover/facades/{name}.webp'; im.save(fn, 'WEBP', quality=70, method=6, alpha_quality=80)
    return {'file': f'cover/facades/{name}.webp', 'x': x_units, 'y': G - h*40/PPM, 'width': w*40/PPM, 'height': h*40/PPM}
def poly_mask(w, h, polys):
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for p in polys: d.polygon(p, fill=255)
    return np.array(m.filter(ImageFilter.GaussianBlur(0.6)))
def arch_pts(x0, x1, ys, y0, n=24, k=0.62):
    """Pointed arch as a polygon from x0 to x1: springing at ys, base y0 (pixels, y down)."""
    s = x1 - x0; R = k*s; cl, cr = x0 + R, x1 - R; mid = x0 + s/2
    import math
    aL = math.acos((mid - cl)/R); aR = math.acos((mid - cr)/R); pts = [(x0, y0), (x0, ys)]
    pts += [(cl + R*math.cos(math.pi - (math.pi - aL)*i/n), ys - R*math.sin(math.pi - (math.pi - aL)*i/n)) for i in range(1, n + 1)]
    pts += [(cr + R*math.cos(aR - aR*i/n), ys - R*math.sin(aR - aR*i/n)) for i in range(1, n)] + [(x1, ys), (x1, y0)]
    return pts
out = []
def arcade(name, x_units, w_m, h_m, arches=True):
    """A long stone wall with a row of pointed arched openings (the courtyard's arcades), dark inside, with a plain cornice."""
    w, h = round(w_m*PPM), round(h_m*PPM); rgb = grain(tile(STONE, w, h))
    rgb *= np.linspace(1.04, 0.92, h)[:, None, None]                                 # a little shading down the wall
    holes = []; step = 4.0*PPM; ow = 2.4*PPM; ys = h - 2.7*PPM
    for i in range(int((w - ow)//step) if arches else 0):
        x0 = 0.8*PPM + i*step + (w - (int((w - ow)//step)*step + ow))/2 - 0.8*PPM; holes.append(arch_pts(x0, x0 + ow, ys, h))
    inner = poly_mask(w, h, holes)[..., None]/255.0
    rgb = rgb*(1 - inner) + np.array([52, 46, 42], np.float32)*inner*np.linspace(1.15, 0.8, w)[None, :, None].mean()
    rgb[:6] *= 0.8                                                                       # cornice line
    out.append(save(name, rgb, np.full((h, w), 255, np.uint8), x_units))
def block(name, x_units, w_m, floors, shops=False):
    """A plain plaster block with a window grid (and a shuttered ground floor when shops)."""
    fh = 3.3; h_m = floors*fh + 0.8; w, h = round(w_m*PPM), round(h_m*PPM); rgb = grain(tile(PLASTER, w, h), 2.5)
    d = ImageDraw.Draw(m := Image.new('L', (w, h), 0))
    cols = max(2, int(w_m//3.2)); cw = w/cols
    for f in range(floors):
        yb = h - (0.4 + f*fh)*PPM
        for c in range(cols):
            if shops and f == 0: continue
            x = c*cw + cw*0.28; d.rectangle([x, yb - 2.3*PPM, x + cw*0.44, yb - 0.5*PPM], fill=255)
    win = np.array(m.filter(ImageFilter.GaussianBlur(0.5)))[..., None]/255.0
    rgb = rgb*(1 - win*0.88) + np.array([70, 80, 88], np.float32)*win*0.88
    if shops:
        sh = np.zeros((h, w), np.float32); sh[h - round(3.0*PPM):h - round(0.3*PPM), round(0.4*PPM):w - round(0.4*PPM)] = 1
        sh = sh[..., None]; rgb = rgb*(1 - sh*0.85) + np.array([110, 112, 108], np.float32)*sh*0.85
        for k in range(1, 9): rgb[h - round(3.0*PPM) + k*round(0.3*PPM)::round(0.3*PPM)*9][:, :] *= 0.93
    rgb[:5] *= 0.82; rgb[-3:] *= 0.9
    out.append(save(name, rgb, np.full((h, w), 255, np.uint8), x_units))
def cypress(name, x_units, h_m, w_m=None):
    """A broadleaf tree in natural proportions: a trunk and a wide rounded crown (crown about 1.3 times wider than it is tall),
    filled with the foliage cut from the museum photo and lightened a little so it reads as leaves, not a silhouette."""
    crown_w = h_m*0.85; crown_h = h_m*0.62; trunk_h = h_m - crown_h
    w, h = round(crown_w*PPM), round(h_m*PPM); lum = tile(LEAF, w, h).mean(axis=2, keepdims=True)/255.0
    rgb = grain(np.array([40, 66, 38], np.float32)*(0.55 + 1.6*lum) + np.array([6, 10, 4], np.float32), 4)
    ys, xs = np.mgrid[0:h, 0:w]
    cx, cy = w/2, crown_h*PPM/2; rx, ry = w/2 - 1, crown_h*PPM/2 - 1
    ang = np.arctan2((ys - cy)/ry, (xs - cx)/rx)
    wob = 1 + 0.07*np.sin(5*ang + 1) + 0.04*np.sin(9*ang + 2)                   # a lobed edge, so the crown is not a plain ellipse
    inside = ((xs - cx)/rx)**2 + ((ys - cy)/ry)**2 <= wob**2
    a = (inside*255).astype(np.uint8)
    tr = (np.abs(xs - w/2) < 0.2*PPM) & (ys >= crown_h*PPM*0.7)
    rgb[tr & ~inside] = (78, 60, 45); a[tr] = 255
    shade = 1 - 0.18*np.clip((ys - cy)/ry, 0, 1)[..., None]                       # the lower crown is a little darker
    out.append(save(name, rgb*shade, np.array(Image.fromarray(a).filter(ImageFilter.GaussianBlur(0.7))), x_units))
# the White Mosque courtyard: arcades on both sides of the tower (the tower stands at x 1802..2278)
arcade('fill-courtyard-w', 100, 41, 6.0); arcade('fill-courtyard-e', 2340, 41, 6.0)
for i, x in enumerate((1420, 2360, 3380)): cypress(f'fill-tree-court{i}', x, 8.5)
# the pool of arches: a low garden wall and trees behind it
arcade('fill-pool-wall', 4420, 42, 2.6, arches=False)
for i, x in enumerate((4560, 5180, 5800)): cypress(f'fill-tree-pool{i}', x, 7.5 + (i % 2))
# the station junction is the planned district: photo_section.py adds its pink drawing (future.py)
json.dump(out, open(HERE + '/build/fillers.json', 'w'), indent=0)
print(len(out), 'fillers', sum(os.path.getsize(f"{ROOT}/{o['file']}") for o in out)//1024, 'KB')
