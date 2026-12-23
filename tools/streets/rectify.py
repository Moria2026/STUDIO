# Straightens a street photo to a frontal elevation, for the real-street section of the cut.
# quad: the four corners of the facade plane (top-left, top-right, bottom-right, bottom-left), in the 2212-px-wide preview
# of the photo. The true width/height ratio comes from the perspective itself (no lens data needed beyond a centred image).
import math
import numpy as np, cv2

PREVIEW = 2212

def load(path):
    im = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_COLOR)      # fromfile: the folders have Hebrew names
    if im is None: raise SystemExit('cannot read ' + path)
    return im

def ratio(quad, size):
    """Width/height of the real rectangle seen as quad. Zhang & He, whiteboard rectification."""
    (tl, tr, br, bl), (w, h) = np.float64(quad), size
    u0, v0 = w/2, h/2
    m1, m2, m3, m4 = [np.array([x, y, 1.0]) for x, y in (tl, tr, bl, br)]
    k2 = np.dot(np.cross(m1, m4), m3)/np.dot(np.cross(m2, m4), m3)
    k3 = np.dot(np.cross(m1, m4), m2)/np.dot(np.cross(m3, m4), m2)
    n2, n3 = k2*m2 - m1, k3*m3 - m1
    f2 = None
    if abs(n2[2]*n3[2]) > 1e-9:
        f2 = -(n2[0]*n3[0] - (n2[0]*n3[2] + n2[2]*n3[0])*u0 + n2[2]*n3[2]*u0*u0
               + n2[1]*n3[1] - (n2[1]*n3[2] + n2[2]*n3[1])*v0 + n2[2]*n3[2]*v0*v0)/(n2[2]*n3[2])
    # The phone's main camera is about 0.68 of the image diagonal; a nearly frontal view gives no reliable focal length.
    typical = 0.55*math.hypot(w, h)
    f = math.sqrt(f2) if f2 and f2 > 0 and 0.6 < math.sqrt(f2)/typical < 1.7 else typical
    A = np.array([[f, 0, u0], [0, f, v0], [0, 0, 1]]); Ai = np.linalg.inv(A); B = Ai.T @ Ai
    return math.sqrt((n2 @ B @ n2)/(n3 @ B @ n3)), f

def homography(im, quad, height_m, ppm, pad=(0, 0, 0, 0)):
    """pad: metres to keep left, above, right and below the quad. Returns the matrix, the output size and the facade width in metres."""
    k = im.shape[1]/PREVIEW if im.shape[1] >= im.shape[0] else im.shape[0]/PREVIEW
    q = np.float64(quad)*k
    r, f = ratio(q, (im.shape[1], im.shape[0]))
    w_m = r*height_m
    l, t, rr, b = pad
    dst = np.float32([[l, t], [l + w_m, t], [l + w_m, t + height_m], [l, t + height_m]])*ppm
    H = cv2.getPerspectiveTransform(np.float32(q), dst)
    return H, (round((l + w_m + rr)*ppm), round((t + height_m + b)*ppm)), w_m

def sky_mask(bgr):
    """True where the picture shows blue sky: joined to the top edge, so blue signs and doors stay."""
    b, g, r = [bgr[..., i].astype(np.int16) for i in range(3)]
    sky = ((b > g + 12) & (b > r + 34) & (b > 105)).astype(np.uint8)
    sky = cv2.morphologyEx(sky, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(sky, connectivity=4)
    # wires cut the sky into pieces: a large one in the upper half is sky too
    big = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 1200 and st[i, cv2.CC_STAT_TOP] < bgr.shape[0]*.4]
    keep = np.union1d(np.unique(lab[:4]), big); keep = keep[keep > 0]
    return np.isin(lab, keep)

def alpha_from(mask):
    a = np.where(mask, 0, 255).astype(np.uint8)
    return cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3), np.uint8)), (0, 0), 0.8)
