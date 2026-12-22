#!/usr/bin/env python3
"""ממיר את שכבת השכונות מ-QGIS (GeoJSON ב-EPSG:2039) ל-WGS84 עבור כלי התכנון.
הגיאומטריה לא משתנה: רק מערכת הקואורדינטות. מהמאפיינים נשמר רק שם השכונה.

  pip install pyproj
  python3 tools/convert_neighborhoods.py שכונות_רמלה.geojson
כותב ל-data/planning/ramla-neighborhoods.geojson
"""
import argparse, json, pathlib
from pyproj import Transformer

ap = argparse.ArgumentParser()
ap.add_argument("source")
ap.add_argument("--crs", default="2039")
a = ap.parse_args()

to_wgs = Transformer.from_crs(f"EPSG:{a.crs}", "EPSG:4326", always_xy=True)

def conv(c):
    if isinstance(c[0], (int, float)):
        x, y = to_wgs.transform(c[0], c[1])
        return [round(x, 7), round(y, 7)]
    return [conv(part) for part in c]

source = json.loads(pathlib.Path(a.source).read_text(encoding="utf-8"))
features = [{"type": "Feature", "properties": {"name": f["properties"]["name"].strip()},
             "geometry": {"type": f["geometry"]["type"], "coordinates": conv(f["geometry"]["coordinates"])}}
            for f in source["features"]]
out = pathlib.Path(__file__).resolve().parent.parent / "data" / "planning" / "ramla-neighborhoods.geojson"
out.write_text(json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(features), "neighborhoods ->", out)
