#!/usr/bin/env python3
"""ממיר שכבות QGIS (shapefile, בקובץ zip או .shp, ברירת מחדל EPSG:2039) ל-GeoJSON
בקואורדינטות WGS84 עבור כלי התכנון. הגיאומטריה לא משתנה: רק מערכת הקואורדינטות,
ובחירת הפריטים שנוגעים ברדיוס סביב רמלה (פריט נשמר שלם, לא נחתך).

  pip install pyshp pyproj
  python3 tools/convert_shp.py --id metro --line METRO_LINE.zip --stations METRO_STAT.zip \
      --line-name-field DESCRPTION --group-field NAME --station-name-field NAME --station-line-field LINE
כותב ל-data/planning/<id>.geojson (אפשר --out). ללא --radius: כל הפריטים.
"""
import argparse, glob, json, math, os, tempfile, zipfile
import shapefile
from pyproj import Transformer

ap = argparse.ArgumentParser()
ap.add_argument("--id", required=True, help="israel-rail | brown-line | metro")
ap.add_argument("--line", required=True)
ap.add_argument("--stations", required=True)
ap.add_argument("--line-layer", help="שם קובץ ה-shp בתוך ה-zip (אם יש כמה)")
ap.add_argument("--station-layer")
ap.add_argument("--line-name-field")
ap.add_argument("--group-field", help="שדה קיבוץ של קווים (למשל מסדרון)")
ap.add_argument("--strip-suffix", action="store_true", help="קבוצה = שם הקו בלי הסיומת _N")
ap.add_argument("--station-name-field")
ap.add_argument("--station-line-field")
ap.add_argument("--extra-stations", help="מקור תחנות נוסף (למשל RAIL_STAT.zip: תחנות קיימות)")
ap.add_argument("--extra-layer")
ap.add_argument("--extra-name-field")
ap.add_argument("--extra-status-field")
ap.add_argument("--origin", default="strategic", help="תווית מקור לתחנות הראשיות")
ap.add_argument("--extra-origin", default="existing")
ap.add_argument("--crs", default="2039")
ap.add_argument("--center", default="34.8650,31.9280", help="lng,lat (רמלה)")
ap.add_argument("--radius", type=float, default=10000, help="במטרים; 0 = בלי סינון")
ap.add_argument("--out")
a = ap.parse_args()

to_wgs = Transformer.from_crs(f"EPSG:{a.crs}", "EPSG:4326", always_xy=True)
cx, cy = Transformer.from_crs("EPSG:4326", f"EPSG:{a.crs}", always_xy=True).transform(*map(float, a.center.split(",")))

def open_shp(path, layer):
    if path.lower().endswith(".zip"):
        d = tempfile.mkdtemp()
        zipfile.ZipFile(path).extractall(d)
        found = sorted(glob.glob(os.path.join(d, "**", "*.shp"), recursive=True))
        if layer:
            found = [f for f in found if os.path.splitext(os.path.basename(f))[0] == layer]
        if len(found) != 1:
            raise SystemExit(f"{path}: נמצאו {len(found)} שכבות, ציינו --line-layer/--station-layer: {found}")
        path = found[0]
    return shapefile.Reader(path, encoding="utf-8")

def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    t = 0 if not (dx or dy) else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - dx * t, py - ay - dy * t)

def near(points, parts):
    if not a.radius:
        return True
    bounds = list(parts) + [len(points)]
    for i in range(len(parts)):
        seg = points[bounds[i]:bounds[i + 1]]
        if len(seg) == 1 and math.hypot(seg[0][0] - cx, seg[0][1] - cy) <= a.radius:
            return True
        for p, q in zip(seg, seg[1:]):
            if seg_dist(cx, cy, p[0], p[1], q[0], q[1]) <= a.radius:
                return True
    return False

def conv(pt):
    x, y = to_wgs.transform(pt[0], pt[1])
    return [round(x, 8), round(y, 8)]

def clean(rec):
    return {k: (v if isinstance(v, (int, float, str, type(None))) else str(v)) for k, v in rec.as_dict().items()}

feats = []
r = open_shp(a.line, a.line_layer)
total_l = 0
for sr in r.iterShapeRecords():
    total_l += 1
    if not near(sr.shape.points, sr.shape.parts):
        continue
    p = clean(sr.record)
    parts = list(sr.shape.parts) + [len(sr.shape.points)]
    segs = [[conv(q) for q in sr.shape.points[parts[i]:parts[i + 1]]] for i in range(len(parts) - 1)]
    name = str(p.get(a.line_name_field) or "") if a.line_name_field else ""
    group = str(p.get(a.group_field) or "") if a.group_field else ""
    if not name:
        name = f"{a.id} {len(feats) + 1}"
    if a.strip_suffix:
        group = name.rsplit("_", 1)[0]
    p.update(kind="line", name=name, group=group or name)
    geom = {"type": "LineString", "coordinates": segs[0]} if len(segs) == 1 else {"type": "MultiLineString", "coordinates": segs}
    feats.append({"type": "Feature", "properties": p, "geometry": geom})
n_lines = len(feats)

def add_stations(path, layer, name_field, line_field, status_field, origin):
    r = open_shp(path, layer)
    total = kept = 0
    for sr in r.iterShapeRecords():
        total += 1
        if not near(sr.shape.points[:1], [0]):
            continue
        p = clean(sr.record)
        name = str(p.get(name_field) or "") if name_field else ""
        p.update(kind="station", name=name or "תחנה", origin=origin)
        if status_field and p.get(status_field):
            p["status"] = str(p[status_field])
        if line_field and p.get(line_field):
            p["line"] = str(p[line_field])
        feats.append({"type": "Feature", "properties": p, "geometry": {"type": "Point", "coordinates": conv(sr.shape.points[0])}})
        kept += 1
    return kept, total

counts = [add_stations(a.stations, a.station_layer, a.station_name_field, a.station_line_field, None, a.origin)]
if a.extra_stations:
    counts.append(add_stations(a.extra_stations, a.extra_layer, a.extra_name_field, None, a.extra_status_field, a.extra_origin))
total_s = sum(t for _, t in counts)

out = a.out or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "planning", f"{a.id}.geojson")
os.makedirs(os.path.dirname(out), exist_ok=True)
json.dump({"type": "FeatureCollection", "features": feats}, open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{a.id}: קווים {n_lines}/{total_l}, תחנות {len(feats) - n_lines}/{total_s} -> {os.path.normpath(out)}")
