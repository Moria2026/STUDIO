# The real street fronts of the cut, from Moria's photos and videos (27.11.2026), straightened. Nothing here is invented:
# a place without a picture stays out. Heights are estimates (doors, floors). Corners are in a 1106-px-wide preview.
# Run sweep.py for "mosque" and "shops" first.
# Usage: python pieces.py <folder of the PXL photos>   ->  cover/streets/p-*.webp, build/pieces.json
import json, os, sys
import numpy as np, cv2
from PIL import Image
from rectify import load, homography, sky_mask, alpha_from
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); SRC = sys.argv[1]; P = 80
pic = lambda n: load(os.path.join(SRC, f'PXL_20261127_{n}.jpg')); out = {}

def save(name, bgr, a, kind, label, source, ppm=P):
    ys, xs = np.where(a > 128); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1      # cut above the parked cars: what is left stands on the ground
    im = np.dstack([bgr[y0:y1, x0:x1, ::-1], a[y0:y1, x0:x1]]); f = f'cover/streets/p-{name}.webp'
    for q in range(82, 40, -6):
        Image.fromarray(im).save(f'{ROOT}/{f}', 'WEBP', quality=q, method=6, alpha_quality=80)
        if os.path.getsize(f'{ROOT}/{f}') < 170*1024: break
    out[name] = dict(file=f, w=round(im.shape[1]/ppm, 2), h=round(im.shape[0]/ppm, 2), kind=kind, label=label, source=source)
    print(name, out[name]['w'], 'x', out[name]['h'], 'm', os.path.getsize(f'{ROOT}/{f}')//1024, 'KB')
def pale(o, m, sat):
    """Hazy sky inside the outline: smooth, bright and bluish, and either joined to the outline's edge or clearly blue."""
    b, g, r = [cv2.GaussianBlur(o, (0, 0), 1)[..., i].astype(np.int16) for i in range(3)]; gray = cv2.cvtColor(o, cv2.COLOR_BGR2GRAY).astype(np.float32)
    rough = cv2.GaussianBlur(np.abs(gray - cv2.GaussianBlur(gray, (0, 0), 3)), (0, 0), 2)
    s = ((b > r + sat) & (b > 135) & (b >= g + 5) & (rough < 5) & (m > 0)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(s, connectivity=4)
    rim = np.unique(lab[(m > 0) & (cv2.erode((m > 0).astype(np.uint8), np.ones((9, 9), np.uint8), borderValue=0) == 0) & (np.arange(o.shape[0])[:, None] < o.shape[0]*.9)])
    blue = [i for i in range(1, n) if st[i, 4] > 6000 and np.median((b - r)[lab == i]) > 55]; keep = np.union1d([i for i in rim if i and st[i, 4] > 120], blue)
    return cv2.dilate(np.isin(lab, keep).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
def facade(name, photo, quad, height, poly, label, bright=1.0, fix=None, key=True, solid=()):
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
    a = np.minimum(m, alpha_from(pale(o, m, key) if key > 1 else sky_mask(o))) if key else m
    for s in solid: cv2.fillPoly(a, [np.int32([to(x, y) for x, y in s])], 255)         # glass that mirrors the sky is not sky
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

facade('solomon-5', '074408959', [(0, 263), (930, 144), (930, 630), (0, 655)], 5.2,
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

# more real fronts, each from one photo. bottom of the polygon: above the parked cars, where they hide the foot of the wall
facade('corner-building', '083813191', [(210, 222), (595, 140), (590, 575), (205, 565)], 8.4,
       [(207, 219), (460, 163), (612, 132), (700, 136), (751, 152), (756, 262), (806, 312), (800, 375), (757, 400), (752, 543), (205, 543)], 'בניין פינתי עם חלונות מקושתים', 1.1, key=24)
facade('anglican', '083823518', [(356, 130), (696, 130), (696, 590), (356, 590)], 14.0,
       [(180, 487), (180, 463), (300, 437), (302, 252), (343, 229), (355, 226), (354, 127), (400, 122), (436, 119), (459, 150), (461, 228), (525, 256), (526, 288), (550, 268), (560, 236), (580, 236), (582, 268), (640, 298), (695, 326), (706, 330), (697, 372), (713, 392), (712, 415), (880, 421), (880, 377), (912, 329), (966, 362), (968, 487)],
       'הכנסייה האנגליקנית', 1.35, key=12)
facade('clalit', '091637714', [(360, 185), (733, 185), (733, 525), (360, 525)], 23.5,
       [(275, 405), (340, 403), (343, 372), (350, 250), (358, 250), (358, 186), (434, 186), (556, 145), (650, 199), (733, 201), (734, 470), (739, 524), (275, 524)], 'בניין מגורים מעל בניין מרפאה', 1.1, key=45)
facade('hashomer-new', '084430570', [(735, 95), (985, 155), (1030, 480), (735, 480)], 17.0,
       [(610, 162), (712, 55), (748, 8), (990, 146), (1008, 210), (1026, 340), (1046, 482), (1046, 512), (612, 512)], 'בניין מגורים חדש, רחוב השומר', key=45)
facade('ruin', '092840190', [(235, 540), (900, 540), (900, 745), (235, 745)], 2.0,
       [(232, 535), (290, 530), (395, 510), (405, 440), (450, 420), (470, 345), (540, 350), (585, 285), (665, 330), (660, 390), (760, 395), (792, 410), (795, 490), (880, 512), (921, 512), (948, 772), (900, 768), (700, 756), (232, 746)], 'וילה הרוסה', 1.05)
facade('government', '074542813', [(645, 215), (1008, 240), (1016, 492), (645, 484)], 22.0,
       [(488, 292), (528, 105), (548, 38), (646, 56), (646, 120), (748, 135), (770, 178), (770, 205), (1007, 236), (1019, 470), (1019, 490), (488, 480)], 'קריית הממשלה', key=45,
       solid=([(550, 70), (643, 78), (643, 480), (540, 480)], [(645, 215), (770, 215), (1005, 246), (1016, 488), (645, 484)]))
facade('herzl-works', '065258891', [(100, 160), (1000, 160), (1000, 560), (100, 560)], 19.0,
       [(75, 2), (1104, 2), (1104, 571), (75, 571)], 'שדרות הרצל, שיכונים מאחורי גדר העבודות', 1.1)

# continuous fronts from the videos (sweep.py). quad and polygon in the 2200-px preview, width and height in metres
def sweep(name, video, quad, w, h, polygon, label, fix=None, bright=1.0, key=True, solid=None):
    im = cv2.imdecode(np.fromfile(f'{HERE}/build/sweep-{video}.png', np.uint8), cv2.IMREAD_UNCHANGED); k = im.shape[1]/2200; q = 100; ok, im = im[..., 3], im[..., :3].copy()
    if fix: fix(im, k)
    H = cv2.getPerspectiveTransform(np.float32(quad)*np.float32(k), np.float32([[0, 0], [w, 0], [w, h], [0, h]])*q); pts = cv2.perspectiveTransform(np.float32([polygon])*np.float32(k), H)[0]
    x0, y0 = np.floor(pts.min(0)); T = np.float64([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]]); size = (int(np.ceil(pts[:, 0].max()) - x0), int(h*q - y0))
    o = cv2.warpPerspective(im, T @ H, size, flags=cv2.INTER_CUBIC); m = np.zeros(size[::-1], np.uint8); cv2.fillPoly(m, [np.round(pts - (x0, y0)).astype(np.int32)], 255)
    m = np.minimum(cv2.GaussianBlur(m, (0, 0), .8), cv2.warpPerspective(ok, T @ H, size)); a = np.minimum(m, alpha_from(sky_mask(o))) if key else m
    if solid: cv2.fillPoly(a, [np.int32(cv2.perspectiveTransform(np.float32([solid])*np.float32(k), T @ H)[0])], 255)
    save(name, np.clip(o.astype(np.float32)*bright, 0, 255).astype(np.uint8), a, 'photo', label, 'video ' + video, q)
def seam(im, k):                                                      # one badly placed column between two frames
    x0, x1 = round(1908*k), round(1926*k); m = np.zeros(im.shape[:2], np.uint8); m[:, x0:x1] = 255; im[:] = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)
def faces(im, k):
    for x0, y0, x1, y1 in ((1030, 745, 1100, 835), (1585, 675, 1630, 735)):
        x0, y0, x1, y1 = [round(v*k) for v in (x0, y0, x1, y1)]; im[y0:y1, x0:x1] = cv2.GaussianBlur(im[y0:y1, x0:x1], (0, 0), 7)
sweep('mosque-side', 'mosque', [(0, 545), (445, 540), (445, 748), (0, 748)], 4.75, 2.25, [(0, 268), (215, 280), (258, 303), (262, 200), (322, 205), (322, 370), (350, 440), (545, 452), (546, 750), (0, 750)], 'צד המסגד הגדול')
sweep('mosque-gate', 'mosque', [(548, 375), (1138, 400), (1145, 735), (548, 805)], 7.1, 4.6, [(544, 369), (700, 374), (740, 345), (880, 345), (920, 380), (1115, 382), (1139, 400), (1147, 735), (548, 806)], 'השער ליד המסגד הגדול')
sweep('black-gate', 'mosque', [(1141, 472), (1508, 485), (1525, 652), (1148, 700)], 4.8, 2.5, [(1139, 425), (1212, 425), (1216, 393), (1242, 393), (1248, 435), (1493, 440), (1496, 408), (1521, 408), (1530, 652), (1147, 701)], 'שער ברזל', solid=[(1141, 476), (1220, 476), (1510, 488), (1524, 650), (1148, 699)])
sweep('stone-wall', 'mosque', [(1522, 485), (1975, 468), (1975, 588), (1530, 652)], 9.8, 2.45, [(1520, 480), (1546, 470), (1546, 375), (1900, 395), (2008, 398), (2014, 468), (2025, 495), (2025, 566), (1975, 588), (1530, 653)], 'חומה עם דלת כחולה', seam)
sweep('shops-a', 'shops', [(60, 545), (500, 548), (500, 840), (60, 836)], 5.6, 2.75, [(0, 398), (500, 415), (508, 838), (0, 822)], 'חנויות בשוק')
sweep('shops-b', 'shops', [(1160, 545), (2040, 610), (2060, 832), (1160, 888)], 13.0, 3.0, [(1000, 330), (1235, 420), (1240, 490), (1390, 480), (1490, 420), (1625, 500), (1800, 485), (1870, 485), (2055, 560), (2062, 832), (1160, 890)], 'חנויות בשוק', faces)
json.dump(out, open(HERE + '/build/pieces.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
# contact sheet of everything, one scale, for checking
X = Y = 10; rows = np.full((2100, 2000, 3), 255, np.uint8); tall = 0
for n, p in out.items():
    im = Image.open(f"{ROOT}/{p['file']}").convert('RGBA').resize((round(p['w']*22), round(p['h']*22))); im = np.array(im).astype(np.float32)
    if X + im.shape[1] > 1990: X = 10; Y += tall + 14; tall = 0
    im = im[:, :1980]; r = rows[Y:Y + im.shape[0], X:X + im.shape[1]]; im = im[:r.shape[0]]; r[:] = r*(1 - im[..., 3:]/255) + im[..., 2::-1]*im[..., 3:]/255; X += im.shape[1] + 14; tall = max(tall, im.shape[0])
cv2.imencode('.jpg', rows[:Y + tall + 10])[1].tofile(HERE + '/build/pieces_preview.jpg')
