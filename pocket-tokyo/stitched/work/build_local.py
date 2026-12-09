#!/usr/bin/env python3
"""Build map.html using pocket-city template + local city/page patches."""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

SKILL = Path(os.environ.get("POCKET_CITY_SKILL", Path.home() / ".cursor/skills/pocket-city"))
ROOT = Path(__file__).resolve().parents[2]
WORK = Path(__file__).resolve().parent
PATCHES = ROOT.parent / "patches"
ASSETS = SKILL / "assets"

sys.path.insert(0, str(SKILL / "scripts"))
import build as stock_build  # noqa: E402


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def main():
    scene = json.load(open(WORK / "scene.json", encoding="utf-8"))
    city = json.load(open(WORK / "city.json", encoding="utf-8"))
    problems, warnings = stock_build.check_city(city, scene)
    for w in warnings:
        print("note:", w)
    if problems:
        for p in problems:
            print("PROBLEM:", p)
        sys.exit("Fix city.json and run again.")

    def kit(name: str) -> str:
        patched = PATCHES / f"pocket-city-{name}.js"
        if patched.exists():
            return read(patched)
        return read(ASSETS / "kit" / f"{name}.js")

    page = read(PATCHES / "pocket-city-page.js") if (PATCHES / "pocket-city-page.js").exists() else read(ASSETS / "page.js")
    lm = read(WORK / "landmarks.js")
    data = (
        "const SCENE="
        + json.dumps(scene, ensure_ascii=False, separators=(",", ":"))
        + ";\nconst CITY="
        + json.dumps(city, ensure_ascii=False, separators=(",", ":"))
        + ";"
    )

    def block(i: str, t: str) -> str:
        t = t.replace("</script", "<" + chr(92) + "/script")
        return f'<script type="text/plain" id="{i}">\n{t}\n</script>\n'

    tpl = read(ASSETS / "template.html")
    meta = {k: scene["meta"][k] for k in ("lat", "lon", "size", "rotation", "osm_base")}
    parts = [
        block("projection", kit("projection")),
        block("models", kit("models")),
        block("streetFigures", kit("streetFigures")),
        block("data", data),
        block("landmarks", lm),
        block("city", kit("city")),
        block("foliage", kit("foliage")),
        block("painter", kit("painter")),
        '<script type="application/json" id="cityData">'
        + json.dumps(city, ensure_ascii=False).replace("</", "<\\/")
        + "</script>\n",
        '<script type="application/json" id="sceneMeta">' + json.dumps(meta) + "</script>\n",
        "<script>\n" + page + "\n</script>\n</body></html>\n",
    ]
    out = ROOT / "map.html"
    out.write_text(tpl.replace("<!--POCKET-CITY-BLOCKS-->", "".join(parts)), encoding="utf-8")
    print(
        f"Built {out} ({out.stat().st_size // 1024} KB); "
        f"patched city={(PATCHES / 'pocket-city-city.js').exists()} page={(PATCHES / 'pocket-city-page.js').exists()}"
    )


if __name__ == "__main__":
    main()
