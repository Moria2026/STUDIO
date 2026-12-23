# More facades from Moria's photos (27.11.2026), straightened, for closing the gaps between the places of the cut,
# and the walls and trees that fill what is left. Heights are estimates (doors, floors). Corners are in a 1106-px-wide preview.
# Usage: python pieces.py <folder of the PXL photos>   ->  cover/streets/p-*.webp, build/pieces.json
import json, os, sys
import numpy as np, cv2
from PIL import Image
from rectify import load, homography, sky_mask, alpha_from
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); SRC = sys.argv[1]; P = 80
pic = lambda n: load(os.path.join(SRC, f'PXL_20261127_{n}.jpg')); out = {}; rng = np.random.default_rng(7)

def save(name, bgr, a, kind, label, source, ppm=P):
    ys, xs = np.where(a > 8); y0, x0, x1 = ys.min(), xs.min(), xs.max() + 1
    im = np.dstack([bgr[y0:, x0:x1, ::-1], a[y0:, x0:x1]]); f = f'cover/streets/p-{name}.webp'
    for q in range(82, 40, -6):
        Image.fromarray(im).save(f'{ROOT}/{f}', 'WEBP', quality=q, method=6, alpha_quality=80)
        if os.path.getsize(f'{ROOT}/{f}') < 170*1024: break
    out[name] = dict(file=f, w=round(im.shape[1]/ppm, 2), h=round(im.shape[0]/ppm, 2), kind=kind, label=label, source=source)
    print(name, out[name]['w'], 'x', out[name]['h'], 'm', os.path.getsize(f'{ROOT}/{f}')//1024, 'KB')
def facade(name, photo, quad, height, poly, label, bright=1.0, fix=None, key=True):
    im = load(os.path.join(SRC, f'PXL_20261127_{photo}.jpg')); s = 2 if im.shape[1] > im.shape[0] else 2212/833     # preview scale used by rectify
    H, _, w = homography(im, [(x*s, y*s) for x, y in quad], height, P)
    k = max(im.shape[:2])/2212*s; pts = cv2.perspectiveTransform(np.float32([[(x*k, y*k) for x, y in poly]]), H)[0]
    x0, y0 = np.floor(pts.min(0)); x1 = np.ceil(pts[:, 0].max()); T = np.float64([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]])
    size = (int(x1 - x0), int(height*P - y0))
    o = cv2.warpPerspective(im, T @ H, size, flags=cv2.INTER_AREA)
    m = np.zeros((size[1], size[0]), np.uint8); cv2.fillPoly(m, [np.round(pts - (x0, y0)).astype(np.int32)], 255); m = cv2.GaussianBlur(m, (0, 0), .8)
    m = np.minimum(m, cv2.warpPerspective(np.full(im.shape[:2], 255, np.uint8), T @ H, size))
    to = lambda x, y: tuple(int(v) for v in np.round(cv2.perspectiveTransform(np.float32([[(x*k, y*k)]]), T @ H)[0, 0]))
    if fix: fix(o, to)
    a = np.minimum(m, alpha_from(sky_mask(o))) if key else m
    save(name, np.clip(o.astype(np.float32)*bright, 0, 255).astype(np.uint8), a, 'photo', label, photo)
    return o
def fence(o, to):                                                     # the parked car hides the fence: its other half is laid there
    (a, t), (b, _), (e, _) = to(718, 503), to(1012, 503), to(440, 503); n = min(b - a, e); o[t:, e - n:e] = o[t:, b - n:b].copy()
def private(o, to):                                                   # a neighbour on the balcony and a phone number
    for a, b in (((425, 70), (470, 140)), ((520, 405), (575, 445))):
        (x0, y0), (x1, y1) = to(*a), to(*b); r = o[y0:y1, x0:x1]; r[:] = cv2.GaussianBlur(r, (0, 0), 5)
def sign(o, to):
    (x0, y0), (x1, y1) = to(262, 340), to(312, 440); w = x1 - x0; o[y0:y1, x0:x1] = o[y0:y1, x1 + 6:x1 + 6 + w][:, ::-1]
    (x0, y0), (x1, y1) = to(262, 430), to(296, 640); w = x1 - x0; o[y0:y1, x0:x1] = o[y0:y1, x1 + 6:x1 + 6 + w][:, ::-1]

w48 = facade('solomon-5', '074408959', [(0, 263), (930, 144), (930, 630), (0, 655)], 5.2,
             [(2, 262), (415, 211), (415, 208), (715, 184), (720, 288), (925, 272), (925, 660), (2, 690)], 'קיר אבן, שלמה המלך 5', 1.25)
facade('low-houses', '075627427', [(440, 466), (950, 459), (950, 675), (440, 698)], 2.6,
       [(2, 352), (185, 326), (370, 321), (372, 346), (468, 343), (472, 372), (640, 396), (720, 366), (780, 366), (782, 396), (870, 392), (920, 377), (1100, 372), (1100, 700), (2, 740)], 'בתים נמוכים', 1.3)
facade('arched-windows', '075644773.MP', [(85, 335), (1005, 225), (1060, 695), (90, 735)], 4.7,
       [(87, 338), (430, 301), (470, 272), (660, 240), (745, 247), (800, 233), (1008, 221), (1060, 705), (90, 745)], 'בית אבן עם חלונות מקושתים', 1.38)
facade('stair-tower', '075730066', [(240, 180), (738, 118), (752, 668), (240, 668)], 8.2,
       [(204, 505), (298, 505), (298, 430), (258, 412), (255, 364), (322, 350), (322, 275), (241, 215), (241, 172), (530, 146), (540, 122), (738, 101), (752, 442), (1010, 442), (1028, 446), (1028, 672), (204, 672)],
       'בית דו-קומתי עם גדר', 1.45, fence)
facade('church-wall', '081634619', [(0, 235), (825, 125), (845, 598), (0, 575)], 5.0 + 0,
       [(2, 182), (868, 56), (876, 64), (850, 128), (853, 600), (2, 577)], 'קיר כנסייה עם חלונות מחודדים')
facade('small-house', '083909810.MP', [(275, 300), (830, 330), (835, 742), (278, 668)], 3.7,
       [(278, 668), (266, 297), (268, 262), (225, 215), (245, 125), (350, 112), (480, 165), (575, 205), (580, 128), (672, 128), (694, 245), (688, 300), (836, 324), (837, 742)], 'בית אבן קטן', 1.0, sign)
facade('hashomer-20', '084430570', [(343, 2), (580, 72), (570, 590), (288, 607)], 13.2, [(343, 7), (578, 79), (567, 592), (289, 609)], 'בניין מגורים, השומר 20', key=False, fix=private)
facade('stone-building', '091437376.MP', [(430, 105), (703, 103), (703, 712), (430, 705)], 8.6,
       [(285, 3), (430, 3), (430, 104), (676, 104), (676, 73), (702, 73), (703, 152), (830, 152), (893, 165), (903, 716), (268, 703)], 'בניין אבן', key=False)
facade('herzl-shops', '074612035', [(225, 40), (548, 40), (625, 600), (194, 612)], 11.6,
       [(240, 16), (436, 18), (566, 34), (544, 64), (578, 362), (620, 418), (620, 606), (204, 614), (226, 330)], 'בניין בהרצל', key=False)

# two views through openings: a yard gate for the lane, a street of shops for the mouth of St Joseph street. From other places in the old town
def view(name, photo, box, w_m, label, plate=None, solid=None, empty=None):
    im = pic(photo); k = im.shape[1]/1106; x0, y0, x1, y1 = [round(v*k) for v in box]; c = im[y0:y1, x0:x1].copy()
    if plate: a, b, d, e = [round(v*k) for v in plate]; r = c[b - y0:e - y0, a - x0:d - x0]; r[:] = cv2.GaussianBlur(r, (0, 0), 14)
    a = alpha_from(sky_mask(c)); s = w_m*P/c.shape[1]
    for pts, v in ((solid, 255), (empty, 0)):
        if pts: cv2.fillPoly(a, [np.int32([((x - box[0])*k, (y - box[1])*k) for x, y in pts])], v)
    s = w_m*P/c.shape[1]; c, a = [cv2.resize(v, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) for v in (c, a)]
    save(name, np.clip(c*1.06, 0, 255).astype(np.uint8), a, 'rebuilt', label, photo)
view('yard-gate', '075526759', (62, 300, 655, 645), 6.4, 'מעבר בין הבתים, שחזור', (485, 510, 530, 525), empty=[(50, 290), (200, 290), (200, 408), (50, 412)])
view('side-street', '075452415', (190, 170, 1000, 546), 15.8, 'רחוב סן ז׳וזף, שחזור', solid=[(795, 442), (870, 388), (868, 297), (1001, 230), (1001, 547), (700, 547)])

# rough old wall carried on from Solomon 5, and trees from the park photo, for the stretches with no photo at all
def quilt(tex, w, h, n=110, ov=36):
    o = np.zeros((h + n, w + n, 3), np.float32); tex = tex.astype(np.float32); st = n - ov
    for y in range(0, h, st):
        for x in range(0, w, st):
            best = (1e18, None)
            for _ in range(70):
                ty, tx = rng.integers(0, tex.shape[0] - n), rng.integers(0, tex.shape[1] - n); p = tex[ty:ty + n, tx:tx + n]; e = 0
                if x: e += ((o[y:y + n:2, x:x + ov:2] - p[::2, :ov:2])**2).mean()
                if y: e += ((o[y:y + ov:2, x:x + n:2] - p[:ov:2, ::2])**2).mean()
                if e < best[0]: best = (e, p)
            m = np.ones((n, n), np.float32)
            if x: m[:, :ov] = np.minimum(m[:, :ov], np.linspace(0, 1, ov)[None])
            if y: m[:ov] = np.minimum(m[:ov], np.linspace(0, 1, ov)[:, None])
            o[y:y + n, x:x + n] = o[y:y + n, x:x + n]*(1 - m[..., None]) + best[1]*m[..., None]
    return o[:h, :w].astype(np.uint8)
w48[215:285, 96:192] = w48[215:285, 196:292]                         # without the parking sign
tex = np.clip(w48[175:385, 8:280]*1.65 + 8, 0, 255).astype(np.uint8); print('wall texture', tex.shape)
for name, w, h in (('old-wall-1', 16, 2.5), ('old-wall-2', 13, 3.1), ('old-wall-3', 18, 2.2)):
    W, Hh = round(w*P), round(h*P); t = quilt(tex, W, Hh + 30)
    line = cv2.GaussianBlur(rng.random((1, W)).astype(np.float32), (0, 0), 30, borderType=cv2.BORDER_REFLECT); line = (line - line.mean())/line.std()*4 + 12
    d = np.arange(t.shape[0])[:, None] - line; a = (d > 0).astype(np.uint8)*255
    t = np.where(((d > 0) & (d < 9))[..., None], np.clip(t*.4 + 125, 0, 255), t).astype(np.uint8)
    t = np.clip(t*np.linspace(1.04, .82, t.shape[0])[:, None, None], 0, 255).astype(np.uint8)
    save(name, t, cv2.GaussianBlur(a, (0, 0), .8), 'rebuilt', 'קיר אבן, שחזור', '074408959')
park = np.array(Image.open(ROOT + '/cover/facades/street-park.webp').convert('RGBA')); q = 16.5/park.shape[0]
def tree(name, box, scale):
    x0, y0, x1, y1 = box; c = park[y0:y1, x0:x1].copy(); a = c[..., 3].copy(); n = c.shape[1]; hgt = c.shape[0]
    e = np.minimum(np.arange(n), np.arange(n)[::-1])[None]; wob = cv2.GaussianBlur(rng.random((hgt, n)).astype(np.float32), (0, 0), 5); wob = (wob - wob.mean())/wob.std()*7
    edge = 60*(np.clip(1 - np.arange(hgt)/hgt*1.6, 0, 1)[:, None])**1.5 + 14                    # the crown is rounded where the crop cuts it
    a[(e + wob) < edge] = 0; _, lab, st, _ = cv2.connectedComponentsWithStats((a > 100).astype(np.uint8)); a[lab != 1 + st[1:, 4].argmax()] = 0
    save(name, c[..., 2::-1], cv2.GaussianBlur(a, (0, 0), .7), 'photo', 'עצים', 'street-park', 1/(q*scale))
tree('tree-1', (75, 60, 640, 478), .62); tree('tree-2', (612, 105, 1085, 470), .62); tree('tree-3', (1240, 40, 1452, 330), .75)
json.dump(out, open(HERE + '/build/pieces.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
# contact sheet of everything, one scale, for checking
X = Y = 10; rows = np.full((2100, 2000, 3), 255, np.uint8); tall = 0
for n, p in out.items():
    im = Image.open(f"{ROOT}/{p['file']}").convert('RGBA').resize((round(p['w']*42), round(p['h']*42))); im = np.array(im).astype(np.float32)
    if X + im.shape[1] > 1990: X = 10; Y += tall + 14; tall = 0
    im = im[:, :1980]; r = rows[Y:Y + im.shape[0], X:X + im.shape[1]]; im = im[:r.shape[0]]; r[:] = r*(1 - im[..., 3:]/255) + im[..., 2::-1]*im[..., 3:]/255; X += im.shape[1] + 14; tall = max(tall, im.shape[0])
cv2.imencode('.jpg', rows[:Y + tall + 10])[1].tofile(HERE + '/build/pieces_preview.jpg')
