# The section above the street as whole street fronts: both sides of HaHagana - Dani Mas - Herzl - Yitzhak Sadeh - the railway station.
# On a north side the left end is west, on a south side it is east, so the two sides join into one loop without mirroring any picture.
# The underground drawings of the photo-by-photo section are kept: each moves, once, under the front nearest to its real place.
# It always starts from the strip of commit BASE, so it can be run again.
# Usage: python3 tools/streets/embed_fronts.py
import hashlib, json, math, os, re, struct, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = '1c96d3b'
M = 40; G = 520; GAP = 3.0                                            # units per metre; ground line; metres between two fronts
# left to right on the screen: file, name on the page, pixels per metre (estimated from storeys, doors and the White Tower, 30 m)
FRONTS = [
    ('hagana-north', 'רחוב ההגנה, צד צפוני', 6.8),
    (None, 'שדרות הרצל, ליד מצודת טיגארט', 64),                       # no picture of this part: an empty stretch, 64 m wide, positions in metres
    ('herzl-north', 'רחוב הרצל, צד צפוני', 14.5),
    ('sadeh-north-west', 'רחוב יצחק שדה, צד צפון־מערבי', 11),
    ('station', 'תחנת הרכבת רמלה', 55),
    ('sadeh-south-east', 'רחוב יצחק שדה, צד דרום־מזרחי', 13.5),
    ('herzl-south', 'רחוב הרצל, הכניסה לשוק', 12.5),
    ('dani-mas', 'רחוב דני מס, המגדל הלבן', 7),
    ('hagana-south', 'רחוב ההגנה, ליד בריכת הקשתות', 6.4)]
START = ('hagana-south', 1040)                                        # the page opens here: front, pixel in its picture
# the underground: x of the sheet in BASE -> (left, right) of its drawing there, front, pixel of its middle in that front's picture
FINDS = {
    '1381.6': ((1426, 2358), 'hagana-south', '1575'),                 # the Pool of the Arches, by its point on the map (its later finds are drawn to its right)
    '11416.0': ((11416, 12260), 'herzl-north', 170),                  # Herzl 79
    '12005.8': ((12006, 12806), 'herzl-north', 1080),                 # St Joseph
    '20504.4': ((20504, 21804), 'herzl-north', 1750),                 # the museum
    '12599.2': ((12461, 13617), 'herzl-south', 190),                  # the market
    '15593.6': ((15594, 16914), 'herzl-south', 640),                  # the Great Mosque
    '17057.6': ((17058, 17466), 'herzl-south', 950),
    '14301.6': ((14302, 14630), 'herzl-south', 1120),                 # the minaret
    '14549.6': ((14550, 15014), 'herzl-south', 1300),
    '14933.6': ((14914, 15594), 'herzl-south', 1550),
    '5838.4': ((5818, 6578), 'sadeh-south-east', 1150),               # places whose position is not documented
    '25090.8': ((25091, 25851), 'sadeh-south-east', 1440),
    '25758.8': ((25759, 26879), 'sadeh-south-east', 1790),
    '25490.8': ((26171, 27451), 'station', 1000)}                     # the metro station: its box
OLD = {'-1616.0'}                                                     # the single White Mosque cistern: replaced by the three of the map (WATER)
# The map: along each front, street-map pixels (zoom 18, counted from tile TILE) -> pixels of the picture. Read off corners, buildings and the tower.
# The point is measured along the axis of the street, (dx, dy) on the map.
TILE = {'hagana-south': (156462, 106512), 'dani-mas': (156459, 106516), 'sadeh-north-west': (156466, 106515)}
AXIS = {'hagana-south': (1, 0), 'dani-mas': (1, 0), 'sadeh-north-west': (.7071, -.7071)}
ANCHORS = {
    'hagana-south': [(308, 1843), (453, 1402), (502, 1268), (535, 1218), (655, 825), (692, 728), (706, 675)],   # corner of Herzl ... the garden ... Trumpeldor
    'dani-mas': [(350, 1900), (430, 1608), (598, 957), (692, 640), (865, 0)],                                    # the kiosk, the White Tower, two buildings, the roundabout
    'sadeh-north-west': [(21.2, 1335), (183.8, 1955)]}                                                           # HaAtzel, Shpinoza
# The water finds of data/archaeology-types.geojson that lie along the fronts. Sizes and depths in metres.
# id, front, place (None: by the map; a number: metres in the empty stretch; 'e14': metres east of the map point), title, note, width, depth or None,
# picture, card: None = the picture fills the true outline, (width, height, shift) = the find is too small to show one, so it stands enlarged below it
WATER = [
    ('25732', None, 7.5, 'בור מים, רחוב גולומב', 'לפחות 2.5 מ׳ · לא נחפר עד הסוף', 2, 2.5, 'golomb-cistern', (12, 10.5, 0)),
    ('25064', None, 22.5, 'בריכה ובור, דוד מרכוס', 'הבריכה: לפחות 0.8 מ׳', 2, .8, 'marcus-pool', (14, 10.5, 0)),
    ('1810', None, 38.5, 'בור מים בהרצל (א)', 'עומק לא ידוע', 2, None, 'herzl-cistern-1', (14, 10.5, 0)),
    ('1810', None, 54.5, 'בור מים בהרצל (ב)', 'עומק לא ידוע', 2, None, 'herzl-cistern-2', (14, 10.5, 0)),
    ('25765', 'sadeh-north-west', None, 'בור מים, יצחק שדה 15', 'עומק לא ידוע · הבור לא צולם. בצילום: · קשת מאותה חפירה', 2, None, 'sadeh-courtyard', (14, 10.5, 0)),
    ('26032', 'dani-mas', None, 'מאגר מים, רחוב דני מס', 'עומק כ־7 מ׳', 24.5, 7, 'dani-mas-reservoir', None),
    ('wm-east', 'dani-mas', None, 'המסגד הלבן, המאגר המזרחי', 'עומק כ־8 מ׳', 25, 8, None, None),
    ('wm-south', 'dani-mas', None, 'המסגד הלבן, המאגר הדרומי', 'עומק כ־8 מ׳ · לא ידוע איזה מהמאגרים צולם', 38, 8, 'white-mosque-cisterns', None),
    ('wm-west', 'dani-mas', None, 'המסגד הלבן, המאגר המערבי', 'עומק כ־8 מ׳', 25, 8, None, None),
    ('25741', 'hagana-south', 'e14', 'בור מים ליד הבריכה', 'לפחות 1.6 מ׳', 3, 1.6, 'arches-yard-cistern', (14, 10.5, -7.5)),
    ('1575', 'hagana-south', None, 'בריכת הקשתות', 'עומק כ־8 מ׳', 0, 9.9, None, None)]                  # drawn by its sheet: only the name and the point
IAA = 'https://hadashot.iaa.org.il/report_detail.aspx?id='
WATER_CREDITS = {
    'dani-mas': [('מאגר דני מס: ט׳ רוגובסקי, רשות העתיקות', IAA + '26032&mag_id=133')],
    'hagana-south': [('הבור ליד הבריכה: אסף פרץ, רשות העתיקות', IAA + '25741&mag_id=128')],
    'sadeh-north-west': [('צילום: אסף פרץ, רשות העתיקות', IAA + '25765&mag_id=128')],
    None: [('גולומב: אסף פרץ, רשות העתיקות', IAA + '25732&mag_id=128'),
           ('דוד מרכוס: רון טואג ואחרים, רשות העתיקות', IAA + '25064&mag_id=124'),
           ('הרצל: צ׳ שגיב, רשות העתיקות', IAA + '1810&mag_id=118')]}
DISTRICT = ((25511, 31511), 'station', 1000)                          # the planned district (pink), above the ground

def size(path):
    b = open(path, 'rb').read(40); kind = b[12:16]
    if kind == b'VP8X': return 1 + int.from_bytes(b[24:27], 'little'), 1 + int.from_bytes(b[27:30], 'little')
    if kind == b'VP8L': n = int.from_bytes(b[21:25], 'little'); return 1 + (n & 0x3fff), 1 + (n >> 14 & 0x3fff)
    return tuple(v & 0x3fff for v in struct.unpack('<HH', b[26:30]))

def children(t):                                                      # the top elements of a piece of SVG, as strings
    out = []; d = 0; a = 0
    for m in re.finditer(r'<(/?)([A-Za-z]+)\b[^>]*?(/?)>', t):
        if m.group(1): d -= 1
        else:
            if d == 0: a = m.start()
            if not m.group(3): d += 1
        if d == 0: out.append(t[a:m.end()])
    return out

src = subprocess.run(['git', '-C', ROOT, 'show', BASE + ':cover/section.js'], capture_output=True, check=True).stdout.decode('utf8')
L = src.split('\n'); S = json.loads(L[1][len('const SECTION='):-1])
defs, body, css = [json.loads(L[i][L[i].index('=') + 1:-1]) for i in (2, 3, 4)]
s, x0 = S['s'], S['x0']; U = lambda x: round((x - x0)*s, 1)

POINTS = {f['properties']['id']: f['geometry']['coordinates'] for f in json.load(open(ROOT + '/data/archaeology-types.geojson', encoding='utf8'))['features']}
PPM = {f: p for f, _, p in FRONTS}
def along(f, id):                                                     # a point of the map -> pixel in the picture of front f
    lon, lat = POINTS[id]; n = 2**18; tx, ty = TILE[f]; ax, ay = AXIS[f]
    q = ((lon + 180)/360*n - tx)*256*ax + ((1 - math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n - ty)*256*ay
    A = ANCHORS[f]
    i = max(0, min(len(A) - 2, sum(q > a[0] for a in A) - 1)); (a, pa), (b, pb) = A[i], A[i + 1]
    return pa + (q - a)*(pb - pa)/(b - a)

at = {}; segs = []; imgs = []; x = float(x0)
for f, name, ppm in FRONTS:
    if f is None:                                                     # the stretch without a picture
        at[f] = (x, M); segs.append([name, U(x), U(x + ppm*M), 0]); x += ppm*M + GAP*M; continue
    w, h = size(f'{ROOT}/cover/fronts/{f}.webp'); k = M/ppm; at[f] = (x, k)
    imgs.append(f'<image class="photo" href="cover/fronts/{f}.webp" x="{x:.1f}" y="{G - h*k:.1f}" width="{w*k:.1f}" height="{h*k:.1f}" preserveAspectRatio="none"/>')
    segs.append([name, U(x), U(x + w*k), round(h/ppm, 1)]); x += w*k + GAP*M
WORLD = x - x0

i = body.index('<g id="ps_photos">'); under, over = body[:i], body[i:]
head = re.match(r'\s*<g\b[^>]*>', under).group(0); sheets = {}; key = None
for el in children(under[len(head):under.rindex('</g>')]):
    m = re.search(r'<g transform="translate\(([-\d.]+) ', el)
    # a photograph stands after the drawing it belongs to; the clip of the cisterns stands before it
    if el.startswith('<clipPath id="st_cistern"'): key = '-1616.0'
    elif m and (m.group(1) in FINDS or m.group(1) in OLD): key = m.group(1)
    sheets.setdefault(key, []).append(el)
assert set(sheets) == set(FINDS) | OLD, set(sheets) ^ set(FINDS)
moved = []; spans = []; shift = lambda span, f, px: at[f][0] + (along(f, px) if isinstance(px, str) else px)*at[f][1] - sum(span)/2
for key, ((a, b), f, px) in FINDS.items():
    dx = shift((a, b), f, px); spans.append((a + dx, b + dx, key))
    moved.append(f'<g transform="translate({dx:.1f} 0)">{"".join(sheets[key])}</g>')
spans.sort()
for p, q in zip(spans, spans[1:]):
    if p[1] > q[0]: print('OVERLAP', p, q)
# the water finds: true outline at its depth, picture, name; a blue point on the street line, the color of the map layer
BLUE = '#2F6DA8'; dots = []; line = lambda dash: f'stroke="#3a2e26" stroke-width="1.6" vector-effect="non-scaling-stroke"{" stroke-dasharray=" + chr(34) + "7 5" + chr(34) if dash else ""}'
def text(x, y, t, size, weight): return f'<text x="{x:.1f}" y="{y:.1f}" direction="rtl" text-anchor="middle" font-size="{size}" font-weight="{weight}" fill="#000" paint-order="stroke" stroke="#fff" stroke-width="11" stroke-linejoin="round">{t}</text>'
def picture(n, x, y, w, h): return f'<g class="find-photo"><image href="cover/underground/{n}.webp" x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" preserveAspectRatio="xMidYMid slice"/><rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="none" {line(False)}/></g>'
for id, f, place, title, note, w, d, pic, card in WATER:
    X, k = at[f]
    if isinstance(place, (int, float)): c = X + place*k
    else: c = X + along(f, id)*k - (float(place[1:])*M if place else 0)   # on a south side east is to the left
    top = G + .4*M; w *= M; bottom = G + (d or 2.4)*M; g = ''
    dots.append(f'<circle class="water-point" cx="{c:.1f}" cy="{G - 24}" r="24" fill="{BLUE}" stroke="#fff" stroke-width="6"/>')
    if card:                                                          # small: its true size, a line, and the picture enlarged below
        cw, ch, dx = card[0]*M, card[1]*M, card[2]*M; y = G + 4.2*M; cc = c + dx
        g += f'<path d="M{c - w/2:.1f} {bottom:.1f}V{top:.1f}H{c + w/2:.1f}V{bottom:.1f}" fill="#f3eee6" {line(d is None)}/><path d="M{c - w/2:.1f} {bottom:.1f}H{c + w/2:.1f}" fill="none" {line(True)}/>'
        g += f'<path d="M{c:.1f} {bottom:.1f}L{max(cc - cw/2, min(cc + cw/2, c)):.1f} {y:.1f}" fill="none" stroke="{BLUE}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>' + picture(pic, cc - cw/2, y, cw, ch)
        spans.append((cc - cw/2, cc + cw/2, title)); y += ch
    elif w:
        cc = c; y = bottom; spans.append((c - w/2, c + w/2, title))
        g += picture(pic, c - w/2, top, w, bottom - top) if pic else f'<rect x="{c - w/2:.1f}" y="{top:.1f}" width="{w:.1f}" height="{bottom - top:.1f}" fill="#f3eee6" {line(True)}/>' + text(c, (top + bottom)/2 + 12, 'אין צילום', 52, 400)
    else: cc = c; y = bottom
    lines = note.split(' · ')
    g += text(cc, y + 60, title, 52, 700) + ''.join(text(cc, y + 116 + 50*i, n, 44, 400) for i, n in enumerate(lines))
    moved.append(f'<g class="water-find">{g}</g>')
    print(f'{id:9} {title:28} pixel {(c - X)/k:6.0f}  screen {U(c):8.1f}')
spans.sort()
for p, q in zip(spans, spans[1:]):
    if p[1] > q[0] and (p[2] in dict((w[3], 1) for w in WATER) or q[2] in dict((w[3], 1) for w in WATER)): print('WATER OVERLAP', p, q)
fut = next(e for e in children(over[len('<g id="ps_photos">'):over.rindex('</g>')]) if 'ps_fut_above' in e[:200])
over = f'<g id="ps_photos"><g transform="translate({shift(*DISTRICT):.1f} 0)">{fut}</g>' + ''.join(imgs) + text(at[None][0] + 32*M, G - 90, 'אין צילום של הקטע הזה', 60, 400) + ''.join(dots) + '</g>'
defs = re.sub(r'(<clipPath id="ps_below">\s*<rect[^>]*? width=")([\d.]+)"', lambda q: f'{q.group(1)}{max(float(q.group(2)), WORLD + 400):.0f}"', defs)

names = {f: n for f, n, _ in FRONTS}
S.update(segs=segs, w=round(WORLD*s, 3), start=U(at[START[0]][0] + START[1]*at[START[0]][1]),
         credits={names[f]: [c for c in S['credits']['המגדל הלבן'] if f == 'dani-mas' and c[0].startswith('בורות המים')] + [list(c) for c in cs] for f, cs in WATER_CREDITS.items()})
note = '// Generated by tools/streets/embed_fronts.py. Do not edit by hand.'
out = note + '\nconst SECTION=' + json.dumps(S, ensure_ascii=False) + ';\n' + ''.join(f'SECTION.{k}={json.dumps(v, ensure_ascii=False)};\n' for k, v in (('defs', defs), ('body', head + ''.join(moved) + '</g>' + over), ('css', css)))
open(ROOT + '/cover/section.js', 'w', encoding='utf8', newline='\n').write(out)
h = hashlib.md5(b''.join(open(f'{ROOT}/cover/{f}', 'rb').read() for f in ('lab.css', 'section.js', 'lab.js'))).hexdigest()[:8]
p = ROOT + '/cut.html'; t = open(p, encoding='utf8').read(); open(p, 'w', encoding='utf8', newline='\n').write(re.sub(r'\?v=\w+', '?v=' + h, t))
print('world', round(WORLD/M), 'm; version', h)
for q in segs: print(q)
