#!/usr/bin/env python3
"""ממיר שכבות QGIS (shapefile, ברירת מחדל EPSG:2039) ל-GeoJSON בקואורדינטות WGS84
עבור כלי התכנון. לא משנה גיאומטריה, רק קואורדינטות.

שימוש:
  pip install pyshp pyproj
  python3 tools/convert_shp.py --id metro --line METRO_LINE.shp --stations METRO_STAT.shp \
      [--line-name-field NAME] [--station-name-field NAME] [--line-field LINE] [--crs 2039]
כותב ל-data/planning/<id>.geojson
"""
import argparse, json, os
import shapefile
from pyproj import Transformer

ap = argparse.ArgumentParser()
ap.add_argument("--id", required=True, help="israel-rail | light-rail | brown-line | metro")
ap.add_argument("--line", required=True)
ap.add_argument("--stations", required=True)
ap.add_argument("--line-name-field")
ap.add_argument("--station-name-field")
ap.add_argument("--line-field", help="שדה בשכבת התחנות ששם הקו שלה")
ap.add_argument("--crs", default="2039")
ap.add_argument("--out", default=None)
a = ap.parse_args()
tr = Transformer.from_crs(f"EPSG:{a.crs}", "EPSG:4326", always_xy=True)

def conv(pt):
    x, y = tr.transform(pt[0], pt[1])
    return [round(x, 8), round(y, 8)]

def props(rec, fields, keep):
    d = rec.as_dict()
    out = {k: (v if isinstance(v, (int, float, str, type(None))) else str(v)) for k, v in d.items()}
    return out

feats = []
r = shapefile.Reader(a.line, encoding="utf-8")
for sr in r.iterShapeRecords():
    p = props(sr.record, r.fields, None)
    parts = list(sr.shape.parts) + [len(sr.shape.points)]
    segs = [[conv(q) for q in sr.shape.points[parts[i]:parts[i + 1]]] for i in range(len(parts) - 1)]
    name = p.get(a.line_name_field) if a.line_name_field else None
    p.update(kind="line", name=str(name) if name else f"{a.id} {len(feats) + 1}")
    geom = {"type": "LineString", "coordinates": segs[0]} if len(segs) == 1 else {"type": "MultiLineString", "coordinates": segs}
    feats.append({"type": "Feature", "properties": p, "geometry": geom})

r = shapefile.Reader(a.stations, encoding="utf-8")
for sr in r.iterShapeRecords():
    p = props(sr.record, r.fields, None)
    name = p.get(a.station_name_field) if a.station_name_field else None
    p.update(kind="station", name=str(name) if name else "תחנה")
    if a.line_field and p.get(a.line_field):
        p["line"] = str(p[a.line_field])
    feats.append({"type": "Feature", "properties": p, "geometry": {"type": "Point", "coordinates": conv(sr.shape.points[0])}})

out = a.out or os.path.join(os.path.dirname(__file__), "..", "data", "planning", f"{a.id}.geojson")
os.makedirs(os.path.dirname(out), exist_ok=True)
json.dump({"type": "FeatureCollection", "features": feats}, open(out, "w", encoding="utf-8"), ensure_ascii=False)
print(f"{out}: {sum(f['properties']['kind']=='line' for f in feats)} קווים, {sum(f['properties']['kind']=='station' for f in feats)} תחנות")
