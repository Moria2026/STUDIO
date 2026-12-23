# Builds the photo section of the cut from Moria's package (ramla_photo_section.svg + placement.json + photos/*.png):
# every place above the ground is her rectified facade photo, placed where placement.json says, at one scale (80 px per metre
# in the files, 40 SVG units per metre in the strip). Everything at and below the ground line is taken from her SVG unchanged.
# Usage:  python3 photo_section.py <photo-section dir>     then:  python3 embed.py
# Writes cover/facades/<name>.webp, build/ramla_section_strip.svg and build/strip_meta.json (what embed.py reads).
import json, os, re, sys, glob
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
src = sys.argv[1]
MAXW, KB, M, G = 1600, 220, 40, 520
place = json.load(open(src + '/placement.json'))
svg = open(src + '/ramla_photo_section.svg').read()
# 1 photos: PNG -> webp with alpha (the originals are 3-6 MB)
for f in glob.glob(ROOT + '/cover/facades/*.webp'):
    if not os.path.basename(f).startswith(('fill-', 'street-')): os.remove(f)      # fill-*.webp and street-*.webp come from fillers.py and street_cutouts.py
os.makedirs(ROOT + '/cover/facades', exist_ok=True)
for p in place:
    name = os.path.basename(p['file'])[:-4]
    im = Image.open(f"{src}/{p['file']}").convert('RGBA')
    if im.width > MAXW: im = im.resize((MAXW, round(im.height*MAXW/im.width)), Image.LANCZOS)
    fn = f'{ROOT}/cover/facades/{name}.webp'
    for q in range(85, 30, -5):
        im.save(fn, 'WEBP', quality=q, method=6, alpha_quality=85)
        if os.path.getsize(fn) <= KB*1024: break
    print(name, im.size, 'q', q, os.path.getsize(fn)//1024, 'KB')
# 2 the strip: her SVG without the paper background and without her animated walkers (the page has its own, as on main)
head, rest = svg.split('</defs>', 1)
rest = re.sub(r'<rect x="0\.0" y="-700\.0"[^>]*/>', '', rest, count=1)
rest = re.sub(r'<g id="walkers">.*</g>\s*</svg>\s*$', '</svg>', rest, flags=re.S)
rest = rest.replace('</svg>', '')
head = head.replace('id="below"', 'id="ps_below"'); rest = rest.replace('url(#below)', 'url(#ps_below)').replace('<g id="photos">', '<g id="ps_photos">')
rest = re.sub(r'<image href="photos/([^"]+)\.png"', r'<image class="photo" href="cover/facades/\1.webp"', rest)
# the planned district around the station (future.py, in the app's metro pink): its drawing above the ground, behind the station photo
import subprocess
subprocess.run(['python3', HERE + '/future.py'], env=dict(os.environ, STRIP='1'), check=True, capture_output=True, cwd=HERE)
fut = open(HERE + '/build/future-district_elevation.svg').read()
gp = float(re.search(r'data-ground="([^"]+)"', fut).group(1)); fbody = fut.split('</defs>', 1)[1].rsplit('</svg>', 1)[0]
fdx = 21356 - 60                                  # the district starts where the junction starts; its station entrance falls beside the station photo
head = head + f'<clipPath id="ps_fut_above"><rect x="-100" y="-3000" width="6000" height="{3000 + gp - 1.43}"/></clipPath>'
fut_group = f'<g transform="translate({fdx} {G - gp})" clip-path="url(#ps_fut_above)">{fbody}</g>'      # drawn above the skyline and the fillers, below the photos
# a faint distant skyline behind the whole street: two bands of low houses, domes and minarets, seeded so it never repeats
import random
def skyline(seed, band_m, tone, alpha, w_range):
    rnd = random.Random(seed); x = -200.0; d = []
    while x < 30700:
        w = rnd.uniform(*w_range); h = rnd.uniform(*band_m)*M; kind = rnd.random()
        top = G - h
        if x + w > fdx + 60 - 40 and x < fdx + 5460 + 40:      # none behind the planned district (it has its own drawing)
            x += w + rnd.uniform(-30, 40); continue
        if kind < 0.62: d.append(f'M{x:.0f} {G}V{top:.0f}H{x + w:.0f}V{G}Z')                                   # a block
        elif kind < 0.78: d.append(f'M{x:.0f} {G}V{top + 14:.0f}L{x + w/2:.0f} {top - 30:.0f}L{x + w:.0f} {top + 14:.0f}V{G}Z')   # pitched roof
        elif kind < 0.90:                                                                                      # a dome on a drum
            r = min(w, 200)/2.2; cx = x + w/2
            d.append(f'M{x:.0f} {G}V{top:.0f}H{x + w:.0f}V{G}ZM{cx - r:.0f} {top:.0f}A{r:.0f} {r:.0f} 0 0 1 {cx + r:.0f} {top:.0f}Z')
        else:                                                                                                  # a minaret
            cx = x + w/2; t2 = G - rnd.uniform(18, 26)*M
            d.append(f'M{x:.0f} {G}V{top:.0f}H{x + w:.0f}V{G}ZM{cx - 14:.0f} {top:.0f}V{t2 + 40:.0f}H{cx + 14:.0f}V{top:.0f}ZM{cx - 20:.0f} {t2 + 40:.0f}L{cx:.0f} {t2:.0f}L{cx + 20:.0f} {t2 + 40:.0f}Z')
        x += w + rnd.uniform(-30, 40)
    return f'<path d="{"".join(d)}" fill="{tone}" fill-opacity="{alpha}"/>'
sky = '<g id="ps_skyline">' + skyline(3, (9, 17), '#e6dfd3', 0.32, (320, 760)) + skyline(8, (5, 10), '#ddd5c8', 0.36, (240, 620)) + '</g>'
rest = rest.replace('<g id="ps_photos">', '<g id="ps_photos">' + sky, 1)
# the fillers (fillers.py) go behind the photos, at the start of the photos group
fl = json.load(open(HERE + '/build/fillers.json')) if os.path.exists(HERE + '/build/fillers.json') else []
rest = rest.replace('<g id="ps_photos">' + sky, '<g id="ps_photos">' + sky + ''.join(f'<image class="photo" href="{o["file"]}" x="{o["x"]}" y="{o["y"]}" width="{o["width"]}" height="{o["height"]}" preserveAspectRatio="none"/>' for o in fl) + fut_group, 1)
open(HERE + '/build/ramla_section_strip.svg', 'w').write(head + '</defs>' + rest + '</svg>')
# 3 the places along the street (names for the page's label, ranges of the heavy ground line of every sheet)
sheets = list(re.finditer(r'^<g transform="translate\(([-\d.]+) ([-\d.]+)\)">', rest, re.M))
names = {0: 'המגדל הלבן וחצר המסגד הלבן', 1: 'בריכת הקשתות', 2: 'כנסיית ניקודמוס', 3: 'אולם התעשייה ההרוס', 4: 'הכנסייה עם מגדל השעון',
         5: 'בניין המנדט ברחוב הרצל', 6: 'מנזר סן ז׳וזף', 7: 'שער השוק', 8: 'הצריח ליד השוק', 9: 'בית האבן העות׳מאני', 10: 'המסגד הגדול',
         11: 'הבניין העות׳מאני עם הכיפה', 12: 'השער ליד המסגד הגדול', 13: 'מוזיאון רמלה', 14: 'בתי אבן ישנים ליד בניין חדש',
         15: 'בית האבן עם הקשת', 16: 'בינוי עתידי · העיר סביב המטרו', 20: 'המרכז הקראי', 21: 'תחנת הרכבת העות׳מאנית'}
segs = []
for i, m in enumerate(sheets):
    if i not in names: continue
    seg = rest[m.end(): sheets[i+1].start() if i+1 < len(sheets) else len(rest)]
    dx = float(m.group(1))
    gl = re.search(r'<path d="M([-\d.]+) ([-\d.]+) H([-\d.]+)"[^>]*stroke-width="2\.86[0-9]*"', seg)
    a, b = (float(gl.group(1)) + dx, float(gl.group(3)) + dx) if gl else (None, None)
    segs.append([names[i], a, b, None])
# heights (m above the street) from the photo placed on each sheet; the places with no ground line of their own take the photo's range
ph = {os.path.basename(p['file'])[:-4]: p for p in place}
for s in segs:
    if s[1] is None: s[0], s[1], s[2] = 'תחנת רמלה מרכז והבינוי סביבה', 21076 + 280, 28796 - 280    # the 190 m junction between the arch house and the Karaite centre
    hs = [(G - p['y'])/M for p in place if p['x'] < s[2] and p['x'] + p['width'] > s[1]]
    s[3] = round(max(hs), 1) if hs else 8.0
    print(s)
json.dump({'ground': G, 'left': 0, 'top': -700, 'M': M, 'segs': segs, 'world': [segs[0][1], segs[-1][2] + 280]}, open(HERE + '/build/strip_meta.json', 'w'), ensure_ascii=False)
