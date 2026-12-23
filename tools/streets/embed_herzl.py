# Pilot of the real-street section: puts the Herzl stretch (herzl_north.py) into cover/section.js in place of the two
# separate buildings that stood there, and moves everything east of it along. The underground drawings move with their places.
# It always starts from the strip of the branch cut-photo-facades-v2, so it can be run again.
# Usage: python embed_herzl.py
import hashlib, json, os, re, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
src = subprocess.run(['git', '-C', ROOT, 'show', 'origin/cut-photo-facades-v2:cover/section.js'], capture_output=True, check=True).stdout.decode('utf8')
L = src.split('\n'); S = json.loads(L[1][len('const SECTION='):-1])
defs, body, css = [json.loads(L[i][L[i].index('=') + 1:-1]) for i in (2, 3, 4)]
M = 40; G = 520; CUT = 9340; FROM, TO = 78.0, 198.0                   # units per metre; the cut in the old strip; metres along Herzl
OLD_END = 11340; NEW = (TO - FROM)*M; SHIFT = NEW - (OLD_END - CUT)
parts = json.load(open(HERE + '/build/herzl_north.json', encoding='utf8'))
X = lambda m: CUT + (m - FROM)*M
no_licence = {'white-tower', 'church', 'clock', 'karaite', 'old-rail'}  # pictures whose licence is not known: left out
replaced = {'herzl-mandate', 'st-joseph'}

# the underground sheets: each group keeps its drawing and moves by its place
def sheet(m):
    x = float(m.group(1))
    if x == 9372: x = X(101.3) - 36                                   # under no. 79
    elif x == 10496: x = X(174.5) - 410                               # under the St Joseph gate
    elif x > 10496: x += SHIFT
    return f'<g transform="translate({x:.1f} {m.group(2)})"'
i = body.index('<g id="ps_photos">'); under, over = body[:i], body[i:]
under, n = re.subn(r'<g transform="translate\(([-\d.]+) ([-\d.]+)\)"', sheet, under); assert n == 18 or n > 18, n
# the old photos
def image(m):
    t = m.group(0); name = re.search(r'facades/([\w-]+)\.webp', t).group(1)
    if name.startswith('fill-') or name in no_licence | replaced: return ''
    return re.sub(r' x="([-\d.]+)"', lambda q: f' x="{float(q.group(1)) + (SHIFT if float(q.group(1)) > OLD_END else 0):.1f}"', t, count=1)
over = re.sub(r'<image\b[^>]*>', image, over)
over = re.sub(r'(<g transform="translate\()([\d.]+)( [-\d.]+\)" clip-path="url\(#ps_fut_above\)")', lambda q: f'{q.group(1)}{float(q.group(2)) + SHIFT:.0f}{q.group(3)}', over)
# the faint skyline: west part, a middle piece borrowed from further west, and the east part moved along
sky = re.search(r'<g id="ps_skyline">(.*?)</g>', over, re.S)
far = lambda cid, x0, x1, dx: (f'<clipPath id="{cid}"><rect x="{x0}" y="-3000" width="{x1 - x0}" height="4000"/></clipPath>', f'<g clip-path="url(#{cid})"><use href="#st_far" x="{dx}"/></g>')
bits = [far('st_a', -400, CUT, 0), far('st_b', CUT, OLD_END + SHIFT, 3000), far('st_c', OLD_END + SHIFT, 40000, SHIFT)]
defs += '<g id="st_far">' + sky.group(1) + '</g>' + ''.join(b[0] for b in bits)
over = over.replace(sky.group(0), '<g id="ps_skyline">' + ''.join(b[1] for b in bits) + '</g>')
# the street itself
street = ''.join(f'<image class="photo" href="{p["file"]}" x="{X(p["x"]):.1f}" y="{G - p["h"]*M:.1f}" width="{p["w"]*M:.1f}" height="{p["h"]*M:.1f}" preserveAspectRatio="none"/>' for p in parts)
over = over.replace('</g>', '</g>', 1); k = over.rindex('</g>'); over = over[:k] + '<g id="st_herzl">' + street + '</g>' + over[k:]
defs = re.sub(r'(<clipPath id="ps_below">\s*<rect[^>]*? width=")([\d.]+)"', lambda q: f'{q.group(1)}{float(q.group(2)) + SHIFT:.0f}"', defs)
# the gaps: facades from other photos of Moria's first, then a wall with trees behind it (pieces.py). Drawn behind the photos of the places
P = json.load(open(HERE + '/build/pieces.json', encoding='utf8')); fill = []
P['grove'] = dict(file='cover/facades/street-park.webp', w=1909.6/M, h=16.5)
def put(name, x, lift=0, flip=False, k=1):
    p = P[name]; w, h = p['w']*M*k, p['h']*M*k
    t = f' transform="translate({2*x + w:.1f} 0) scale(-1 1)"' if flip else ''
    fill.append(f'<image class="photo" href="{p["file"]}" x="{x:.1f}" y="{G - h - lift*M:.1f}" width="{w:.1f}" height="{h:.1f}" preserveAspectRatio="none"{t}/>')
def walls(a, b, k=0):
    x = a
    while x < b: n = f'old-wall-{k % 3 + 1}'; put(n, x); x += P[n]['w']*M - 40; k += 1
def trees(*at):
    for n, x, f, *k in at: put(f'tree-{n}', x, .4, f, *k)                      # .4 m up: their feet are behind the wall
trees((2, -60, 1, 1.1)); put('grove', 260, 0, True); trees((1, 2060, 1, 1.05)); walls(0, 2800)
trees((2, 3040, 0), (1, 3760, 0), (3, 4230, 1)); walls(3030, 4400, 1); put('hashomer-20', 2806)
trees((2, 6900, 1), (3, 7330, 0), (1, 7500, 1)); put('church-wall', 6330, 1.5); walls(6310, 7790)
trees((1, 8620, 0)); walls(8640, 9050, 2); put('small-house', 8390); put('old-wall-2', 9396); put('stone-building', 9046)
put('yard-gate', X(118.7)); put('side-street', X(140.45))
trees((3, 14270, 0)); walls(14270, 14480, 1); put('herzl-shops', 13974)
put('low-houses', 15128)
trees((1, 15790, 1)); walls(15790, 16200, 1)
trees((2, 16556, 0)); walls(16530, 16960)
put('solomon-5', 18126); put('arched-windows', 19090)
trees((1, 19760, 0)); walls(19790, 20190, 2)
trees((1, 21060, 1), (2, 21440, 0)); walls(21080, 21790, 2)
trees((3, 23060, 0)); walls(23000, 23210, 1); put('stair-tower', 22566)
trees((3, 23860, 1)); walls(23820, 24120, 1)
trees((2, 27760, 0, 1.2), (1, 28060, 0, .85), (3, 28400, 0, 1.15), (2, 28520, 1, .9), (1, 28800, 1, 1.15), (3, 29230, 1, .9), (1, 29330, 0, .95)); put('grove', 29620)
trees((1, 31430, 1, 1.2), (3, 31880, 0, 1.2), (2, 32010, 0, 1.0), (1, 32300, 0, .9), (2, 32620, 1, 1.25), (3, 33010, 1, .9), (1, 33120, 1, 1.1)); walls(27780, 33600)
k = over.index('<image class="photo" href="cover/facades/ramla-museum'); over = over[:k] + '<g id="st_fill">' + ''.join(fill) + '</g>' + over[k:]
# the places
s, x0 = S['s'], S['x0']; U = lambda x: round((x - x0)*s, 1); d = SHIFT*s; segs = []
renamed = {'המגדל הלבן וחצר המסגד הלבן': 'חצר המסגד הלבן, שחזור', 'כנסיית ניקודמוס': 'סביבת כנסיית ניקודמוס', 'הכנסייה עם מגדל השעון': 'סביבת הכנסייה עם מגדל השעון',
           'המרכז הקראי': 'סביבת המרכז הקראי, שחזור', 'תחנת הרכבת העות׳מאנית': 'סביבת התחנה העות׳מאנית, שחזור'}   # the landmark itself has no licensed photo yet
for name, a, b, h in S['segs']:
    if 'המנדט' in name:
        segs += [['רחוב הרצל 77–79, מבט לצפון', U(X(80)), U(X(118.6)), 10.4], ['רחוב הרצל, בית משוחזר', U(X(125)), U(X(140.6)), 8.3]]
    elif 'סן ז' in name: segs.append(['רחוב הרצל 83, מנזר סן ז׳וזף', U(X(156)), U(X(194)), 5.5])
    else: segs.append([renamed.get(name, name), round(a + (d if a > U(OLD_END) - 1 else 0), 1), round(b + (d if a > U(OLD_END) - 1 else 0), 1), h])
S['segs'] = segs; S['w'] = round(S['w'] + d, 3); S['start'] = U(X(101))
out = L[0] + '\nconst SECTION=' + json.dumps(S, ensure_ascii=False) + ';\n' + ''.join(f'SECTION.{k}={json.dumps(v, ensure_ascii=False)};\n' for k, v in (('defs', defs), ('body', under + over), ('css', css)))
open(ROOT + '/cover/section.js', 'w', encoding='utf8', newline='\n').write(out)
p = ROOT + '/cover/lab.js'; t = open(p, encoding='utf8').read()
t = t.replace("let center=segMid('שער השוק')", "let center=SECTION.start??segMid('שער השוק')")
open(p, 'w', encoding='utf8', newline='\n').write(t)
h = hashlib.md5(b''.join(open(f'{ROOT}/cover/{f}', 'rb').read().replace(b'\r\n', b'\n') for f in ('lab.css', 'section.js', 'lab.js'))).hexdigest()[:8]
p = ROOT + '/cut.html'; t = open(p, encoding='utf8').read(); open(p, 'w', encoding='utf8', newline='\n').write(re.sub(r'\?v=\w+', '?v=' + h, t))
used = set(re.findall(r'cover/(?:facades|streets)/[\w-]+\.webp', out)); print('shift', SHIFT/M, 'm; world', S['w'], '; version', h)
print('missing files:', [u for u in used if not os.path.exists(f'{ROOT}/{u}')])
for q in segs: print(q)
