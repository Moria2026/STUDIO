# Joins the separate drawings into one strip: a sequence of cuts through Ramla's places,
# with a quiet gap between them that reads as a break in the cut (a street crossed between two places).
import os, re, subprocess, sys, json
import os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from style import *
# Order follows the real map, west to east (coordinates from Wikimedia Commons categories and her app's
# excavation data; her walk on 27 Nov sets the order around the market). Approximate where noted in credits.md.
ORDER = [('white-mosque.py', 'white-mosque_section.svg'),   # White Mosque courtyard, cisterns, White Tower, 31.9276 34.8660
         ('pool.py', 'pool-of-arches_section.svg'),   # Pool of the Arches, 31.9317 34.8710
         ('hall.py', 'industrial-hall_section.svg'),   # ruined industrial hall, her photo 08:22 (approx.)
         ('herzl.py', 'herzl-mandate_elevation.svg'),   # Mandate building on Herzl St, her photo 07:13 (approx., by walk order)
         ('joseph.py', 'st-joseph_elevation.svg'),   # St Joseph de l'Apparition, her photo 07:15 (approx.)
         ('market.py', 'market_entrance_elevation.svg'),   # market, 31.9260 34.8748
         ('minaret.py', 'minaret_elevation.svg'),   # her photos 07:29-07:32, by the market (approx.)
         ('house.py', 'ottoman-house_elevation.svg'),   # her photos 07:35-07:36 (approx.)
         ('mosque.py', 'great-mosque_elevation.svg'),   # Great Mosque, 31.9250 34.8751
         ('domed.py', 'domed-ottoman_elevation.svg'),   # domed Ottoman building, her photos 07:34-07:36 (approx.)
         ('gate.py', 'mosque-gate_elevation.svg'),   # beside the Great Mosque, her photo 07:40
         ('museum.py', 'ramla-museum_elevation.svg'),   # Ramla Museum, 31.92628 34.87556
         ('newold.py', 'old-new-houses_elevation.svg'),   # old and new houses, her photo 07:59 (approx.)
         ('archhouse.py', 'arch-house_elevation.svg'),   # stone house, her photo 07:57 (approx.)
         ('future.py', 'future-district_elevation.svg'),   # planned district around the metro station (Ramla Central), pink
         ('station.py', 'ottoman-station_elevation.svg')]
# church on Balfour St left out: she keeps only significant places (Dec 21)
NAMES = ['המגדל הלבן וחצר המסגד הלבן',
         'בריכת הקשתות',
         'אולם התעשייה ההרוס',
         'בניין המנדט ברחוב הרצל',
         'מנזר סן ז׳וזף',
         'שער השוק',
         'הצריח ליד השוק',
         'בית האבן העות׳מאני',
         'המסגד הגדול',
         'הבניין העות׳מאני עם הכיפה',
         'השער ליד המסגד הגדול',
         'מוזיאון רמלה',
         'בתי אבן ישנים ליד בניין חדש',
         'בית האבן עם הקשת',
         'בינוי עתידי · העיר סביב המטרו',
         'תחנת הרכבת העות׳מאנית']
segs = []
# Photo facades (facades.json, built by facades.py): above the ground line the drawing is replaced by Moria's rectified photo;
# everything below the ground (pits, finds, hatching) stays. FACADE_DESAT=0..1 lowers the photo's saturation (off by default).
FACADES = json.load(open(HERE + '/facades.json')) if os.path.exists(HERE + '/facades.json') and os.environ.get('FACADES', '1') != '0' else {}
DESAT = float(os.environ.get('FACADE_DESAT', 0))
GAP = 7.0 * M          # gap width in px (7 m)
G = 520                # ground line in every sheet
env = dict(os.environ, STRIP='1')
parts, x, top, bot, left, right = [], 0.0, G, G, 0.0, 0.0
def gap(x0):
    """Low-detail street between two cuts: thin dashed road line, two kerbs, a lamp and a tree in outline."""
    S = Sheet(0, G); X = lambda m: x0 + m*M
    w = GAP/M
    out = []
    ln = lambda d, wt, extra='': out.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{wt}" '
                                           f'stroke-linecap="butt" stroke-linejoin="miter" vector-effect="non-scaling-stroke" {extra}/>')
    k0, k1 = 1.2, w - 1.2                      # kerb positions (pavement 1.2 m each side)
    kh = 0.15
    # pavement and road as one thin line with kerb steps
    ln(f'M{X(0)} {G} H{X(k0)} V{G + kh*M} H{X(k1)} V{G} H{X(w)}', W_SEC)
    # break marks: a short zigzag at each end of the cut, below the ground
    for xb in (0, w):
        ln(f'M{X(xb)} {G - 0.3*M} L{X(xb)} {G + 0.5*M} L{X(xb) + 0.18*M} {G + 0.7*M} L{X(xb) - 0.18*M} {G + 0.95*M} L{X(xb)} {G + 1.15*M} L{X(xb)} {G + 1.8*M}', W_SEC)
    # lamp post on the far pavement
    lx = k1 + 0.5
    ln(f'M{X(lx)} {G} V{G - 5.2*M} H{X(lx - 1.0)}', W_TEX * 2)
    ln(f'M{X(lx - 1.0)} {G - 5.2*M} V{G - 5.0*M}', W_TEX * 2)
    # a tree on the near pavement: trunk and a loose crown outline
    tx = 0.6
    ln(f'M{X(tx)} {G} V{G - 3.6*M}', W_TEX * 2)
    import math
    pts = []
    for i in range(37):
        a = 2*math.pi*i/36
        r = 1.5 + 0.18*math.sin(5*a) + 0.08*math.sin(11*a)
        pts.append((X(tx + 0.1) + r*math.cos(a)*M, G - (3.9 + 1.25*r/1.5*math.sin(a))*M))
    out.append('<path d="M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts) + f' Z" fill="{PAPER}" stroke="{INK}" '
               f'stroke-width="{W_TEX*2}" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>')
    # a private car on the road, facing alternately left and right
    C = Sheet(x0, G + kh*M); C.el = []
    C.car((k0 + k1)/2, facing=1 if (x0 // GAP) % 2 else -1)
    out += C.el
    return out
for i, (script, svg) in enumerate(ORDER):
    subprocess.run(['python3', script], env=env, check=True, capture_output=True, cwd=HERE)
    t = open(HERE + '/build/' + svg).read()
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', t).group(1).split()]
    defs = re.search(r'<defs>(.*?)</defs>', t, re.S).group(1)
    body = t.split('</defs>', 1)[1].rsplit('</svg>', 1)[0]
    pre = f's{i}_'
    defs = re.sub(r'id="([^"]+)"', lambda m: f'id="{pre}{m.group(1)}"', defs)
    body = re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{pre}{m.group(1)})', body)
    gp = float(re.search(r'data-ground="([^"]+)"', t).group(1)); dy = G - gp
    g0, g1 = [float(v) for v in re.search(r'data-gx="([^"]+)"', t).group(1).split()]
    if i: parts.append(('', '\n'.join(gap(x)))); x += GAP
    else: x = g0 - vb[0] + 20      # leave the first sheet's left margin
    dx = x - g0                       # this sheet's ground starts exactly where the gap ends
    ftop = None
    fc = FACADES.get(svg[:-4])
    if fc:
        # the photo stands exactly on the ground line; the drawing is kept only below it (hide "sheet"), or below it and
        # outside the photo's rectangle (hide "rect": minaret top, St Joseph's sides, the hall's side walls and piers)
        gl = gp - W_CUT*1.3/2                     # the heavy ground line stays whole and is drawn over the photo's foot
        fx, fy, fw, fh = fc['x'], fc['y'], fc['width'], fc['height']
        if fc['hide'] == 'overlay':     # the drawing stays whole; the photo shows only through the clip the drawing defines ("opening")
            body += f'<image href="cover/facades/{svg[:-4]}.webp" x="{fx}" y="{fy}" width="{fw}" height="{fh}" preserveAspectRatio="none" clip-path="url(#{pre}opening)"/>'
    if fc and fc['hide'] != 'overlay':
        x0, x1, ytop, ybot = vb[0], vb[0] + vb[2], vb[1], vb[1] + vb[3]
        keep = f'M{x0} {gl:.2f}H{x1}V{ybot}H{x0}Z'
        if fc['hide'] == 'rect':
            keep += (f'M{x0} {ytop}H{x1}V{fy}H{x0}Z M{x0} {fy}H{fx}V{gl:.2f}H{x0}Z M{fx + fw} {fy}H{x1}V{gl:.2f}H{fx + fw}Z'
                     f'M{fx} {ytop}H{fx + fw}V{fy}H{fx}Z')
        flt = f' style="filter:saturate({1 - DESAT:.2f})"' if DESAT else ''
        defs += f'<clipPath id="{pre}below"><path d="{keep}"/></clipPath>'
        body = (f'<image href="cover/facades/{svg[:-4]}.webp" x="{fx}" y="{fy}" width="{fw}" height="{fh}" preserveAspectRatio="none"{flt}/>'
                f'<g clip-path="url(#{pre}below)">{body}</g>')
        ftop = fy + dy
    parts.append((defs, f'<g transform="translate({dx:.1f} {dy:.1f})">{body}</g>'))
    left = min(left, vb[0] + dx); right = max(right, vb[0] + vb[2] + dx)
    segs.append([NAMES[i], round(g0 + dx, 1), round(g1 + dx, 1), round((G - (vb[1] + dy))/M, 1)])   # height above the street in metres, margin included
    x = g1 + dx; top = min(top, vb[1] + dy, ftop if ftop is not None else top); bot = max(bot, vb[1] + vb[3] + dy)
# a closing street so the strip loops: the last cut is followed by one more gap before the first
parts.append(('', '\n'.join(gap(x))))
world = [segs[0][1], x + GAP]
# one scale bar for the whole strip
sb = Sheet(0, G); sb.el = []
import style; style.STRIP = False
sb.x0 = 40
if os.environ.get('APP') != '1': sb.scalebar(0, -2.3)
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{left:.0f} {top} {right - left:.0f} {bot - top + 30}" width="{right - left:.0f}" height="{bot - top + 30:.0f}">'
       f'<defs>{"".join(d for d, _ in parts)}</defs>\n' + '\n'.join(b for _, b in parts) + '\n' + '\n'.join(sb.el) + '</svg>')
open(HERE + '/build/ramla_section_strip.svg', 'w').write(svg)
json.dump({'ground': G, 'left': left, 'top': top, 'world': world, 'segs': segs, 'M': M}, open(HERE + '/build/strip_meta.json', 'w'), ensure_ascii=False)
print('strip width m', round(x/M, 1))
