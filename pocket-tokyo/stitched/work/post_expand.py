#!/usr/bin/env python3
"""Post-prep rulebook fixes after a tile expand. Does NOT rewrite building rings."""
from __future__ import annotations

import json
import math
from collections import Counter
from pathlib import Path

from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent
LEVEL = 3.2
GLASS_CAP = 36
CAFE_CAP = 40
BOLLARD_CAP = 40
MARKING_SOFT_CAP = 180


def poly_list(rings):
    out = []
    for r in rings or []:
        if not r or len(r) < 3:
            continue
        try:
            p = Polygon(r).buffer(0)
            if not p.is_empty:
                out.append(p)
        except Exception:
            pass
    return out


def clip_polys(geom):
    if geom is None or geom.is_empty:
        return []
    if geom.geom_type == "Polygon":
        geoms = [geom]
    else:
        geoms = list(geom.geoms)
    rings = []
    for g in geoms:
        if g.is_empty or g.area < 0.5:
            continue
        ext = [[round(x, 2), round(y, 2)] for x, y in g.exterior.coords]
        holes = [
            [[round(x, 2), round(y, 2)] for x, y in h.coords] for h in g.interiors
        ]
        rings.append([ext] + holes if holes else [ext])
    return rings


def difference_roads(scene):
    """Subtract buildings from road/path polygons. Preserve kit format: [ [outer, *holes], ... ]."""
    bld = unary_union(poly_list([b["ring"] for b in scene["buildings"]])).buffer(0.15)
    cleared = 0
    for key in ("roads", "paths", "walk"):
        polys = []
        for item in scene.get(key) or []:
            rings = item.get("r") if isinstance(item, dict) else item
            if not rings:
                continue
            # normalize to list-of-rings
            if rings and isinstance(rings[0][0], (int, float)):
                rings = [rings]
            try:
                g = unary_union([Polygon(r).buffer(0) for r in rings if len(r) >= 3])
                g = g.difference(bld)
                for clipped in clip_polys(g):
                    # clipped is already [outer, *holes]
                    polys.append(clipped)
                    cleared += 1
            except Exception:
                polys.append(item if isinstance(item, list) else rings)
        scene[key] = polys
    return cleared


def fill_heights(scene):
    known = []
    for b in scene["buildings"]:
        h = b.get("h")
        lv = b.get("lv")
        if h is None and lv is not None:
            h = lv * LEVEL
            b["h"] = round(h, 2)
        if h is not None:
            xs = [p[0] for p in b["ring"]]
            ys = [p[1] for p in b["ring"]]
            known.append((sum(xs) / len(xs), sum(ys) / len(ys), h, abs(
                sum(xs[i] * ys[(i + 1) % len(xs)] - xs[(i + 1) % len(xs)] * ys[i] for i in range(len(xs)))
            ) * 0.5))
    filled = 0
    for b in scene["buildings"]:
        if b.get("h") is not None or b.get("lv") is not None:
            continue
        xs = [p[0] for p in b["ring"]]
        ys = [p[1] for p in b["ring"]]
        cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
        area = abs(
            sum(xs[i] * ys[(i + 1) % len(xs)] - xs[(i + 1) % len(xs)] * ys[i] for i in range(len(xs)))
        ) * 0.5
        # nearest 8 known by distance, weight by footprint similarity
        neigh = sorted(
            ((math.hypot(cx - kx, cy - ky), kh, ka) for kx, ky, kh, ka in known),
            key=lambda t: t[0],
        )[:8]
        if not neigh:
            b["h"] = 12.0
            b["lv"] = round(12 / LEVEL, 1)
            filled += 1
            continue
        wsum = hsum = 0.0
        for d, kh, ka in neigh:
            w = 1.0 / (d + 8.0)
            # soft area match
            if ka > 0 and area > 0:
                w *= min(area, ka) / max(area, ka)
            wsum += w
            hsum += w * kh
        h = max(6.0, min(180.0, hsum / (wsum or 1)))
        b["h"] = round(h, 2)
        b["lv"] = round(h / LEVEL, 1)
        filled += 1
    return filled


def prune_furniture(scene):
    furn = scene.get("furniture") or []
    cafes = [f for f in furn if f.get("k") == "cafe"]
    bollards = [f for f in furn if f.get("k") == "bollard"]
    others = [f for f in furn if f.get("k") not in ("cafe", "bollard")]
    # prefer furniture near scramble (origin)
    def near(f):
        return math.hypot(f.get("x", 0), f.get("y", 0))

    cafes = sorted(cafes, key=near)[:CAFE_CAP]
    bollards = sorted(bollards, key=near)[:BOLLARD_CAP]
    for i, f in enumerate(cafes):
        f["i"] = i
    scene["furniture"] = others + cafes + bollards
    return {"cafe": len(cafes), "bollard": len(bollards), "other": len(others)}


def demote_glass(city, scene):
    """Keep glass only for tall towers + named landmarks; soft silver colour."""
    by = {b["id"]: b for b in scene["buildings"]}
    glass_ids = []
    for bid, ov in list((city.get("buildings") or {}).items()):
        if ov.get("facade") != "glass":
            continue
        b = by.get(bid)
        h = (b or {}).get("h") or ((b or {}).get("lv") or 0) * LEVEL
        famous = bool((b or {}).get("famous"))
        if h >= 80 or famous:
            ov["facade"] = "glass"
            ov["glass"] = ov.get("glass") if isinstance(ov.get("glass"), str) and ov["glass"].startswith("#") else "#c5d0d8"
            # demote navy-ish glass
            g = ov.get("glass", "")
            if isinstance(g, str) and g.startswith("#") and len(g) >= 7:
                r, gb, bl = int(g[1:3], 16), int(g[3:5], 16), int(g[5:7], 16)
                if bl > r + 40 and bl > 140:
                    ov["glass"] = "#c5d0d8"
            ov["frame"] = "#3a4550"
            glass_ids.append(bid)
        else:
            ov["facade"] = "office" if h >= 24 else "modern"
            ov.pop("frame", None)
            if "glass" in ov and isinstance(ov["glass"], str):
                # keep soft window tint
                ov["glass"] = "#a8b8c2"
        city["buildings"][bid] = ov

    # if still over cap, keep tallest
    if len(glass_ids) > GLASS_CAP:
        ranked = sorted(
            glass_ids,
            key=lambda i: (-(by[i].get("h") or 0), not by[i].get("famous")),
        )
        keep = set(ranked[:GLASS_CAP])
        for bid in glass_ids:
            if bid in keep:
                continue
            ov = city["buildings"][bid]
            h = by[bid].get("h") or 0
            ov["facade"] = "office" if h >= 24 else "modern"
            ov["glass"] = "#a8b8c2"
    return sum(
        1 for ov in city["buildings"].values() if ov.get("facade") == "glass"
    )


def evergreen_trees(city):
    trees = city.setdefault("trees", {})
    for name in ("Street tree", "Park tree", "Woodland", "Bank tree"):
        t = trees.setdefault(name, {})
        t["winter"] = "evergreen"
        t.setdefault("colour", "#3d6b45")
        t.setdefault("trunk", "#5a4030")
    return list(trees.keys())


def soft_palette(city):
    pal = city.setdefault("palette", {})
    pal["asphalt"] = "#5e5c5a"
    pal["pavement"] = "#d9d2c6"
    pal["ink"] = pal.get("ink") or "#2a2622"
    paving = city.setdefault("paving", {})
    paving["size"] = max(0.8, float(paving.get("size") or 0.8))
    # soft default glass
    styles = city.setdefault("styles", {}).setdefault("default", {})
    if styles.get("facade") == "glass":
        styles["facade"] = "modern"
    styles.setdefault("glass", "#a8b8c2")
    return pal


def drop_spam_markings(scene):
    """Prefer prep OSM markings; drop tactile extras; soft-cap markings near origin first."""
    scene["tactile"] = []
    marks = scene.get("markings") or []
    if len(marks) <= MARKING_SOFT_CAP:
        return len(marks)
    # keep closer to scramble (origin) — denser there is intentional
    def score(m):
        if not m:
            return 1e9
        xs = [p[0] for p in m]
        ys = [p[1] for p in m]
        return math.hypot(sum(xs) / len(xs), sum(ys) / len(ys))

    marks = sorted(marks, key=score)[:MARKING_SOFT_CAP]
    scene["markings"] = marks
    return len(marks)


def prune_stale_overrides(city, scene):
    ids = {b["id"] for b in scene["buildings"]}
    before = len(city.get("buildings") or {})
    city["buildings"] = {k: v for k, v in (city.get("buildings") or {}).items() if k in ids}
    return before - len(city["buildings"]), len(city["buildings"])


def main():
    scene = json.load(open(ROOT / "scene.json"))
    city = json.load(open(ROOT / "city.json"))
    stats = {}
    stats["heights_filled"] = fill_heights(scene)
    # fast_prep already differences roads; only re-run if stock prep left asphalt under pads
    if not scene.get("meta", {}).get("fast_prep"):
        stats["roads_cleared"] = difference_roads(scene)
    else:
        stats["roads_cleared"] = 0
    stats["furniture"] = prune_furniture(scene)
    stats["markings"] = drop_spam_markings(scene)
    stats["glass_kept"] = demote_glass(city, scene)
    stats["tree_kinds"] = evergreen_trees(city)
    soft_palette(city)
    dropped, kept = prune_stale_overrides(city, scene)
    stats["overrides_dropped"] = dropped
    stats["overrides_kept"] = kept

    notes = [n for n in city.get("notes") or [] if n.get("title") != "Expand + rulebook"]
    notes.insert(
        0,
        {
            "title": "Expand + rulebook",
            "text": f"Plot expanded to {scene['meta']['size']} m (4 tiles each side @ 230 m). Roads differenced from buildings; glass/cafe/bollard/marking caps; evergreen trees. See RULEBOOK.md.",
        },
    )
    city["notes"] = notes

    json.dump(scene, open(ROOT / "scene.json", "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(city, open(ROOT / "city.json", "w"), ensure_ascii=False, indent=2)
    print(json.dumps(stats, indent=2))
    print("furniture kinds", Counter(f["k"] for f in scene["furniture"]))


if __name__ == "__main__":
    main()
