#!/usr/bin/env python3
"""מוריד מהלמ"ס את נתוני האזורים הסטטיסטיים של רמלה לשכבות האוכלוסייה בכלי התכנון.

פלט ב-data/planning/:
  ramla-census.geojson  מפקד 2022, לפי אזורים סטטיסטיים 2022
  ramla-socio.geojson   מדד חברתי-כלכלי 2021, לפי אזורים סטטיסטיים 2011 (חלוקה אחרת)

הרצה: pip install openpyxl && python3 tools/fetch_cbs.py
"""
import io
import json
import math
import pathlib
import urllib.parse
import urllib.request

import openpyxl

ARCGIS = "https://services2.arcgis.com/xMRYm7cNgdR5RN6F/arcgis/rest/services/"
CENSUS_XLSX = ("https://www.cbs.gov.il/he/publications/LochutTlushim/2025/"
               "Selected%20data,%20by%20localities%20and%20statistical%20areas%20-%20the%202022%20Census.xlsx")
RAMLA = 8500
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "planning"
# שם אצלנו -> עמודה בקובץ המפקד
FIELDS = {
    "pop": "pop_approx", "young_pct": "age0_19_pcnt", "old_pct": "age65_pcnt", "old_difficulty_pct": "koshi65_pcnt",
    "household_size": "size_avg", "nocar_pct": "Vehicle0_pcnt", "parking_pct": "Parking_pcnt", "rent_pct": "rent_pcnt",
}


def download(url):
    with urllib.request.urlopen(url, timeout=90) as response:
        return response.read()


def polygons(layer, where):
    query = urllib.parse.urlencode({"where": where, "outFields": "*", "outSR": 4326, "geometryPrecision": 6, "f": "geojson"})
    features = json.loads(download(f"{ARCGIS}{layer}/query?{query}"))["features"]
    if not features:
        raise SystemExit(f"לא התקבלו אזורים מ-{layer}")
    return features


def ring_area(ring):
    """שטח טבעת במ"ר על כדור (שדה Shape__Area של השירות מנופח בגלל ההיטל)."""
    r = 6371008.8
    total = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
        total += math.radians(x2 - x1) * (2 + math.sin(math.radians(y1)) + math.sin(math.radians(y2)))
    return abs(total * r * r / 2)


def area_km2(geometry):
    parts = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
    return sum(ring_area(p[0]) - sum(ring_area(h) for h in p[1:]) for p in parts) / 1e6


def census_rows():
    """שורות האזורים של רמלה מקובץ המפקד, לפי מספר אזור."""
    sheet = openpyxl.load_workbook(io.BytesIO(download(CENSUS_XLSX)), read_only=True, data_only=True).worksheets[0]
    header, rows = None, {}
    for row in sheet.iter_rows(values_only=True):
        if row[0] == "LocNameHeb":
            header = row
        elif header and row[1] == RAMLA and row[2] not in (None, ""):
            rows[int(row[2])] = dict(zip(header, row))
    if not rows:
        raise SystemExit("לא נמצאו שורות של רמלה בקובץ המפקד")
    return rows


def save(name, source, features):
    collection = {"type": "FeatureCollection", "source": source, "features": features}
    (OUT / name).write_text(json.dumps(collection, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def feature(geometry, **properties):
    return {"type": "Feature", "geometry": geometry, "properties": properties}


def main():
    rows = census_rows()
    census = []
    for f in sorted(polygons("Statistical__Areas_2022/FeatureServer/0", f"SEMEL_YISHUV={RAMLA}"),
                    key=lambda f: f["properties"]["STAT_2022"]):
        stat = f["properties"]["STAT_2022"]
        row = rows.get(stat, {})
        values = {ours: row[theirs] if isinstance(row.get(theirs), (int, float)) else None for ours, theirs in FIELDS.items()}
        values["density"] = round(values["pop"] / area_km2(f["geometry"])) if values["pop"] is not None else None
        if values["pop"] is not None:
            values["pop"] = round(values["pop"])
        census.append(feature(f["geometry"], stat=stat, **values))
    missing = set(rows) - {f["properties"]["stat"] for f in census}
    if missing:
        raise SystemExit(f"אזורים בקובץ המפקד בלי גבולות: {sorted(missing)}")
    save("ramla-census.geojson", "הלמ\"ס, מפקד האוכלוסין 2022, אזורים סטטיסטיים 2022", census)

    socio = [feature(f["geometry"], stat=f["properties"]["STAT11"], cluster=f["properties"]["אשכול"])
             for f in sorted(polygons("SOEC_Stat11_2021/FeatureServer/27", f"SEMEL_YISH={RAMLA}"),
                             key=lambda f: f["properties"]["STAT11"])]
    save("ramla-socio.geojson", "הלמ\"ס, מדד חברתי-כלכלי 2021, אזורים סטטיסטיים 2011", socio)

    print(len(census), "census areas,", len(rows), "with data,",
          sum(f["properties"]["pop"] or 0 for f in census), "residents;", len(socio), "socio areas")
    for key in ["density", *FIELDS]:
        values = sorted(f["properties"][key] for f in census if f["properties"][key] is not None)
        print(f"  {key}: n={len(values)} min={values[0]} median={values[len(values) // 2]} max={values[-1]}")


if __name__ == "__main__":
    main()
