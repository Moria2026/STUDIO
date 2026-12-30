# The Israel Railways train of the section, from one photo: straightened into a side elevation, cut out, and turned to run to the right.
# Photo: "Trains of Israel" by Golf Bravo, CC BY-SA 2.0, https://commons.wikimedia.org/wiki/File:Trains_of_Israel_(384862926).jpg
# The engine and the first coach are used, the coach four times. Logos and numbers are turned back after mirroring, so they read correctly.
# Usage: python3 tools/streets/align_train.py   (needs numpy, opencv-python-headless)
import os, cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
im = cv2.imread(ROOT + '/tools/streets/originals/israel-railways-train-384862926.jpg')
# rail line and gutter line of the train, on the photo at double size from row 270; 40 pixels a metre in the result (a coach is 27 m)
rail = lambda x: 298 - .0885*(x - 260); gutter = lambda x: 58.6 + .024*(x - 260)
K = 230; V = 3.9*K/5.73; along = lambda x: (x - 260)/(rail(x) - gutter(x))
src, dst = [], []
for x in (300, 1250):
    for f, y in ((gutter, 40 + V*.25), (rail, 40 + V*1.25)):
        src.append((x/2, f(x)/2 + 270)); dst.append((60 + (along(x) - along(80))*K, y))
flat = cv2.warpPerspective(im, cv2.getPerspectiveTransform(np.float32(src), np.float32(dst)), (2100, 251), flags=cv2.INTER_CUBIC)
def turn(x0, y0, x1, y1): flat[y0:y1, x0:x1] = flat[y0:y1, x0:x1][:, ::-1].copy()
for p in ((519, 122, 581, 155), (199, 93, 236, 105), (858, 95, 885, 105), (82, 142, 125, 165), (1950, 164, 1992, 190)): turn(*p)
outline = [(118, 360), (122, 275), (150, 235), (190, 167), (215, 153), (455, 153), (470, 137), (640, 134), (748, 139), (755, 153), (850, 151), (960, 141), (985, 121), (1140, 123), (1160, 149),
           (1300, 153), (1600, 156), (1740, 159), (1795, 190), (1800, 372), (1838, 376), (1838, 414), (1782, 422), (1776, 469), (200, 467), (170, 462), (150, 420), (118, 400)]
mask = np.zeros(flat.shape[:2], 'uint8'); cv2.fillPoly(mask, [np.int32(np.array(outline)*8)], 255, cv2.LINE_AA, 4)
def piece(a, b, m):
    q = np.dstack([flat, m])[50:236, a:b][:, ::-1]; return q
engine = piece(58, 920, mask)
m = np.zeros_like(mask); m[56:235, 953:2022] = 255; coach = piece(953, 2022, m)
gap = np.zeros((186, 14, 4), 'uint8'); gap[34:160, :] = (34, 32, 32, 255)                      # the gangway between two coaches
link = np.zeros((186, 10, 4), 'uint8'); link[150:172, :] = (34, 32, 32, 255)                    # the coupling to the engine
COACHES = 4                                                                                     # real trains run 7-8 coaches or more; RAIL in cover/lab.js is this length
t = np.hstack([coach, gap]*(COACHES - 1) + [coach, link, engine]).astype(float)
a = t[..., 3:]/255; t[..., :3] *= a; w, h = t.shape[1]//2, t.shape[0]//2                        # 20 pixels a metre
t = cv2.resize(t, (w, h), interpolation=cv2.INTER_AREA); t[..., :3] /= np.maximum(t[..., 3:]/255, 1e-3)
cv2.imwrite(ROOT + '/cover/israel-railways.webp', np.clip(t, 0, 255).astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, 88])
print(w, h, 'px =', w/K*2*5.73, 'm long')
