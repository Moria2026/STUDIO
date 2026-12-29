# Straightens the photos of the reservoirs into front elevations, like the street fronts. Run before embed_fronts.py.
# White Mosque: verticals made vertical (camera tilt and roll), one bay cut out, then repeated and mirrored along the width. The repeated bays are a
#   reconstruction from one photo; the number of bays is not documented (chosen so that the arch keeps its proportions).
# Dani Mas: the plastered long wall turned to face the viewer. Its far third is only a few pixels in the photo, so it is completed by a mirrored copy.
# Usage: python3 tools/streets/align_underground.py   (needs numpy, opencv-python-headless)
import os, cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OLD = ROOT + '/tools/streets/originals/underground-'; NEW = ROOT + '/cover/underground/'
save = lambda n, im: cv2.imwrite(NEW + n + '.webp', np.clip(im, 0, 255).astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, 82])

im = cv2.imread(OLD + 'white-mosque-cisterns-IMG_5272.png')[:, 6:1343]; h, w = im.shape[:2]
f, pitch, roll = 1500, -.29, -.16                                     # focal length assumed; the angles that make the four pier edges vertical
K = np.array([[f, 0, w/2], [0, f, h/2], [0, 0, 1.]]); c, s, C, R = np.cos(pitch), np.sin(pitch), np.cos(roll), np.sin(roll)
H = K @ np.array([[1, 0, 0], [0, c, -s], [0, s, c]]) @ np.array([[C, -R, 0], [R, C, 0], [0, 0, 1]]) @ np.linalg.inv(K)
q = cv2.perspectiveTransform(np.array([[[0, 0], [w, 0], [w, h], [0, h]]], float), H)[0]; a = q.min(0); b = (q.max(0) - a).astype(int)
flat = cv2.warpPerspective(im, np.array([[1, 0, -a[0]], [0, 1, -a[1]], [0, 0, 1]]) @ H, (int(b[0]), int(b[1])), flags=cv2.INTER_CUBIC)
bay = 255*(cv2.resize(flat[136:930, 415:1040], (264, 336), interpolation=cv2.INTER_AREA)/255.)**.7    # from pier to pier; a little brighter
for n, k in (('white-mosque-arcade-25', 4), ('white-mosque-arcade-38', 6)):
    save(n, np.hstack([bay if i % 2 == 0 else bay[:, ::-1] for i in range(k)]))

im = cv2.imread(OLD + 'dani-mas-reservoir-421-4.webp')
q = np.float32([(127, 4), (353.6, 109), (353.6, 215), (127, 451)])    # the wall: top left, top right, bottom right, bottom left
wall = cv2.warpPerspective(im, cv2.getPerspectiveTransform(q, np.float32([(0, 0), (980, 0), (980, 280), (0, 280)])), (980, 280), flags=cv2.INTER_CUBIC)
save('dani-mas-reservoir', np.hstack([wall[:, :600], wall[:, 220:600][:, ::-1]]))
