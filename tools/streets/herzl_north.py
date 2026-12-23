# Herzl Boulevard, north side, no. 77 to the St Joseph gate (no. 83): the pilot of the real-street section.
# Every x below is the true position along the street, in metres from the corner of HaGdud HaIvri (OpenStreetMap footprints):
#   no. 77: 80.9-97.3   passage   no. 79 with the barber and Candy: 101.3-118.8   lane   house 125.0-140.6   St Joseph st.   convent wall 154-195
# Photos: Moria, 27.11.2026. The house at 125-140.6 has no photo: it is rebuilt here from pieces of its neighbours (kind "rebuilt").
# Usage: python herzl_north.py <folder of the PXL photos>   ->  cover/streets/herzl-n-*.webp and build/herzl_north.json
import json, os, sys
import numpy as np, cv2
from PIL import Image
from rectify import load, homography, sky_mask, alpha_from
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = sys.argv[1]; P = 100                                           # pixels per metre
os.makedirs(ROOT + '/cover/streets', exist_ok=True); os.makedirs(HERE + '/build', exist_ok=True)
pic = lambda n: load(os.path.join(SRC, f'PXL_20261127_{n}.jpg'))
rng = np.random.default_rng(4)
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

# ---- the house at 125-140.6: rebuilt. Stone, windows, shutters and slab come from nos. 77 and 79; its width is the footprint's, its look is a guess
def quilt(tex, w, h, n=150, ov=40):
    """Image quilting: a larger piece of the same wall, cut along the least visible seams."""
    out = np.zeros((h + n, w + n, 3), np.float32); tex = tex.astype(np.float32); st = n - ov
    for y in range(0, h, st):
        for x in range(0, w, st):
            best = None
            for _ in range(160):
                ty, tx = rng.integers(0, tex.shape[0] - n), rng.integers(0, tex.shape[1] - n); p = tex[ty:ty + n, tx:tx + n]; e = 0
                if x: e += ((out[y:y + n, x:x + ov] - p[:, :ov])**2).mean()
                if y: e += ((out[y:y + ov, x:x + n] - p[:ov])**2).mean()
                if best is None or e < best[0]: best = (e, p)
            p = best[1]; w8 = np.ones((n, n), np.float32)
            if x: w8[:, :ov] = np.minimum(w8[:, :ov], np.linspace(0, 1, ov)[None])
            if y: w8[:ov] = np.minimum(w8[:ov], np.linspace(0, 1, ov)[:, None])
            out[y:y + n, x:x + n] = out[y:y + n, x:x + n]*(1 - w8[..., None]) + p*w8[..., None]
    return out[:h, :w].astype(np.uint8)
def cut(img, k, box): x0, y0, x1, y1 = [round(v*k) for v in box]; return img[y0:y1, x0:x1].copy()
def paste(dst, piece, x, y, w=None, h=None):
    if w: piece = cv2.resize(piece, (round(w*P), round(h*P)), interpolation=cv2.INTER_AREA)
    y, x = round(y*P), round(x*P); dst[y:y + piece.shape[0], x:x + piece.shape[1]] = piece
def shade(dst, x, y, w, h, k=.55, soft=5):
    m = np.zeros(dst.shape[:2], np.float32); cv2.rectangle(m, (round(x*P), round(y*P)), (round((x + w)*P), round((y + h)*P)), 1, -1)
    m = cv2.GaussianBlur(m, (0, 0), soft)[..., None]; dst[:] = (dst*(1 - m*(1 - k))).astype(np.uint8)
W, Hh = 15.6, 8.3
stone = cut(A, kA, (392, 146, 560, 325))
R = quilt(stone, round(W*P), round(Hh*P))
brick = cut(A, kA, (520, 94, 735, 128)); bw = brick.shape[1]
band = np.hstack([brick, brick[:, ::-1]]*3)[:, :R.shape[1]]; R[:band.shape[0]] = band                      # the parapet course
cap = cut(E, kB, (640, 177, 770, 191)); cap = np.hstack([cap, cap[:, ::-1]]*8)[:, :R.shape[1]]; R[:cap.shape[0]] = cap
win = cut(A, kA, (328, 208, 388, 298)); big = cut(A, kA, (565, 184, 688, 311)); door = cut(E, kB, (640, 215, 750, 372))
for x in (1.0, 12.9): shade(R, x - .1, 2.2, 1.35, 1.75, .8, 7); paste(R, win, x, 2.25)
paste(R, big, 3.6, 1.95); paste(R, big[:, ::-1], 9.7, 1.95)
bal = cut(E, kB, (634, 352, 775, 448)); bh, bw = bal.shape[0]/P, bal.shape[1]/P
dx = W/2 - door.shape[1]/P/2; paste(R, door, dx, 1.75)
paste(R, bal, W/2 - bw/2, 1.75 + 137*kB/P); shade(R, W/2 - bw/2 + .1, 1.75 + 137*kB/P + bh, bw, .45, .62, 9)
sh1 = cut(A, kA, (186, 440, 234, 629)); sh2 = cut(E, kB, (168, 498, 352, 692)); wall_y = Hh - 3.35
for i, (x, w, s) in enumerate(((.55, 3.9, sh2), (4.95, 2.4, sh1), (7.85, 3.3, sh2[:, ::-1]), (11.65, 3.4, sh1))):
    shade(R, x - .08, wall_y - .1, w + .16, 3.5, .7, 5); paste(R, s, x, wall_y + .1, w, 3.24)
    box = np.full((26, round(w*P) + 24, 3), (196, 203, 206), np.float32) + rng.normal(0, 4, (26, 1, 1)) + rng.normal(0, 2, (26, round(w*P) + 24, 1)); box[-3:] *= .6; box[:2] *= 1.1
    paste(R, np.clip(box, 0, 255).astype(np.uint8), x - .12, wall_y - .12); shade(R, x, wall_y + .14, w, .3, .55, 8)
yy = np.linspace(1.03, .93, R.shape[0])[:, None, None]; R = np.clip(R*yy, 0, 255).astype(np.uint8)
save('rebuilt-81', R, np.full(R.shape[:2], 255, np.uint8), 125.0, R.shape[0], 'rebuilt', 'בית בהרצל, שחזור', 'pieces of 071331700, 071347185, 071355865')

# ---- the gate and wall of St Joseph (no. 83)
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
# the wall on both sides of the gate: only its ends are in the photo, the rest is carried on from them (kind "rebuilt")
F = cv2.resize(d, None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA); kd = F.shape[1]/2212          # about the gate's scale
tw, th = cut(F, kd, (1905, 1320, 2212, 1660)), cut(F, kd, (1890, 660, 2212, 1130))
tl = cut(F, kd, (0, 760, 215, 1200))
def wall(name, x, w):
    n = round(w*P); hw, top = 150, 330
    st = quilt(tw, n, hw, 90, 30); hd = quilt(th, n, top - hw + 20, 80, 34); hd2 = quilt(tl, n, top - hw + 20, 70, 30)
    mix = cv2.GaussianBlur(rng.random((hd.shape[0], n)).astype(np.float32), (0, 0), 28); mix = np.clip((mix - np.median(mix))/mix.std()*2 + .5, 0, 1)[..., None]
    hd = (hd*mix + hd2*(1 - mix)).astype(np.uint8)
    hd = np.clip(hd*1.45 + 6, 0, 255).astype(np.uint8); st = np.clip(st*1.3 + 8, 0, 255).astype(np.uint8)      # the photo's wall is in shade
    im = np.vstack([hd[:top - hw], st]); im[top - hw:top - hw + 9] = np.clip(im[top - hw:top - hw + 9]*.3 + np.array((165, 186, 196))*.7, 0, 255)
    im[top - hw - 8:top - hw] = (im[top - hw - 8:top - hw]*.45).astype(np.uint8)
    leaf = cv2.GaussianBlur(rng.random((top, n)).astype(np.float32), (0, 0), 4); leaf = (leaf - leaf.mean())/leaf.std()
    line = cv2.GaussianBlur(rng.random((1, n)).astype(np.float32), (0, 0), 45, borderType=cv2.BORDER_REFLECT); line = (line - line.mean())/line.std()*22 + 48
    a = ((np.arange(top)[:, None] + leaf*11) > line).astype(np.uint8)*255; a[top - hw:] = 255
    _, lab = cv2.connectedComponents(a); a = np.where(lab == lab[-1, 0], 255, 0).astype(np.uint8)      # no loose leaves
    save(name, im, cv2.GaussianBlur(a, (0, 0), .8), x, top, 'rebuilt', 'גדר המנזר, שחזור', 'pieces of 071553589')
g0, g1 = parts[-1]['x'] + .75, parts[-1]['x'] + parts[-1]['w'] - .6
wall('rebuilt-wall-w', 156.0, g0 - 156.0); wall('rebuilt-wall-e', g1, 194.0 - g1)
parts.append(parts.pop(-3))                                           # the gate is drawn over the walls
json.dump(parts, open(HERE + '/build/herzl_north.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('no. 77 wall', round(wA, 2), 'm; no. 79 wall', round(wB, 2), 'm')
# a flat preview of the whole stretch
x0 = 78; prev = np.full((1150, (196 - x0)*P, 3), 255, np.uint8)
for p in parts:
    im = np.array(Image.open(f"{ROOT}/{p['file']}").convert('RGBA')).astype(np.float32); X = round((p['x'] - x0)*P); Y = 1130 - im.shape[0]
    reg = prev[max(Y, 0):1130, X:X + im.shape[1]]; im = im[max(-Y, 0):, :reg.shape[1]]; al = im[..., 3:]/255; reg[:] = reg*(1 - al) + im[..., 2::-1]*al
prev[1130:1134] = 0
cv2.imencode('.jpg', cv2.resize(prev, None, fx=.35, fy=.35, interpolation=cv2.INTER_AREA))[1].tofile(HERE + '/build/herzl_north_preview.jpg')
