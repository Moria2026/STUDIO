# A continuous facade from a video that walks along a street: every frame is registered to the one before it, and each
# column of the result comes from the frame that looks at it straight on.
# Usage: python sweep.py <folder of the videos> <name>    ->  build/sweep-<name>.png (with the sky removed later, in pieces.py)
import json, os, sys
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); SRC, NAME = sys.argv[1:3]; os.makedirs(HERE + '/build', exist_ok=True)
# clips: (video, from s, to s); skip: seconds in which a passing car hides the street
JOBS = {'mosque': dict(clips=[('074132931', 1.9, 25.6), ('074206920', 0.0, 5.9)], skip=[('074132931', 14.7, 16.2), ('074206920', 4.2, 5.3)], step=6),
        'shops': dict(clips=[('072500301', 0.0, 8.0)], skip=[], step=5)}
job = JOBS[NAME]; frames = []
for v, a, b in job['clips']:
    c = cv2.VideoCapture(f'{SRC}/PXL_20261127_{v}.TS.mp4'); fps = c.get(5); i = 0
    while True:
        if not c.grab(): break
        t = i/fps; i += 1
        if t > b: break
        if t < a or (i - 1) % job['step'] or any(v == q and s <= t <= e for q, s, e in job['skip']): continue
        frames.append((v, t, c.retrieve()[1]))
print(len(frames), 'frames', frames[0][2].shape)
sift = cv2.SIFT_create(3500); feats = []
h, w = frames[0][2].shape[:2]
for _, _, f in frames:
    g = cv2.cvtColor(cv2.resize(f, None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    m = np.zeros(g.shape, np.uint8); m[:round(g.shape[0]*.72)] = 255                                      # not the road
    k, d = sift.detectAndCompute(g, m); feats.append((np.float32([p.pt for p in k])/.6, d))
def pair(i, j):
    (p, d), (q, e) = feats[i], feats[j]
    g = [a for a, b in cv2.BFMatcher().knnMatch(d, e, k=2) if a.distance < .75*b.distance]
    if len(g) < 12: return None, 0
    M, inl = cv2.estimateAffinePartial2D(p[[a.queryIdx for a in g]], q[[a.trainIdx for a in g]], method=cv2.RANSAC, ransacReprojThreshold=5)
    return (None, 0) if M is None else (np.vstack([M, [0, 0, 1]]), int(inl.sum()))
T = [np.eye(3)]; low = []
for i in range(1, len(frames)):
    best = max((pair(i, j) + (j,) for j in range(max(0, i - 3), i)), key=lambda r: r[1])
    if best[1] < 25: low.append((frames[i][0], round(frames[i][1], 1), best[1]))
    T.append(T[best[2]] @ best[0] if best[0] is not None else T[-1])
print('weak joins:', low)
cen = np.array([(M @ [w/2, h*.45, 1])[:2] for M in T]); sc = np.array([np.hypot(M[0, 0], M[1, 0]) for M in T]); print('scale', sc.min().round(2), sc.max().round(2), 'x', cen[:, 0].min().round(), cen[:, 0].max().round(), 'y', cen[:, 1].min().round(), cen[:, 1].max().round())
S = .55; x0, x1 = cen[:, 0].min() - w*.45, cen[:, 0].max() + w*.45
ys = [(M @ [w/2, y, 1])[1] for M in T for y in (0, h*.85)]; y0, y1 = min(ys), max(ys); W, H = round((x1 - x0)*S), round((y1 - y0)*S); print('canvas', W, H)
A = np.array([[S, 0, -x0*S], [0, S, -y0*S], [0, 0, 1.]]); acc = np.zeros((H, W, 3), np.float32); ws = np.zeros((H, W), np.float32)
order = np.argsort(cen[:, 0]); cx = (cen[order, 0] - x0)*S; col = np.arange(W)
for n, i in enumerate(order):
    lo = -1e9 if n == 0 else (cx[n - 1] + cx[n])/2; hi = 1e9 if n == len(order) - 1 else (cx[n] + cx[n + 1])/2; ft = 7
    ww = np.clip((col - lo)/ft + .5, 0, 1)*np.clip((hi - col)/ft + .5, 0, 1)
    if ww.max() <= 0: continue
    fr = cv2.warpPerspective(frames[i][2], A @ T[i], (W, H), flags=cv2.INTER_AREA); m = cv2.warpPerspective(np.ones((h, w), np.float32), A @ T[i], (W, H)); m = (m > .99)*ww[None].astype(np.float32)
    acc += fr*m[..., None]; ws += m
out = np.where(ws[..., None] > 0, acc/np.maximum(ws, 1e-6)[..., None], 0).astype(np.uint8)
cv2.imencode('.png', np.dstack([out, (ws > 0).astype(np.uint8)*255]))[1].tofile(f'{HERE}/build/sweep-{NAME}.png')
s = 2200/W; cv2.imencode('.jpg', cv2.resize(out, None, fx=s, fy=s, interpolation=cv2.INTER_AREA))[1].tofile(f'{HERE}/build/sweep-{NAME}.jpg')
