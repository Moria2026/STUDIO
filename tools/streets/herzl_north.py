# Herzl Boulevard, north side, no. 77 to the St Joseph gate (no. 83): the pilot of the real-street section.
# Every x below is the true position along the street, in metres from the corner of HaGdud HaIvri (OpenStreetMap footprints):
#   no. 77: 80.9-97.3   passage   no. 79 with the barber and Candy: 101.3-118.8   lane   house 125.0-140.6   St Joseph st.   convent wall 154-195
# Photos: Moria, 27.11.2026. The house at 125-140.6 and most of the convent wall have no photo, so they are not shown.
# Usage: python herzl_north.py <folder of the PXL photos>   ->  cover/streets/herzl-n-*.webp and build/herzl_north.json
import json, os, sys
import numpy as np, cv2
from PIL import Image
from rectify import load, homography, sky_mask, alpha_from
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = sys.argv[1]; P = 100                                           # pixels per metre
os.makedirs(ROOT + '/cover/streets', exist_ok=True); os.makedirs(HERE + '/build', exist_ok=True)
pic = lambda n: load(os.path.join(SRC, f'PXL_20261127_{n}.jpg'))
parts = []

def poly(shape, pts, k):
    m = np.zeros(shape[:2], np.uint8); cv2.fillPoly(m, [np.round(np.float32(pts)*k).astype(np.int32)], 255)
    return cv2.GaussianBlur(m, (0, 0), 0.8)
def save(name, bgr, alpha, x, ground, kind, label, source):
    """x: metres of the left edge; ground: the pixel row of the pavement line."""
    bgr, alpha = bgr[:ground], alpha[:ground]
    ys, xs = np.where(alpha > 8); y0, x0, x1 = ys.min(), xs.min(), xs.max() + 1
    im = np.dstack([bgr[y0:, x0:x1, ::-1], alpha[y0:, x0:x1]])
    f = f'cover/streets/herzl-n-{name}.webp'
    for q in range(84, 40, -6):
        Image.fromarray(im).save(f'{ROOT}/{f}', 'WEBP', quality=q, method=6, alpha_quality=85)
        if os.path.getsize(f'{ROOT}/{f}') < 260*1024: break
    parts.append(dict(file=f, x=round(x + x0/P, 2), w=round((x1 - x0)/P, 2), h=round(im.shape[0]/P, 2), kind=kind, label=label, source=source))
    print(f, im.shape[1], 'x', im.shape[0], os.path.getsize(f'{ROOT}/{f}')//1024, 'KB')
def stretch(img, src, dst):
    """Fills dst (x0,y0,x1,y1) with src stretched: for roller shutters, whose slats are horizontal."""
    x0, y0, x1, y1 = dst; a, b, c, d = src
    img[y0:y1, x0:x1] = cv2.resize(img[b:d, a:c], (x1 - x0, y1 - y0), interpolation=cv2.INTER_CUBIC)

# ---- no. 77: the van in front is replaced by the visible parts of the same shutters
KA = 9.7/7.8
a = pic('071331700.MP'); H, size, wA = homography(a, [(383, 230), (1692, 258), (1680, 1121), (356, 1074)], 9.7, P, (2.5*KA, 1.2*KA, 4*KA, .3*KA))
A = cv2.warpPerspective(a, H, size, flags=cv2.INTER_AREA); kA = KA*P/70; gA = round((1.2 + 7.8)*KA*P)
r = lambda *v: tuple(round(q*kA) for q in v)
base = A.copy()
clean = (186, 515, 234, 630)                                          # a piece of shutter without the graffiti, so nothing is repeated
stretch(A, r(*clean), r(292, 515, 463, 630)); stretch(A, r(*clean), r(481, 515, 734, 630))
for u0, u1 in ((463, 481), (734, 752)):                               # the posts between the shops
    x0, y0, x1, y1 = r(u0, 512, u1, 630); strip = base[r(486)[0]:r(510)[0], x0:x1]
    A[y0:y1, x0:x1] = np.vstack([strip, strip[::-1]]*6)[:y1 - y0]
x0, y0, x1, y1 = r(752, 505, 1012, 630); side = cv2.resize(base[y0:y1, r(940)[0]:r(1010)[0]], (x1 - x0, y1 - y0))
van = poly(A.shape, [(745, 500), (770, 520), (860, 580), (950, 645), (745, 645)], kA)[y0:y1, x0:x1, None]/255.
van = cv2.GaussianBlur(van, (0, 0), 5)[..., None]; A[y0:y1, x0:x1] = side*van + base[y0:y1, x0:x1]*(1 - van)
keep = poly(A.shape, [(74, 70), (95, 50), (125, 43), (318, 43), (336, 82), (840, 86), (846, 48), (1112, 47), (1112, 100), (1208, 100), (1208, 645), (138, 645), (142, 470), (24, 466),
                      (24, 425), (120, 404), (150, 396), (76, 362), (76, 292), (140, 288), (143, 246), (108, 242), (108, 204), (140, 198), (76, 130)], kA)
al = np.minimum(keep, alpha_from(sky_mask(A)))
q = r(1030)[0]; e = r(1208)[0]; X77 = 97.3 - wA; offA = 2.5*KA        # the right wall stands at 97.3 m, as on the map
wide = round((101.3 - 97.3 + wA + offA)*P) - q                       # the passage is 4 m wide on the map: carried to the wall of no. 79
A = np.hstack([A[:, :q], cv2.resize(A[:, q:e], (wide, A.shape[0]))]); al = np.hstack([al[:, :q], cv2.resize(al[:, q:e], (wide, al.shape[0]))])
save('77', A, al, X77 - offA, gA, 'photo', 'הרצל 77', '071331700')

# ---- no. 79, the barber and Candy: two photos registered to one plane, so the lamp post drops out
KB = 8.5/7.4
b, c = pic('071347185'), pic('071355865')
Hb, size, wB = homography(b, [(543, 195), (1888, 315), (1929, 1333), (441, 1296)], 8.5, P, (1.5*KB, 2.5*KB, 9*KB, .3*KB))
sift = cv2.SIFT_create(9000); g = lambda i: cv2.cvtColor(cv2.resize(i, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
(k1, d1), (k2, d2) = sift.detectAndCompute(g(c), None), sift.detectAndCompute(g(b), None)
m = [p for p, q in cv2.BFMatcher().knnMatch(d1, d2, k=2) if p.distance < .72*q.distance]
cv2.setRNGSeed(1); M, inl = cv2.findHomography(np.float32([k1[p.queryIdx].pt for p in m])*2, np.float32([k2[p.trainIdx].pt for p in m])*2, cv2.RANSAC, 8)
assert inl.sum() > 200, 'the two photos of no. 79 did not register'
B = cv2.warpPerspective(b, Hb, size, flags=cv2.INTER_AREA); C = cv2.warpPerspective(c, Hb @ M, size, flags=cv2.INTER_AREA)
kB = KB*P/70; gB = round((2.5 + 7.4)*KB*P); r = lambda *v: tuple(round(q*kB) for q in v)
s0, s1 = r(622, 628); t = np.clip((np.arange(B.shape[1]) - s0)/(s1 - s0), 0, 1)[None, :, None]
E = (B*(1 - t) + C*t).astype(np.uint8)
seen = cv2.warpPerspective(np.full(c.shape[:2], 255, np.uint8), Hb @ M, size)     # right of the photo's slanted edge: carry each row on
endx = r(1152)[0]
for y in range(E.shape[0]):
    last = np.where(seen[y] > 250)[0]
    if len(last) and last.max() - 4 < endx:
        e = last.max() - 4; n = endx - e; E[y, e:endx] = E[y, e - n:e][::-1]
keep = poly(E.shape, [(105, 173), (775, 176), (775, 195), (802, 198), (832, 262), (1030, 280), (1030, 332), (1152, 344), (1152, 760), (105, 760)], kB)
al = np.minimum(keep, alpha_from(sky_mask(E)))
save('79', E, al, 101.3 - 105*kB/P, gB, 'photo', 'הרצל 79', '071347185, 071355865')

# ---- the gate of St Joseph (no. 83)
d = pic('071553589'); hG = 4.4
Hg, size, wG = homography(d, [(322, 352), (1882, 372), (1890, 1660), (207, 1640)], hG, P, (1.3, 1.7, 1.6, .2))
G = cv2.warpPerspective(d, Hg, size, flags=cv2.INTER_AREA); gG = round((1.7 + hG)*P); print('gate width between the outer pillar faces', round(wG, 2), 'm')
bl, gr, rd = [G[..., i].astype(np.int16) for i in range(3)]
sky = ((bl - rd > 48) & (bl > 120) & (bl > gr + 14)).astype(np.uint8)
sky[round((1.7 + 1.2)*P):] = 0                                       # below the roof line nothing is sky
al = cv2.GaussianBlur(np.where(sky, 0, 255).astype(np.uint8), (0, 0), .7)
valid = cv2.erode(cv2.warpPerspective(np.full(d.shape[:2], 255, np.uint8), Hg, size), np.ones((5, 5), np.uint8)); al = np.minimum(al, valid)
XG = 174.5 - 1.3 - wG/2                                               # the gate stands before the middle of the convent building
save('83', G, al, XG, gG, 'photo', 'מנזר סן ז׳וזף, הרצל 83', '071553589')
json.dump(parts, open(HERE + '/build/herzl_north.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('no. 77 wall', round(wA, 2), 'm; no. 79 wall', round(wB, 2), 'm')
# a flat preview of the whole stretch
x0 = 78; prev = np.full((1150, (196 - x0)*P, 3), 255, np.uint8)
for p in parts:
    im = np.array(Image.open(f"{ROOT}/{p['file']}").convert('RGBA')).astype(np.float32); X = round((p['x'] - x0)*P); Y = 1130 - im.shape[0]
    reg = prev[max(Y, 0):1130, X:X + im.shape[1]]; im = im[max(-Y, 0):, :reg.shape[1]]; al = im[..., 3:]/255; reg[:] = reg*(1 - al) + im[..., 2::-1]*al
prev[1130:1134] = 0
cv2.imencode('.jpg', cv2.resize(prev, None, fx=.35, fy=.35, interpolation=cv2.INTER_AREA))[1].tofile(HERE + '/build/herzl_north_preview.jpg')
