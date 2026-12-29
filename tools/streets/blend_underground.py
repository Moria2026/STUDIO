# Joins the underground photographs into the ground: neighbouring finds become one picture with ragged, soft edges and a ring of
# stones around them, so they read as masonry standing in the earth and not as a collage of rectangles. The stones are pieces of the
# ashlar in the project's own photo of the Pool of the Arches. The stones are an illustration, not a documented structure.
# Used by embed_fronts.py, which passes the place of every photo. Needs numpy, pillow.
import glob, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = ROOT + '/cover/underground/'
SOURCE = ROOT + '/tools/streets/originals/underground-pool-of-arches-PXL_20261127_085150527.jpg'
ASHLAR = [(580, 1260, 960, 2150), (1140, 370, 1900, 640), (2900, 1500, 3400, 2500)]   # plain stone in that photo: left pier, wall above the arch, right pier
M = 40                                                                # sheet units per metre
Q = .75                                                               # pixels per sheet unit
NEAR = 8*M                                                            # finds closer than this along the street are one group

def smooth_noise(w, h, cell, rng):
    small = rng.random((int(h/cell) + 2, int(w/cell) + 2)).astype('float32')
    return np.asarray(Image.fromarray(small, 'F').resize((w, h), Image.BICUBIC)) - .5

def rect_distance(X, Y, r):                                           # signed distance to a rectangle (x0, y0, x1, y1), negative inside
    dx = np.maximum(r[0] - X, X - r[2]); dy = np.maximum(r[1] - Y, Y - r[3])
    return np.where((dx < 0) & (dy < 0), np.maximum(dx, dy), np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)))

def rounded(X, Y, r, radius):                                        # a rectangle with round corners
    radius = min(radius, (r[2] - r[0])/2, (r[3] - r[1])/2)
    return rect_distance(X, Y, (r[0] + radius, r[1] + radius, r[2] - radius, r[3] - radius)) - radius

def cover_crop(path, w, h):                                           # like preserveAspectRatio="xMidYMid slice"
    im = Image.open(path).convert('RGB'); k = max(w/im.width, h/im.height)
    im = im.resize((max(w, round(im.width*k)), max(h, round(im.height*k))), Image.LANCZOS)
    x, y = (im.width - w)//2, (im.height - h)//2
    return im.crop((x, y, x + w, y + h))

def group(photos):
    out = []
    for p in sorted(photos, key=lambda p: p[1]):
        if out and p[1] - max(q[1] + q[3] for q in out[-1]) < NEAR: out[-1].append(p)
        else: out.append([p])
    return out

def compose(members, ground, stones, rng):
    side, below = 2.2*M, 1.6*M
    x0 = min(p[1] for p in members) - side; x1 = max(p[1] + p[3] for p in members) + side
    y0 = ground + 2; y1 = max(p[2] + p[4] for p in members) + below
    W, H = round((x1 - x0)*Q), round((y1 - y0)*Q)
    px = lambda x: (x - x0)*Q
    rects = [(px(x), (y - y0)*Q, px(x + w), (y + h - y0)*Q) for _, x, y, w, h in members]
    bridges = []                                                      # the stones run from each find to the next
    for a, b in zip(rects, rects[1:]):
        if b[0] > a[2] - M*Q:                                         # side by side, or nearly
            top, bottom = max(a[1], b[1]), min(a[3], b[3]); mid = (top + bottom)/2; half = 3*M*Q
            bridges.append((a[2] - 3*M*Q, mid - half, b[0] + 3*M*Q, mid + half))
    m = M*Q                                                           # pixels per metre
    Y, X = np.mgrid[0:H, 0:W].astype('float32')
    ragged = smooth_noise(W, H, 2.2*m, rng)*1.5*m + smooth_noise(W, H, .8*m, rng)*.8*m + smooth_noise(W, H, .25*m, rng)*.35*m
    shapes = [rounded(X, Y, r, 2.4*m) for r in rects]                 # where each photograph ends: no straight side, no corner
    edge = np.min(shapes, axis=0) + ragged
    around = np.min([edge] + [rounded(X, Y, r, 2*m) + ragged*.6 for r in bridges], axis=0)
    canvas = Image.new('RGBA', (W, H))
    bed = np.clip(1 - around/(1.7*m), 0, 1)*165                       # darker earth around the finds, fading into the layers
    canvas.alpha_composite(Image.fromarray(np.dstack([np.full((H, W), v, 'uint8') for v in (116, 92, 72)] + [bed.astype('uint8')])))
    for (name, *_), r, shape in zip(members, rects, shapes):          # the photographs, their edges broken and faded into the earth
        w, h = round(r[2] - r[0]), round(r[3] - r[1])
        layer = Image.new('RGB', (W, H)); layer.paste(cover_crop(DIR + name + '.webp', w, h), (round(r[0]), round(r[1])))
        alpha = np.clip(-(shape + ragged*.55)/(1.1*m), 0, 1)*np.clip(-rect_distance(X, Y, r)/(.2*m), 0, 1)*255
        layer.putalpha(Image.fromarray(alpha.astype('uint8')))
        canvas.alpha_composite(layer)
    step = .55*m                                                      # rubble: stones of many sizes, turned every way, thinning outwards
    places = [(x + rng.uniform(-.6, .6)*step, y + rng.uniform(-.6, .6)*step) for y in np.arange(0, H, step) for x in np.arange(0, W, step)]
    for i in rng.permutation(len(places)):
        x, y = places[i]
        if not (0 <= x < W and 0 <= y < H): continue
        d = float(around[int(y), int(x)])
        between = d < 0 and float(edge[int(y), int(x)]) > -.4*M*Q       # the ground between two finds: all rubble
        if (d < -.7*m and not between) or d > 1.5*m: continue
        keep = .85 if between or -.35*m < d < .35*m else .4*(1 - abs(d)/(1.5*m))
        if rng.random() > keep: continue
        size = m*min(1.5, rng.lognormal(-.45, .4))*(1 - .5*max(0, d)/(1.5*m))
        w, h = max(5, int(size)), max(4, int(size*rng.uniform(.55, .85)))
        ss = 3; n = int(rng.integers(6, 10)); angles = (np.arange(n) + rng.uniform(-.35, .35, n))/n*2*np.pi
        pts = [(ss*w/2*(1 + np.cos(a)*rng.uniform(.65, 1)), ss*h/2*(1 + np.sin(a)*rng.uniform(.65, 1))) for a in angles]
        mask = Image.new('L', (w*ss, h*ss)); ImageDraw.Draw(mask).polygon(pts, fill=255); mask = mask.resize((w, h), Image.LANCZOS)
        src = stones[rng.integers(len(stones))]
        cx, cy = rng.integers(src.width - w*4), rng.integers(src.height - h*4)
        face = np.asarray(src.crop((cx, cy, cx + w*4, cy + h*4)).resize((w, h), Image.LANCZOS)).astype('float32')
        grey = face.mean(axis=2, keepdims=True)
        face = (grey*.6 + face*.4)*(rng.uniform(.85, 1.15)*120/max(40, grey.mean()))
        face = face*.65 + np.array([178, 148, 116])*.35               # toward the colour of the earth
        stone = Image.fromarray(np.clip(face*np.linspace(1.15, .78, h)[:, None, None], 0, 255).astype('uint8')).convert('RGBA'); stone.putalpha(mask)
        turn = rng.uniform(-35, 35); stone = stone.rotate(turn, Image.BICUBIC, expand=True)
        shadow = Image.new('RGBA', (stone.width + 6, stone.height + 6)); shadow.paste((45, 30, 20, 130), (3, 3), stone.getchannel('A'))
        at = (int(x - stone.width/2), int(y - stone.height/2))
        for piece, (dx, dy) in ((shadow.filter(ImageFilter.GaussianBlur(1.3)), (-2, -1)), (stone, (0, 0))):
            sheet = Image.new('RGBA', (W, H)); sheet.paste(piece, (at[0] + dx, at[1] + dy)); canvas.alpha_composite(sheet)
    return canvas, (x0, y0, W/Q, H/Q)

def blend(photos, ground):
    """photos: (name, x, y, w, h) in sheet units -> [(file name, x, y, w, h)], one picture for each group of neighbours"""
    for f in glob.glob(DIR + 'group-*.webp'): os.remove(f)
    src = Image.open(SOURCE).convert('RGB'); stones = [src.crop(box) for box in ASHLAR]
    out = []
    for i, members in enumerate(group(photos), 1):
        canvas, box = compose(members, ground, stones, np.random.default_rng(100 + i))   # seeded: the same run gives the same stones
        canvas.save(f'{DIR}group-{i}.webp', quality=82, method=6)
        out.append((f'group-{i}',) + box)
    return out
