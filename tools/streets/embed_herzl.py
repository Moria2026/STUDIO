# The real-street section: stands the real fronts (pieces.py, herzl_north.py and the photos of the branch cut-photo-facades-v2)
# side by side, street after street, and moves the underground drawings with their places. Nothing invented fills the openings.
# It always starts from the strip of cut-photo-facades-v2, so it can be run again.
# Usage: python embed_herzl.py
import hashlib, json, os, re, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
src = subprocess.run(['git', '-C', ROOT, 'show', 'origin/cut-photo-facades-v2:cover/section.js'], capture_output=True, check=True).stdout.decode('utf8')
L = src.split('\n'); S = json.loads(L[1][len('const SECTION='):-1])
defs, body, css = [json.loads(L[i][L[i].index('=') + 1:-1]) for i in (2, 3, 4)]
M = 40; G = 520; GAP = 3.0                                           # units per metre; ground line; metres between two streets
P = json.load(open(HERE + '/build/pieces.json', encoding='utf8')); P.update({'herzl-' + p['file'].split('-')[-1][:-5]: p for p in json.load(open(HERE + '/build/herzl_north.json', encoding='utf8'))})
P['white-tower'] = json.load(open(HERE + '/build/white_tower.json', encoding='utf8'))
i = body.index('<g id="ps_photos">'); under, over = body[:i], body[i:]
old = {}                                                              # the photos of the old strip: name -> x, w, h, file
for t in re.findall(r'<image\b[^>]*>', over):
    q = dict(re.findall(r'([\w-]+)="([^"]*)"', t)); n = q['href'].split('/')[-1][:-5]; old[n] = float(q['x'])
    P.setdefault(n, dict(file=q['href'], w=float(q['width'])/M, h=(G - float(q['y']))/M))
# the streets, west to east. Neighbours inside a street were photographed one after the other on the same walk.
# (piece, metres of real opening before it); 'space' is a place with no picture: it stays open and says so
STREETS = [
    ('המגדל הלבן', [('space:8', 0), ('white-tower', 0), ('space:7.1', 0)]),
    ('רחוב השומר, ליד בריכת הקשתות', [('hashomer-20', 0), ('space:27.5', 0), ('hashomer-new', 0), ('stone-building', .3), ('clalit', .5), ('ruin', 0)]),
    ('קיר הכנסייה ואולם התעשייה ההרוס', [('church-wall', 0), ('industrial-hall', .5)]),
    ('רחוב בלפור והכנסייה האנגליקנית', [('corner-building', 0), ('anglican', 0), ('small-house', .3)]),
    ('שדרות הרצל', [('herzl-works', 0)]),
    ('רחוב הרצל 77–79, מבט לצפון', [('herzl-77', 0), ('herzl-79', None)]),
    ('רחוב הרצל 83, מנזר סן ז׳וזף', [('herzl-83', 0)]),
    ('שער השוק', [('market', 0), ('shops-a', .3), ('shops-b', 0)]),
    ('הצריח ליד השוק ובית האבן', [('minaret', 0), ('ottoman-house', .3), ('domed-ottoman', .3)]),
    ('רחוב שלמה המלך, המסגד הגדול', [('great-mosque', 0), ('mosque-side', 0), ('mosque-gate', 0), ('black-gate', 0), ('stone-wall', 0), ('street-park', 0), ('solomon-5', 0)]),
    ('מוזיאון רמלה וקריית הממשלה', [('ramla-museum', 0), ('government', .5), ('herzl-shops', .3)]),
    ('בתי האבן הישנים', [('low-houses', 0), ('arched-windows', 0), ('stair-tower', 0), ('arch-house', 0), ('old-new-houses', .2)]),
    ('תחנת רמלה מרכז והבינוי סביבה', [('ramla-station', 0), ('space:46', 0)])]
s, x0 = S['s'], S['x0']; U = lambda x: round((x - x0)*s, 1); at = {}; segs = []; imgs = []; x = float(x0)
for name, row in STREETS:
    a = x; top = 0
    for piece, gap in row:
        if piece.startswith('space:'): at.setdefault(piece, x); x += float(piece[6:])*M; continue
        p = P[piece]; x += (P['herzl-79']['x'] - P['herzl-77']['x'] - P['herzl-77']['w'] if gap is None else gap)*M      # nos. 77 and 79 keep their true distance
        at[piece] = x; top = max(top, p['h']); lift = 0
        imgs.append(f'<image class="photo" href="{p["file"]}" x="{x:.1f}" y="{G - p["h"]*M:.1f}" width="{p["w"]*M:.1f}" height="{p["h"]*M:.1f}" preserveAspectRatio="none"/>'); x += p['w']*M
    segs.append([name, U(a), U(x), round(top or 29.5, 1)]); x += GAP*M
END = x
# the underground: every drawing moves with the photo that stood above it. Those of places without a picture wait in the old branch
groups = [(m.start(), float(m.group(1)), m.group(2)) for m in re.finditer(r'<g transform="translate\(([-\d.]+) ([-\d.]+)\)"', under)]
def block(k):
    j = k; d = 0
    for m in re.compile(r'<g\b|</g>').finditer(under, k):
        d += 1 if m.group(0) != '</g>' else -1
        if d == 0: return under[k:m.end()]
above = {-76: 'mosque', 4380: 'pool', 7732: 'industrial-hall', 9372: 'herzl-79', 10496: 'herzl-83'}
for n in ('market', 'minaret', 'ottoman-house', 'great-mosque', 'domed-ottoman', 'mosque-gate', 'ramla-museum', 'old-new-houses', 'arch-house', 'ramla-station'):
    g = min((g for g in groups if g[1] <= old[n] + 130), key=lambda g: old[n] - g[1] if g[1] <= old[n] + 130 else 1e9); above[g[1]] = n
print('sheets', above)
PV = open(HERE + '/pool-of-arches_section.svg', encoding='utf8').read()      # from pool_drawing.py
pv_defs = re.sub(r'id="([^"]+)"', r'id="s1_\1"', re.search(r'<defs>(.*?)</defs>', PV, re.S).group(1))
pv_body = re.sub(r'url\(#([^)]+)\)', r'url(#s1_\1)', re.sub(r'<text\b.*?</text>', '', PV.split('</defs>', 1)[1].rsplit('</svg>', 1)[0], flags=re.S))
pv_body = re.sub(r'(\d+\.\d{2,})', lambda q: f'{float(q.group(1)):.1f}', pv_body)
pv_body = re.sub(r'<path [^>]*fill="#e3d9cc"[^>]*/>', '', pv_body)           # no soil fill around the pool: its photo stands in the ground like the other finds
POOL = lambda nx: f'<g transform="translate({nx:.1f} {G - float(re.search(r'data-ground="([^"]+)"', PV).group(1)):.1f})">{pv_body}</g>'
defs = re.sub(r'<clipPath id="s1_wallface">.*?</clipPath>', lambda q: pv_defs, defs, flags=re.S)
POOL_Y = G - float(re.search(r'data-ground="([^"]+)"', PV).group(1))
# the existing underground of Ramla is shown as photographs set into its real footprint; only the metro stays a drawing
PHOTO = lambda f, x, y, w, h: (f'<g class="find-photo"><image href="cover/underground/{f}.webp" x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" preserveAspectRatio="xMidYMid slice"/>'
                               f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="none" stroke="#3a2e26" stroke-width="2.2" vector-effect="non-scaling-stroke"/></g>')
moved = []; DX = {}
for k, gx, gy in groups:
    n = above.get(gx)
    if not n: continue
    if n == 'mosque': nx = at['space:8'] + 480 - 2040 + gx            # the middle cistern stands in the middle of the open place
    elif n == 'pool': nx = at['space:27.5'] + 40               # the pool lies under a garden at street level: nothing of it stands above the ground
    elif n == 'herzl-79': nx = at[n] - 36
    elif n == 'herzl-83': nx = at[n] + P[n]['w']*M/2 - 410
    else: nx = gx + at[n] - old[n]
    t = re.sub(r'translate\([-\d.]+', f'translate({nx:.1f}', block(k), count=1); DX[n] = nx - gx
    if n == 'mosque': t += PHOTO('white-mosque-cisterns', nx + 1686, -760 + 1306, 780, 236)    # the cut (south) cistern of the sheet, now a photograph
    if n == 'mosque': t = f'<clipPath id="st_cistern"><rect x="{at["space:8"]:.0f}" y="0" width="{24*M}" height="3000"/></clipPath><g clip-path="url(#st_cistern)">{t}</g>'
    if n == 'pool': t = POOL(nx) + PHOTO('pool-of-arches', nx + 44, POOL_Y + 210.23, 932, 377.77)   # her own photo over the drawn masonry; the 2002 finds stay drawn
    moved.append(t)
head = under[:groups[0][0]]; under = head + ''.join(moved) + '</g>'*(head.count('<g') - head.count('</g>'))
future = re.search(r'<g transform="translate\(([\d.]+) ([-\d.]+)\)" clip-path="url\(#ps_fut_above\)"', over); k = future.start(); d = 0
for m in re.compile(r'<g\b|</g>').finditer(over, k):
    d += 1 if m.group(0) != '</g>' else -1
    if d == 0: break
fut = over[k:m.end()].replace(f'translate({future.group(1)} ', f'translate({float(future.group(1)) + DX["ramla-station"]:.1f} ', 1)
sky = re.search(r'<g id="ps_skyline">.*?</g>', over, re.S).group(0)
over = '<g id="ps_photos">' + sky + fut + ''.join(imgs) + '</g>'
WORLD = END - x0; defs = re.sub(r'(<clipPath id="ps_below">\s*<rect[^>]*? width=")([\d.]+)"', lambda q: f'{q.group(1)}{max(float(q.group(2)), WORLD + 400):.0f}"', defs)
S['segs'] = segs; S['credits'] = {'המגדל הלבן': [['המגדל: Deror_avi, ויקישיתוף, CC BY-SA 3.0 (יושר לחזית)', 'https://commons.wikimedia.org/wiki/File:HaMigdal_HaLavan_(The_White_Tower),_Ramla_IMG_5224.JPG'],
                                ['בורות המים: Deror_avi, ויקישיתוף, CC BY-SA 3.0 (נחתך)', 'https://commons.wikimedia.org/wiki/File:Cisterns_of_the_White_Mosque,_Ramla_IMG_5272.JPG']]}; S['w'] = round(WORLD*s, 3); S['start'] = U(at['mosque-gate']); d = 0
out = L[0] + '\nconst SECTION=' + json.dumps(S, ensure_ascii=False) + ';\n' + ''.join(f'SECTION.{k}={json.dumps(v, ensure_ascii=False)};\n' for k, v in (('defs', defs), ('body', under + over), ('css', css)))
open(ROOT + '/cover/section.js', 'w', encoding='utf8', newline='\n').write(out)
p = ROOT + '/cover/lab.js'; t = open(p, encoding='utf8').read()
t = t.replace("let center=segMid('שער השוק')", "let center=SECTION.start??segMid('שער השוק')")
open(p, 'w', encoding='utf8', newline='\n').write(t)
h = hashlib.md5(b''.join(open(f'{ROOT}/cover/{f}', 'rb').read().replace(b'\r\n', b'\n') for f in ('lab.css', 'section.js', 'lab.js'))).hexdigest()[:8]
p = ROOT + '/cut.html'; t = open(p, encoding='utf8').read(); open(p, 'w', encoding='utf8', newline='\n').write(re.sub(r'\?v=\w+', '?v=' + h, t))
used = set(re.findall(r'cover/(?:facades|streets|underground)/[\w-]+\.webp', out)); print('world', S['w'], '=', round(WORLD/M), 'm; version', h)
print('missing files:', [u for u in used if not os.path.exists(f'{ROOT}/{u}')])
for q in segs: print(q)
