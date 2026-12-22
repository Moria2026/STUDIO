#!/usr/bin/env python3
"""ממיר את שכבות המבנים המונומנטליים מ-GeoPackage (רשת ישראל, EPSG:2039) ל-GeoJSON ב-WGS84 עבור כלי התכנון.
הגיאומטריה לא משתנה: רק מערכת הקואורדינטות. אם ליד ה-gpkg יש קובצי ‎-wal ו-‎-shm, צריך להשאיר אותם שם (חלק מהנתונים בהם).

  pip install pyproj
  python3 tools/convert_monuments.py MONUMENTS_RAMLA.gpkg
כותב ל-data/planning/ramla-monuments.geojson ו-ramla-monument-parcels.geojson.
הטקסטים והתמונות של החלוניות נמצאים בנפרד ב-ramla-monuments-info.json.
"""
import argparse, json, pathlib, sqlite3, struct
from pyproj import Transformer

ap = argparse.ArgumentParser()
ap.add_argument("source")
a = ap.parse_args()

to_wgs = Transformer.from_crs("EPSG:2039", "EPSG:4326", always_xy=True)
out = pathlib.Path(__file__).resolve().parent.parent / "data" / "planning"


def geometry(blob):
    """גיאומטריה בפורמט GeoPackage (כותרת GP ואחריה WKB): נקודה, פוליגון או מולטי-פוליגון."""
    envelope = (0, 32, 48, 48, 64)[(blob[3] >> 1) & 7]
    pos = 8 + envelope

    def read(fmt):
        nonlocal pos
        values = struct.unpack_from(order + fmt, blob, pos)
        pos += struct.calcsize(order + fmt)
        return values

    def point(dims):
        x, y = read("d" * dims)[:2]
        lng, lat = to_wgs.transform(x, y)
        return [round(lng, 7), round(lat, 7)]

    def one():
        nonlocal pos, order
        order = "<" if blob[pos] else ">"
        pos += 1
        (code,) = read("I")
        kind, dims = code % 1000, {0: 2, 1: 3, 2: 3, 3: 4}[code // 1000]
        if kind == 1:
            return "Point", point(dims)
        if kind == 3:
            return "Polygon", [[point(dims) for _ in range(read("I")[0])] for _ in range(read("I")[0])]
        if kind == 6:
            return "MultiPolygon", [one()[1] for _ in range(read("I")[0])]
        raise ValueError(f"unsupported geometry type {code}")

    order = "<"
    kind, coords = one()
    return {"type": kind, "coordinates": coords}


db = sqlite3.connect(a.source)
db.row_factory = sqlite3.Row
for table, name in (("monuments", "ramla-monuments"), ("monument_parcels", "ramla-monument-parcels")):
    features = []
    for row in db.execute(f"SELECT * FROM {table} ORDER BY num"):
        row = dict(row)
        keys = ("num", "name", "address", "gush", "helka", "date", "type", "source", "category")
        props = {k: (row[k] if row[k] is not None else "") for k in keys if k in row}
        if "מקורב" in (row.get("location_by") or ""):
            props["approx"] = True
        features.append({"type": "Feature", "properties": props, "geometry": geometry(row["geom"])})
    path = out / f"{name}.geojson"
    path.write_text(json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(features), "features ->", path)
