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
_pk = cv2.imread(HERE + '/street_src/park.jpg')[..., ::-1]
CANOPY = _pk[int(520*1.84):int(780*1.84), int(700*1.84):int(1100*1.84)].copy()      # the inside of the big tree of the park photo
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
def arcade(name, x_units, w_m, h_m, arches=True, tint=(0, 0, 0), flip=False):
    """A long stone wall with a row of pointed arched openings (the courtyard's arcades), dark inside, with a plain cornice."""
    w, h = round(w_m*PPM), round(h_m*PPM); rgb = grain(tile(STONE[::-1] if flip else STONE, w, h)) + np.array(tint, np.float32)
    rgb *= np.linspace(1.04, 0.92, h)[:, None, None]                                 # a little shading down the wall
    holes = []; step = 4.0*PPM; ow = 2.4*PPM; ys = h - 2.7*PPM
    for i in range(int((w - ow)//step) if arches else 0):
        x0 = 0.8*PPM + i*step + (w - (int((w - ow)//step)*step + ow))/2 - 0.8*PPM; holes.append(arch_pts(x0, x0 + ow, ys, h))
    inner = poly_mask(w, h, holes)[..., None]/255.0
    rgb = rgb*(1 - inner) + np.array([52, 46, 42], np.float32)*inner*np.linspace(1.15, 0.8, w)[None, :, None].mean()
    rgb[:6] *= 0.8                                                                       # cornice line
    out.append(save(name, rgb, np.full((h, w), 255, np.uint8), x_units))
def block(name, x_units, w_m, floors, shops=False, tint=(0, 0, 0), seed=0):
    """A plain plaster block with a window grid (and a shuttered ground floor when shops)."""
    fh = 3.3; h_m = floors*fh + 0.8; w, h = round(w_m*PPM), round(h_m*PPM); rgb = grain(tile(PLASTER, w, h), 2.5) + np.array(tint, np.float32)
    d = ImageDraw.Draw(m := Image.new('L', (w, h), 0))
    cols = max(2, int(w_m//(2.6 + 0.4*(seed % 3)))); cw = w/cols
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
def tree(name, x_units, h_m, seed=0, tint=(0, 0, 0), crown=0.62, wide=0.85):
    """A broadleaf tree: a trunk and a rounded crown, filled with foliage taken from the museum photo. seed, tint and the
    proportions differ for every tree, so no two look alike."""
    rng = np.random.default_rng(seed)
    crown_w = h_m*wide; crown_h = h_m*crown
    w, h = round(crown_w*PPM), round(h_m*PPM)
    t = tile(CANOPY[::2, ::2], w, h)                                           # real leaves; each tree takes it tinted a little differently
    rgb = np.clip(t*rng.uniform(0.9, 1.15) + np.array(tint, np.float32), 0, 255)
    ys, xs = np.mgrid[0:h, 0:w]
    cx, cy = w/2 + rng.uniform(-0.05, 0.05)*w, crown_h*PPM/2; rx, ry = w/2 - 1, crown_h*PPM/2 - 1
    ang = np.arctan2((ys - cy)/ry, (xs - cx)/rx)
    ph = rng.uniform(0, 6, 3)
    leafy = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 2.2)*0.9     # a ragged, leafy outline
    wob = 1 + 0.08*np.sin(5*ang + ph[0]) + 0.05*np.sin(9*ang + ph[1]) + 0.03*np.sin(13*ang + ph[2]) + 0.07*leafy
    inside = ((xs - cx)/rx)**2 + ((ys - cy)/ry)**2 <= wob**2
    a = (inside*255).astype(np.uint8)
    tr = (np.abs(xs - w/2) < (0.16 + 0.1*rng.random())*PPM) & (ys >= crown_h*PPM*0.65)
    rgb[tr & ~inside] = (78, 60, 45); a[tr] = 255
    shade = 1 - 0.18*np.clip((ys - cy)/ry, 0, 1)[..., None]
    out.append(save(name, rgb*shade, np.array(Image.fromarray(a).filter(ImageFilter.GaussianBlur(0.7))), x_units))
# --- the layout of the stretches with no facade photo (strip units: 40 per metre, ground at y=520) ---
# Photographic cut-outs (street_cutouts.py) and generated pieces, every one different and used once.
cuts = {c['name']: c for c in json.load(open(HERE + '/build/cutouts.json'))}
def cut(name, x):
    c = cuts[name]; w, h = c['width_m']*40, c['height_m']*40
    out.append({'file': c['file'], 'x': x, 'y': G - h, 'width': w, 'height': h})
# the White Mosque courtyard: arcades on both sides of the tower (the tower stands at x 1802..2278)
arcade('fill-courtyard-w', 100, 41, 6.0); arcade('fill-courtyard-e', 2340, 41, 6.0, tint=(6, 2, -4), flip=True)
tree('fill-tree-1', 600, 7.0, 1, (6, -4, 0), 0.6, 0.95); tree('fill-tree-2', 1380, 10.5, 2, (-4, 4, 0), 0.64, 0.8)
cut('street-conifer', 2400); cut('street-date-palm', 3480); tree('fill-tree-3', 3780, 9.0, 3, (10, 6, -6), 0.58, 1.0)
# the pool of arches: the park behind its fence, with the mural of the pool on a wall in front
cut('street-park', 4400); cut('street-mural', 5620)
# the short stretches between the photos
cut('street-lamp', 7560)
tree('fill-tree-4', 8480, 8.5, 4, (0, 8, 0), 0.6, 0.9)
arcade('fill-wall-1', 9050, 8.0, 2.2, arches=False, tint=(-6, -6, -6)); tree('fill-tree-5', 9260, 6.0, 5, (12, 2, -8), 0.66, 1.0)
block('fill-house-1', 10160, 9.0, 2, tint=(-8, -6, 0), seed=1); tree('fill-tree-6', 10560, 9.5, 6, (-2, 2, 4), 0.6, 0.78)
arcade('fill-wall-2', 11110, 8.0, 2.8, arches=False, tint=(8, 4, -2), flip=True); tree('fill-tree-7', 11480, 7.0, 7, (4, 6, -4), 0.62, 0.9)
tree('fill-tree-8', 12420, 10.0, 8, (-6, 0, 2), 0.6, 0.82)
arcade('fill-wall-3', 13040, 7.0, 3.2, arches=False, tint=(-2, -4, -8))
tree('fill-tree-9', 13820, 6.5, 9, (14, 8, -8), 0.64, 1.05)
arcade('fill-wall-4', 15380, 8.0, 3.4, arches=False, tint=(10, 6, 0), flip=True)
tree('fill-tree-10', 16400, 11.0, 10, (-8, -2, 0), 0.58, 0.75)
block('fill-kiosk', 17020, 7.0, 1, tint=(-4, 2, 8), seed=2)
block('fill-house-2', 18320, 10.0, 2, tint=(6, 0, -8), seed=0); tree('fill-tree-11', 18800, 8.0, 11, (2, 8, 0), 0.62, 0.95)
arcade('fill-wall-5', 19800, 9.0, 2.6, arches=False, tint=(-8, -2, -4)); tree('fill-tree-12', 20250, 9.0, 12, (6, 2, -2), 0.6, 0.85)
tree('fill-tree-13', 21090, 9.5, 13, (-4, 6, 0), 0.62, 0.8)
# after the planned district (the pink drawing, behind the station photo) and before the Karaite centre
block('fill-house-3', 26800, 12.0, 3, tint=(4, 6, 8), seed=1); tree('fill-tree-14', 27330, 8.0, 14, (8, 4, -6), 0.6, 0.9)
arcade('fill-wall-6', 27520, 10.0, 3.0, arches=False, tint=(4, -2, 0), flip=True); block('fill-shops', 27860, 14.0, 2, shops=True, tint=(-6, -4, -2), seed=2)
tree('fill-tree-15', 28300, 7.5, 15, (10, 6, -8), 0.6, 1.0)
json.dump(out, open(HERE + '/build/fillers.json', 'w'), indent=0)
print(len(out), 'fillers', sum(os.path.getsize(f"{ROOT}/{o['file']}") for o in out)//1024, 'KB')
