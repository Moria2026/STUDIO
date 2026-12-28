# The section above the street as whole street fronts: both sides of HaHagana - Dani Mas - Herzl - Yitzhak Sadeh - the railway station.
# On a north side the left end is west, on a south side it is east, so the two sides join into one loop without mirroring any picture.
# The underground drawings of the photo-by-photo section are kept: each moves, once, under the front nearest to its real place.
# It always starts from the strip of commit BASE, so it can be run again.
# Usage: python3 tools/streets/embed_fronts.py
import hashlib, json, os, re, struct, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = '1c96d3b'
M = 40; G = 520; GAP = 3.0                                            # units per metre; ground line; metres between two fronts
# left to right on the screen: file, name on the page, pixels per metre (estimated from storeys, doors and the White Tower, 30 m)
FRONTS = [
    ('hagana-north', 'רחוב ההגנה, צד צפוני', 6.8),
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
    '-1616.0': ((20, 980), 'dani-mas', 1450),                         # the White Mosque cisterns, beside the tower
    '1381.6': ((1342, 3092), 'hagana-south', 1075),                   # the Pool of the Arches, under the garden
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

at = {}; segs = []; imgs = []; x = float(x0)
for f, name, ppm in FRONTS:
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
    elif m and m.group(1) in FINDS: key = m.group(1)
    sheets.setdefault(key, []).append(el)
assert set(sheets) == set(FINDS), set(sheets) ^ set(FINDS)
moved = []; spans = []; shift = lambda span, f, px: at[f][0] + px*at[f][1] - sum(span)/2
for key, ((a, b), f, px) in FINDS.items():
    dx = shift((a, b), f, px); spans.append((a + dx, b + dx, key))
    moved.append(f'<g transform="translate({dx:.1f} 0)">{"".join(sheets[key])}</g>')
spans.sort()
for p, q in zip(spans, spans[1:]):
    if p[1] > q[0]: print('OVERLAP', p, q)
fut = next(e for e in children(over[len('<g id="ps_photos">'):over.rindex('</g>')]) if 'ps_fut_above' in e[:200])
over = f'<g id="ps_photos"><g transform="translate({shift(*DISTRICT):.1f} 0)">{fut}</g>' + ''.join(imgs) + '</g>'
defs = re.sub(r'(<clipPath id="ps_below">\s*<rect[^>]*? width=")([\d.]+)"', lambda q: f'{q.group(1)}{max(float(q.group(2)), WORLD + 400):.0f}"', defs)

names = {f: n for f, n, _ in FRONTS}
S.update(segs=segs, w=round(WORLD*s, 3), start=U(at[START[0]][0] + START[1]*at[START[0]][1]),
         credits={names['dani-mas']: [c for c in S['credits']['המגדל הלבן'] if c[0].startswith('בורות המים')]})
note = '// Generated by tools/streets/embed_fronts.py. Do not edit by hand.'
out = note + '\nconst SECTION=' + json.dumps(S, ensure_ascii=False) + ';\n' + ''.join(f'SECTION.{k}={json.dumps(v, ensure_ascii=False)};\n' for k, v in (('defs', defs), ('body', head + ''.join(moved) + '</g>' + over), ('css', css)))
open(ROOT + '/cover/section.js', 'w', encoding='utf8', newline='\n').write(out)
h = hashlib.md5(b''.join(open(f'{ROOT}/cover/{f}', 'rb').read() for f in ('lab.css', 'section.js', 'lab.js'))).hexdigest()[:8]
p = ROOT + '/cut.html'; t = open(p, encoding='utf8').read(); open(p, 'w', encoding='utf8', newline='\n').write(re.sub(r'\?v=\w+', '?v=' + h, t))
print('world', round(WORLD/M), 'm; version', h)
for q in segs: print(q)
