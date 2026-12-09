#!/usr/bin/env python3
"""Fast Pocket City prep: buildings, roads, paths, rails, trees, crossings, signals.
Skips boats/cafés/woods-fill/complex walks that make stock prep.py crawl on large plots.
"""
from __future__ import annotations

import argparse
import json
import math
import os
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

HW_CAR = {
    "motorway": 14, "trunk": 12, "primary": 11, "secondary": 9, "tertiary": 8,
    "residential": 6.5, "unclassified": 6, "living_street": 5.5, "service": 4.5,
    "motorway_link": 7, "trunk_link": 7, "primary_link": 7, "secondary_link": 6, "tertiary_link": 5.5,
}
HW_FOOT = {"footway": 2.2, "path": 2.0, "steps": 2.0, "pedestrian": 5.0, "cycleway": 2.5}


def num(v):
    try:
        return float(str(v).replace("m", "").replace(" ", ""))
    except Exception:
        return None


def rings(p, tol=0.35, min_area=2.0):
    """Return list of polygons; each polygon is [outer_ring, *holes] (kit format)."""
    if p is None or p.is_empty:
        return []
    geoms = [p] if p.geom_type == "Polygon" else list(getattr(p, "geoms", []))
    out = []
    for g in geoms:
        if g is None or g.is_empty or g.area < min_area:
            continue
        try:
            g = g.simplify(tol)
        except Exception:
            pass
        if g.is_empty or g.area < min_area:
            continue
        ext = [[round(x, 2), round(y, 2)] for x, y in g.exterior.coords]
        holes = [
            [[round(x, 2), round(y, 2)] for x, y in h.coords] for h in g.interiors
        ]
        # drop absurd outlines that freeze SVG
        if len(ext) > 800:
            try:
                g = g.simplify(tol * 3)
                ext = [[round(x, 2), round(y, 2)] for x, y in g.exterior.coords]
                holes = [
                    [[round(x, 2), round(y, 2)] for x, y in h.coords] for h in g.interiors
                ]
            except Exception:
                continue
        if len(ext) < 3:
            continue
        out.append([ext] + holes)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--osm", required=True)
    ap.add_argument("--plot", required=True)
    ap.add_argument("--drive", default="left")
    ap.add_argument("--level", type=float, default=3.2)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    plot = json.load(open(a.plot))
    osm = json.load(open(a.osm))
    lat0, lon0, rot, size = plot["lat"], plot["lon"], plot["rotation"], plot["size"]
    half = size / 2
    kx = 111320 * math.cos(math.radians(lat0))
    ky = 110574
    cr, sr = math.cos(math.radians(-rot)), math.sin(math.radians(-rot))

    def P(lat, lon):
        x, y = (lon - lon0) * kx, (lat - lat0) * ky
        return (x * cr - y * sr, x * sr + y * cr)

    SQ = box(-half, -half, half, half)
    els = osm["elements"]
    ways = [e for e in els if e["type"] == "way" and e.get("geometry")]
    nodes = [e for e in els if e["type"] == "node"]

    def line_of(e):
        return LineString([P(p["lat"], p["lon"]) for p in e["geometry"]])

    def poly_of(e):
        pts = [P(p["lat"], p["lon"]) for p in e["geometry"]]
        if len(pts) < 3:
            return None
        try:
            return Polygon(pts).buffer(0)
        except Exception:
            return None

    # --- buildings ---
    blds = []
    for e in ways:
        t = e.get("tags") or {}
        if "building" not in t and t.get("building:part") is None:
            continue
        if t.get("building") == "no":
            continue
        g = poly_of(e)
        if g is None or g.is_empty:
            continue
        g = g.intersection(SQ)
        if g.is_empty or g.area < 4:
            continue
        h = num(t.get("height")) or num(t.get("building:height"))
        lv = num(t.get("building:levels")) or num(t.get("levels"))
        kind = "building"
        if t.get("building") == "roof" or t.get("location") == "roof":
            kind = "roof"
        blds.append({
            "id": f"w{e['id']}",
            "g": g,
            "kind": kind,
            "type": t.get("building") if t.get("building") not in (None, "yes") else t.get("building:use") or "",
            "h": h,
            "lv": lv,
            "min": num(t.get("min_height")) or 0,
            "mat": t.get("building:material") or t.get("material") or "",
            "n": t.get("name") or t.get("name:en") or "",
            "famous": bool(
                t.get("wikidata") or t.get("wikipedia") or t.get("heritage")
                or t.get("tourism") in ("attraction", "museum")
                or t.get("amenity") in ("place_of_worship", "theatre")
            ),
        })

    # one outer ring per building (kit uses ring, not holes)
    out_b = []
    for b in blds:
        polys = rings(b["g"], 0.15, min_area=4)
        if not polys:
            continue
        outer = polys[0][0]
        if len(outer) < 3:
            continue
        out_b.append({
            "id": b["id"],
            "ring": outer,
            "kind": b["kind"],
            "type": b["type"] or None,
            "h": b["h"],
            "lv": b["lv"],
            "min": b["min"] or 0,
            "mat": b["mat"] or None,
            "n": b["n"] or None,
            "famous": b["famous"],
        })

    # SVG budget: keep famous/tall/large/near-center first
    def b_area(ring):
        a = 0.0
        for i in range(len(ring)):
            x1, y1 = ring[i]
            x2, y2 = ring[(i + 1) % len(ring)]
            a += x1 * y2 - x2 * y1
        return abs(a) * 0.5

    LIMIT = 2800
    if len(out_b) > LIMIT:
        scored = []
        for b in out_b:
            xs = [p[0] for p in b["ring"]]
            ys = [p[1] for p in b["ring"]]
            cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
            r = math.hypot(cx, cy)
            h = b.get("h") or (b.get("lv") or 0) * a.level
            scored.append(((0 if b["famous"] else 1, 0 if h >= 40 else 1, 0 if r < 450 else 1, -h, -b_area(b["ring"]), r), b))
        scored.sort(key=lambda t: t[0])
        keep = [b for _, b in scored[:LIMIT]]
        ids = {b["id"] for b in keep}
        for _, b in scored[LIMIT:]:
            if b["famous"] and b["id"] not in ids:
                keep.append(b)
        out_b = keep

    bld_u = unary_union([Polygon(b["ring"]).buffer(0) for b in out_b]) if out_b else Polygon()

    # --- roads / paths ---
    carriage, pave, walk, foot = [], [], [], []
    rails = []
    for e in ways:
        t = e.get("tags") or {}
        hw = t.get("highway")
        try:
            L = line_of(e).intersection(SQ.buffer(20))
        except Exception:
            continue
        if L.is_empty:
            continue
        if hw in HW_CAR:
            w = num(t.get("width")) or (num(t.get("lanes")) or 2) * 3.2
            w = max(w, HW_CAR[hw] * 0.85)
            carriage.append(L.buffer(w / 2, cap_style=2, join_style=1))
            sw = 1.6 if hw in ("primary", "secondary", "tertiary", "residential") else 0
            if sw:
                pave.append(L.buffer(w / 2 + sw, cap_style=2, join_style=1))
        elif hw in HW_FOOT:
            w = num(t.get("width")) or HW_FOOT[hw]
            if hw == "pedestrian":
                walk.append(L.buffer(w / 2, cap_style=2, join_style=1))
            else:
                foot.append(L.buffer(w / 2, cap_style=1, join_style=1))
        if t.get("railway") in ("rail", "subway", "light_rail", "tram") and t.get("tunnel") != "yes":
            if L.geom_type == "LineString":
                rails.append([[round(x, 2), round(y, 2)] for x, y in L.coords])
            elif L.geom_type == "MultiLineString":
                for part in L.geoms:
                    rails.append([[round(x, 2), round(y, 2)] for x, y in part.coords])

    rails = [{"kind": "rail", "p": r} for r in rails if r and len(r) >= 2]
    car_u = unary_union(carriage) if carriage else Polygon()
    # A4: clear asphalt under buildings
    try:
        car_u = car_u.difference(bld_u.buffer(0.15)).simplify(0.6)
    except Exception:
        pass
    pave_u = Polygon()
    if pave or foot:
        try:
            pave_u = unary_union(pave + foot).difference(car_u).difference(bld_u).simplify(0.5)
        except Exception:
            pave_u = unary_union(pave + foot) if (pave or foot) else Polygon()
    walk_u = Polygon()
    if walk:
        try:
            walk_u = unary_union(walk).difference(car_u).difference(bld_u).simplify(0.5)
        except Exception:
            walk_u = unary_union(walk)
    # Cap path poly count for draw budget
    path_polys = rings(pave_u, 0.5, min_area=3)[:400]
    walk_polys = rings(walk_u, 0.5, min_area=3)[:120]
    road_polys = rings(car_u, 0.6, min_area=4)[:80]

    # --- lawns (parks only, no woods fill) ---
    lawns = []
    for e in ways:
        t = e.get("tags") or {}
        if t.get("leisure") in ("park", "garden") or t.get("landuse") in ("grass", "recreation_ground"):
            g = poly_of(e)
            if g and not g.is_empty:
                g = g.intersection(SQ).difference(bld_u).difference(car_u)
                rs = rings(g, 0.3)
                if rs:
                    lawns.append({"kind": "grass", "r": rs})

    # --- trees (mapped only) ---
    trees, species = [], ["Street tree", "Park tree"]
    for e in nodes:
        t = e.get("tags") or {}
        if t.get("natural") != "tree":
            continue
        x, y = P(e["lat"], e["lon"])
        if abs(x) > half - 2 or abs(y) > half - 2:
            continue
        if not bld_u.is_empty and bld_u.contains(Point(x, y)):
            continue
        h = num(t.get("height"))
        trees.append([round(x, 2), round(y, 2), 0, str(h) if h else ""])

    # --- markings (OSM crossings only) + signals ---
    markings, furniture = [], []
    fi = 0
    for e in nodes:
        t = e.get("tags") or {}
        x, y = P(e["lat"], e["lon"])
        if abs(x) > half - 3 or abs(y) > half - 3:
            continue
        if t.get("highway") == "crossing" or t.get("crossing") in ("traffic_signals", "marked", "zebra", "uncontrolled"):
            # short zebra stub oriented east-west (kit draws stripes along segment)
            markings.append([[round(x - 3.5, 2), round(y, 2)], [round(x + 3.5, 2), round(y, 2)]])
        if t.get("highway") == "traffic_signals":
            furniture.append({"k": "signal", "x": round(x, 2), "y": round(y, 2), "i": fi})
            fi += 1
        if t.get("highway") == "bus_stop" or t.get("public_transport") == "platform":
            furniture.append({"k": "bus", "x": round(x, 2), "y": round(y, 2), "i": fi})
            fi += 1

    # Cap markings near center preference already small; hard cap
    if len(markings) > 160:
        markings = sorted(markings, key=lambda m: math.hypot(m[0][0], m[0][1]))[:160]

    unknown = sum(1 for b in out_b if b.get("h") is None and b.get("lv") is None)
    scene = {
        "meta": {
            "lat": lat0, "lon": lon0, "rotation": rot, "size": size, "half": half,
            "north": [math.sin(math.radians(rot)), math.cos(math.radians(rot)), 0],
            "drive": a.drive, "place": plot.get("place") or "",
            "osm_base": plot.get("osm_base") or "",
            "level": a.level,
            "fast_prep": True,
        },
        "corners": [[half, -half], [half, half], [-half, half], [-half, -half]],
        "buildings": out_b,
        "roads": road_polys,
        "paths": path_polys,
        "walk": walk_polys,
        "lawns": lawns,
        "water": [],
        "sand": [],
        "rails": rails[:300],
        "trees": trees,
        "species": species,
        "boats": [],
        "routes": [],
        "markings": markings,
        "centerlines": [],
        "furniture": furniture,
        "pois": [],
        "tactile": [],
    }

    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    json.dump(scene, open(a.out, "w"), ensure_ascii=False, separators=(",", ":"))
    print(
        f"Fast scene: {len(out_b)} buildings ({unknown} no height), "
        f"roads={len(scene['roads'])} paths={len(scene['paths'])} "
        f"trees={len(trees)} marks={len(markings)} furn={len(furniture)} "
        f"size={size}m → {a.out} ({os.path.getsize(a.out)//1024} KB)"
    )


if __name__ == "__main__":
    main()
