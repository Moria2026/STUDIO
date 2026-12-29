#!/usr/bin/env python3
"""בונה את data/finds-media.json: תמונה, כיתוב והסבר קצר לכל ממצא בחלונות של טאב "השתתפות".

הבחירות וההסברים נכתבו ידנית ב-tools/finds-media.tsv (מזהה, שם קובץ התמונה בדוח, הסבר).
הסקריפט מוריד את הדוחות מ"חדשות ארכיאולוגיות", לוקח מהם את הכתובת והכיתוב של התמונה שנבחרה,
ובודק שהיא נטענת. לממצא חדש שעדיין לא בטבלה הוא מדפיס את התמונות שבדוח, כדי לבחור מהן.

    python3 tools/fetch_find_media.py
"""
import concurrent.futures as cf
import html
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://hadashot.iaa.org.il/"
IAA = {"credit": "רשות העתיקות, חדשות ארכיאולוגיות"}

# כיתובים שתוקנו: בדוח 1839 הכיתובים לא תואמים לשלטים שבתמונות (בתמונה מופיע קיר 107)
CAPTIONS = {"1839": "שריד קיר 107"}

# תמונות שלא מגיעות מהדוח
WHITE_MOSQUE = {
    "img": "images/finds/white-mosque-cisterns.webp",
    "full": "https://commons.wikimedia.org/wiki/File:Cisterns_of_the_White_Mosque,_Ramla_IMG_5272.JPG",
    "caption": "מאגרי המים שמתחת לחצר המסגד הלבן. לא ידוע איזה מהמאגרים צולם",
    "credit": "Deror_avi, ויקישיתוף, CC BY-SA 3.0",
}
EXTRA = {k: WHITE_MOSQUE for k in ("wm-west", "wm-east", "wm-south")}


def curl(url, *args):
    return subprocess.run(["curl", "-sL", "--retry", "3", "-m", "40", *args, url], capture_output=True).stdout


def clean(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s)).replace("\ufeff", "")
    return re.sub(r"\s+", " ", s).strip()


def report_images(url):
    page = curl(url).decode("utf8", "replace")
    found = re.findall(r'<a class="reportimgleft[^>]*href="([^"]+)".*?<figcaption>(.*?)</figcaption>', page, re.S)
    return {h.split("/")[-1]: (SITE + h, clean(c)) for h, c in found}


def finds():
    out = {}
    for name in ("archaeology-types", "archaeology", "ramla-aqueduct"):
        for f in json.loads((ROOT / f"data/{name}.geojson").read_text("utf8"))["features"]:
            if f.get("geometry"):
                p = f["properties"]
                out.setdefault(str(p.get("id") or p["url"]), p)  # לאמת המים אין מזהה, ולכן המפתח הוא הכתובת
    return out


def build(item):
    key, p, row = item
    if key in EXTRA:
        return key, dict(EXTRA[key]), None
    if not p["url"].startswith(SITE):
        return key, None, None  # מקור שלא נבדק: החלון מציג את הנתונים הקיימים בלבד
    if row is None:
        return key, None, f"חסר בטבלה: {key} {p['title']}\n" + "\n".join(f"    {n}: {c}" for n, (_, c) in report_images(p["url"]).items())
    image, text = row
    entry = {"text": text} if text else {}
    if image == "-":
        return key, {**entry, "none": True}, None
    images = report_images(p["url"])
    if image not in images:
        return key, None, f"התמונה {image} לא נמצאה בדוח {key}"
    url, caption = images[image]
    kind = curl(url, "-o", "/dev/null", "-w", "%{http_code} %{content_type}").decode()
    if not kind.startswith("200 image/"):
        return key, None, f"התמונה של {key} לא נטענת: {kind}"
    caption = CAPTIONS.get(key) or re.sub(r"^\d+\.\s*", "", caption).rstrip(". ")
    return key, {**entry, "img": url, "caption": caption, **IAA}, None


def main():
    table = {}
    for line in (ROOT / "tools/finds-media.tsv").read_text("utf8").splitlines():
        if line and not line.startswith("#"):
            key, image, text = line.split("\t")
            table[key] = (image, text)
    with cf.ThreadPoolExecutor(8) as pool:
        rows = list(pool.map(build, [(k, p, table.get(k)) for k, p in finds().items()]))
    problems = [err for _, _, err in rows if err]
    if problems:
        sys.exit("\n".join(problems) + "\nהקובץ לא עודכן.")
    data = {k: e for k, e, _ in rows if e}
    lines = ",\n".join(f"{json.dumps(k, ensure_ascii=False)}: {json.dumps(e, ensure_ascii=False)}" for k, e in data.items())
    (ROOT / "data/finds-media.json").write_text("{\n" + lines + "\n}\n", "utf8")
    print(f"{len(data)} ממצאים, {sum('img' in e for e in data.values())} עם תמונה")


if __name__ == "__main__":
    main()
