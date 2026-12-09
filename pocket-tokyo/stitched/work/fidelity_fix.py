#!/usr/bin/env python3
"""Measured fidelity pass after stock prep. Never rewrites building rings."""
from __future__ import annotations

import json
import math
from collections import Counter
from pathlib import Path

from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent
LEVEL = 3.2


def poly_list(rings):
    out = []
    for r in rings or []:
        if not r or len(r) < 3:
            continue
        try:
            p = Polygon(r).buffer(0)
            if not p.is_empty and p.area > 0.5:
                out.append(p)
        except Exception:
            pass
    return out


def clip_polys(geom, tol=0.35, min_area=2.0):
    if geom is None or geom.is_empty:
        return []
    geoms = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
    out = []
    for g in geoms:
        if g.is_empty or g.area < min_area:
            continue
        try:
            g = g.simplify(tol)
        except Exception:
            pass
        if g.is_empty or g.area < min_area:
            continue
        ext = [[round(x, 2), round(y, 2)] for x, y in g.exterior.coords]
        if len(ext) < 3:
            continue
        holes = [[[round(x, 2), round(y, 2)] for x, y in h.coords] for h in g.interiors]
        out.append([ext] + holes)
    return out


def normalize_poly_item(item):
    """Kit format: list of rings [[outer], ...] or already that."""
    if isinstance(item, dict):
        return item.get("r")
    if not item:
        return None
    # bare ring of points
    if isinstance(item[0][0], (int, float)):
        return [item]
    return item


def difference_ground(scene):
    bld = unary_union(poly_list([b["ring"] for b in scene["buildings"]])).buffer(0.2)
    stats = {}
    for key in ("roads", "paths", "walk"):
        before = len(scene.get(key) or [])
        polys = []
        for item in scene.get(key) or []:
            rings = normalize_poly_item(item)
            if not rings:
                continue
            try:
                g = unary_union([Polygon(r).buffer(0) for r in rings if len(r) >= 3])
                g = g.difference(bld)
                polys.extend(clip_polys(g))
            except Exception:
                if isinstance(item, list):
                    polys.append(item if not isinstance(item[0][0], (int, float)) else [item])
        scene[key] = polys
        stats[key] = {"before": before, "after": len(polys)}
    return stats


def overlap_stats(scene):
    """Respect polygon holes — outer ring alone falsely marks every block as "in road"."""
    roads = []
    for item in scene.get("roads") or []:
        rings = normalize_poly_item(item)
        if not rings:
            continue
        try:
            roads.append(Polygon(rings[0], rings[1:]).buffer(0))
        except Exception:
            try:
                roads.append(Polygon(rings[0]).buffer(0))
            except Exception:
                pass
    if not roads:
        return {"centroid_in_road": 0, "n": 0, "pct": 0}
    ru = unary_union(roads)
    hit = n = 0
    for b in scene["buildings"]:
        try:
            p = Polygon(b["ring"]).buffer(0)
            if p.is_empty:
                continue
            n += 1
            if ru.contains(p.centroid):
                hit += 1
        except Exception:
            pass
    return {"centroid_in_road": hit, "n": n, "pct": round(100 * hit / n, 1) if n else 0}


def enrich_roofs(scene):
    """Copy OSM roof tags onto buildings when present; bias low-rise to read as roofed."""
    osm = json.load(open(ROOT / "osm.json"))
    by_way = {
        e["id"]: e.get("tags") or {}
        for e in osm["elements"]
        if e["type"] == "way"
    }
    set_n = 0
    for b in scene["buildings"]:
        wid = int(b["id"][1:]) if b["id"].startswith("w") and b["id"][1:].isdigit() else None
        tags = by_way.get(wid) or {}
        roof = tags.get("roof:shape") or tags.get("building:roof:shape")
        if roof:
            b["roof"] = roof
            set_n += 1
        elif not b.get("roof"):
            h = b.get("h") or (b.get("lv") or 0) * LEVEL
            # Tokyo low-rise often reads with a slight lid; keep flat but ensure parapet via styles
            if h and h < 12 and (b.get("type") in ("house", "residential", "apartments", "yes", None, "")):
                b["roof"] = "flat"
    return set_n


def style_city(city, scene):
    st = city.setdefault("styles", {}).setdefault("default", {})
    # Google-bake-like gravel lids (darker than walls so roofs read)
    st["flatRoof"] = "#6e6a64"
    st["roofColour"] = ["#5c5852", "#6e6a64", "#7a7670", "#4a4844"]
    st["roof"] = "flat"
    st["rooftop"] = True
    st["parapet"] = 0.75
    st["facade"] = st.get("facade") or "modern"
    st["glass"] = ["#a8b8c2", "#b8c6ce", "#9aadb8"]

    rules = city["styles"].setdefault("rules", [])
    # Prepend roof-forward rules (first match wins in kit? check styleFor)
    # Actually styleFor merges all matching — last wins often. Put explicit roof colours on towers.
    extra = [
        {
            "if": {"maxLevels": 4, "type": ["house", "residential", "apartments", "detached", "semidetached_house"]},
            "set": {
                "roof": "hipped",
                "pitch": 18,
                "roofColour": ["#5a5550", "#6a6560", "#4e4a46"],
                "roofTex": "kawara",
                "eaves": 0.35,
                "facade": "apartment",
                "wall": ["#e8e2d6", "#ddd6c8", "#d4cfc4"],
            },
        },
        {
            "if": {"minLevels": 8},
            "set": {
                "roof": "flat",
                "flatRoof": "#5e5a54",
                "parapet": 0.85,
                "rooftop": True,
            },
        },
    ]
    # Avoid duplicating if re-run
    city["styles"]["rules"] = [
        r for r in rules if not (isinstance(r.get("if"), dict) and "maxLevels" in r["if"] and r["if"].get("maxLevels") == 4)
    ]
    city["styles"]["rules"] = extra + city["styles"]["rules"]

    pal = city.setdefault("palette", {})
    pal["road"] = "#5a5856"
    pal["rail"] = "#3a3e44"  # darker so tracks read like Google rail beds
    pal["subway"] = "#5a6a7a"
    pal["pavement"] = "#d9d2c6"
    pal["ground"] = "#cfc8bc"
    pal["marking"] = "#f0e6d4"

    # 109 override — silver cylinder massing handled in landmarks; keep soft override
    city.setdefault("buildings", {})["w55895868"] = {
        "wall": ["#c8ccd0", "#b8bcc0"],
        "facade": "plain",
        "flatRoof": "#9aa0a6",
        "levels": 10.5,
        "rooftop": True,
        "shop": "none",
    }

    # bird zoom for 700 m
    for v in city.get("views") or []:
        if v.get("id") == "bird":
            v["camera"]["zoom"] = 0.55
            v["camera"]["pitch"] = 58
            v["label"] = "Whole map (700 m)"
        if v.get("id") == "scramble":
            v["camera"]["zoom"] = 1.45

    for L in city.get("legend") or []:
        if L.get("name") == "Buildings":
            L["count"] = str(len(scene["buildings"]))

    city["title"] = "Pocket Tokyo — Shibuya"
    notes = [n for n in city.get("notes") or [] if n.get("title") not in ("Expand + rulebook", "Fidelity fix")]
    notes.insert(
        0,
        {
            "title": "Fidelity fix",
            "text": "Stock prep @ 700 m; roads differenced from footprints; gravel flat roofs + parapets; darker rails; hand-built 109. Skills: pocket-city, find-skills → vercel-react-best-practices / threejs-performance (scroll), karpathy-guidelines.",
            "source": "https://www.openstreetmap.org",
        },
    )
    city["notes"] = notes


def prune_furniture(scene):
    furn = scene.get("furniture") or []
    cafes = [f for f in furn if f.get("k") == "cafe"]
    bollards = [f for f in furn if f.get("k") == "bollard"]
    others = [f for f in furn if f.get("k") not in ("cafe", "bollard")]

    def near(f):
        return math.hypot(f.get("x", 0), f.get("y", 0))

    cafes = sorted(cafes, key=near)[:36]
    bollards = sorted(bollards, key=near)[:36]
    scene["furniture"] = others + cafes + bollards
    return Counter(f["k"] for f in scene["furniture"])


def promote_surface_rails(scene):
    """Ensure JR/Yamanote-style ways aren't all subway; keep kit-drawable {kind,p}."""
    n = 0
    for r in scene.get("rails") or []:
        if not isinstance(r, dict) or "p" not in r:
            continue
        if r.get("kind") not in ("rail", "subway", "tram", "light_rail"):
            r["kind"] = "rail"
            n += 1
        # drop tiny stubs
    scene["rails"] = [r for r in scene.get("rails") or [] if isinstance(r, dict) and len(r.get("p") or []) >= 2]
    return {"rails": len(scene["rails"]), "fixed_kind": n, "kinds": Counter(r.get("kind") for r in scene["rails"])}


def main():
    scene = json.load(open(ROOT / "scene.json"))
    city = json.load(open(ROOT / "city.json.bak600" if (ROOT / "city.json.bak600").exists() else ROOT / "city.json"))

    before = overlap_stats(scene)
    ground = difference_ground(scene)
    after = overlap_stats(scene)
    roofs = enrich_roofs(scene)
    rails = promote_surface_rails(scene)
    furn = prune_furniture(scene)
    style_city(city, scene)

    # drop stale building overrides outside plot
    ids = {b["id"] for b in scene["buildings"]}
    city["buildings"] = {k: v for k, v in (city.get("buildings") or {}).items() if k in ids}

    json.dump(scene, open(ROOT / "scene.json", "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(city, open(ROOT / "city.json", "w"), ensure_ascii=False, indent=2)

    report = {
        "size": scene["meta"]["size"],
        "buildings": len(scene["buildings"]),
        "overlap_before": before,
        "overlap_after": after,
        "ground": ground,
        "roofs_from_osm": roofs,
        "rails": rails,
        "furniture": dict(furn),
    }
    print(json.dumps(report, indent=2))
    if after["pct"] > 8:
        raise SystemExit(f"FAIL: still {after['pct']}% centroids in roads")
    print("FIDELITY_OK")


if __name__ == "__main__":
    main()
