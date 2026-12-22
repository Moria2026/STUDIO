#!/usr/bin/env python3
"""ממיר את שכבת מתחמי ההתחדשות העירונית מ-GeoPackage (רשת ישראל, EPSG:2039) ל-GeoJSON ב-WGS84 עבור כלי התכנון.
הגיאומטריה לא משתנה: רק מערכת הקואורדינטות. נוספת נקודה לשם המתחם (label), בחלק הרחב שלו. שמות השדות מתורגמים לאנגלית.

  pip install pyproj shapely
  python3 tools/convert_renewal.py Ramla_Urban_Renewal.gpkg
כותב ל-data/planning/ramla-renewal.geojson.
"""
import argparse, json, pathlib, sqlite3, struct
from pyproj import Transformer
from shapely.geometry import shape
from shapely.ops import polylabel

ap = argparse.ArgumentParser()
ap.add_argument("source")
a = ap.parse_args()

FIELDS = {"שם_מתחם": "name", "מספר_תכנית": "plan_num", "שם_תכנית": "plan_name", "מצב": "status", "שלב": "stage",
          "יחד_קיימות": "units_existing", "יחד_סהכ": "units_total", "שטח_דונם": "area_dunam",
          "פרסום_ברשומות": "published", "קישור": "link", "מקור": "source", "תאריך_משיכה": "retrieved"}
to_wgs = Transformer.from_crs("EPSG:2039", "EPSG:4326", always_xy=True)
out = pathlib.Path(__file__).resolve().parent.parent / "data" / "planning" / "ramla-renewal.geojson"


def geometry(blob):
    """גיאומטריה בפורמט GeoPackage (כותרת GP ואחריה WKB): פוליגון או מולטי-פוליגון."""
    pos = 8 + (0, 32, 48, 48, 64)[(blob[3] >> 1) & 7]
    order = "<"

    def read(fmt):
        nonlocal pos
        values = struct.unpack_from(order + fmt, blob, pos)
        pos += struct.calcsize(order + fmt)
        return values

    def point(dims):
        lng, lat = to_wgs.transform(*read("d" * dims)[:2])
        return [round(lng, 7), round(lat, 7)]

    def one():
        nonlocal pos, order
        order = "<" if blob[pos] else ">"
        pos += 1
        (code,) = read("I")
        kind, dims = code % 1000, {0: 2, 1: 3, 2: 3, 3: 4}[code // 1000]
        if kind == 3:
            return "Polygon", [[point(dims) for _ in range(read("I")[0])] for _ in range(read("I")[0])]
        if kind == 6:
            return "MultiPolygon", [one()[1] for _ in range(read("I")[0])]
        raise ValueError(f"unsupported geometry type {code}")

    kind, coords = one()
    return {"type": kind, "coordinates": coords}


db = sqlite3.connect(a.source)
db.row_factory = sqlite3.Row
features = []
# מהגדול לקטן: מתחם קטן מצויר מעל גדול, ונשאר לחיץ גם כשהם חופפים
for row in db.execute('SELECT * FROM urban_renewal ORDER BY "שטח_דונם" DESC'):
    props = {en: row[he] for he, en in FIELDS.items() if row[he] is not None}
    geom = geometry(row["geom"])
    parts = shape(geom)
    spot = polylabel(max(getattr(parts, "geoms", [parts]), key=lambda g: g.area), 1e-5)
    props["label"] = [round(spot.x, 6), round(spot.y, 6)]
    features.append({"type": "Feature", "properties": props, "geometry": geom})
out.write_text(json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(features), "features ->", out)
