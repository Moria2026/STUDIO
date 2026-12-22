#!/usr/bin/env python3
"""מוריד מהלמ"ס את נתוני האזורים הסטטיסטיים של רמלה ושומר ל-data/planning/ramla-census.geojson.

מקור: שכבת SOEC_Stat11_2021 (מדד חברתי-כלכלי 2021, על אזורים סטטיסטיים 2011).
הרצה: python3 tools/fetch_cbs.py
"""
import json
import math
import pathlib
import urllib.parse
import urllib.request

LAYER = "https://services2.arcgis.com/xMRYm7cNgdR5RN6F/arcgis/rest/services/SOEC_Stat11_2021/FeatureServer/27/query"
RAMLA = 8500
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "planning" / "ramla-census.geojson"


def ring_area(ring):
    """שטח טבעת במ"ר על כדור (שדה Shape__Area של השירות מנופח בגלל ההיטל)."""
    r = 6371008.8
    total = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
        total += math.radians(x2 - x1) * (2 + math.sin(math.radians(y1)) + math.sin(math.radians(y2)))
    return abs(total * r * r / 2)


def area_km2(geometry):
    polygons = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
    return sum(ring_area(p[0]) - sum(ring_area(h) for h in p[1:]) for p in polygons) / 1e6


def main():
    query = urllib.parse.urlencode({
        "where": f"SEMEL_YISH={RAMLA}", "outFields": "*", "outSR": 4326,
        "geometryPrecision": 6, "f": "geojson",
    })
    with urllib.request.urlopen(f"{LAYER}?{query}", timeout=60) as response:
        source = json.load(response)["features"]
    if not source:
        raise SystemExit("לא התקבלו נתונים")

    features = []
    for f in sorted(source, key=lambda f: f["properties"]["STAT11"]):
        p = f["properties"]
        pop = p["Pop_Total"]
        km2 = area_km2(f["geometry"])
        young = sum(p[f"age_{a}"] for a in ("0_4", "5_9", "10_14", "15_19"))
        old = sum(p[f"age_{a}"] for a in ("65_69", "70_74", "75_79", "80_84", "85_up"))
        features.append({"type": "Feature", "geometry": f["geometry"], "properties": {
            "stat": p["STAT11"], "pop": pop, "area_km2": round(km2, 3), "density": round(pop / km2),
            "cluster": p["אשכול"], "young_pct": round(100 * young / pop, 1), "old_pct": round(100 * old / pop, 1),
        }})

    OUT.write_text(json.dumps({
        "type": "FeatureCollection",
        "source": "הלמ\"ס, מדד חברתי-כלכלי 2021 לפי אזורים סטטיסטיים 2011",
        "features": features,
    }, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(features), "areas,", sum(f["properties"]["pop"] for f in features), "residents,",
          round(sum(f["properties"]["area_km2"] for f in features), 2), "km2")


if __name__ == "__main__":
    main()
