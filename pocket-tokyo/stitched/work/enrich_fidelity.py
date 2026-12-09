#!/usr/bin/env python3
"""Fidelity pass: fill missing heights, decks/bridges, trees, tactile, scramble paint,
subway mouths, platforms, bollards; cut cafe spam. Driven by OSM + neighbor heuristics
(Google Photorealistic bake used for terrain/palette already in city.json).
"""
from __future__ import annotations

import json
import math
import random
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LEVEL = 3.2


def load():
    scene = json.load(open(ROOT / "scene.json"))
    osm = json.load(open(ROOT / "osm.json"))
    plot = json.load(open(ROOT / "plot.json"))
    city = json.load(open(ROOT / "city.json"))
    return scene, osm, plot, city


def projector(plot, half):
    lat0, lon0 = plot["lat"], plot["lon"]
    rot = math.radians(plot["rotation"])
    kx = 111320 * math.cos(math.radians(lat0))
    ky = 110574
    cr, sr = math.cos(rot), math.sin(rot)

    def loc(lat, lon):
        e = (lon - lon0) * kx
        n = (lat - lat0) * ky
        return e * cr + n * sr, -e * sr + n * cr

    def in_plot(x, y, m=0):
        return abs(x) <= half - m and abs(y) <= half - m

    return loc, in_plot


def ring_area(ring):
    a = 0.0
    for i in range(len(ring)):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % len(ring)]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5


def centroid(ring):
    a = ring_area(ring) or 1
    cx = cy = 0.0
    for i in range(len(ring)):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % len(ring)]
        c = x1 * y2 - x2 * y1
        cx += (x1 + x2) * c
        cy += (y1 + y2) * c
    return cx / (6 * a), cy / (6 * a)


def num(v):
    try:
        return float(str(v).replace("m", "").replace(" ", ""))
    except Exception:
        return None


def fill_heights(scene):
    """Estimate missing h/lv from footprint + nearest known neighbors."""
    known = []
    for b in scene["buildings"]:
        h = b.get("h")
        lv = b.get("lv")
        if h is None and lv is not None:
            h = lv * LEVEL
        if h is None:
            continue
        cx, cy = centroid(b["ring"])
        known.append((cx, cy, h, ring_area(b["ring"])))

    filled = 0
    for b in scene["buildings"]:
        if b.get("h") is not None or b.get("lv") is not None:
            continue
        cx, cy = centroid(b["ring"])
        area = ring_area(b["ring"])
        # nearest known by distance, weight similar footprint
        scored = []
        for kx, ky, kh, ka in known:
            d = math.hypot(cx - kx, cy - ky) + 1.0
            ascore = 1 + abs(math.log((area + 1) / (ka + 1)))
            scored.append((d * ascale if (ascale := ascore) else d, kh))
        scored.sort()
        if scored:
            top = [h for _, h in scored[:5]]
            h = sum(top) / len(top)
        else:
            # footprint heuristic: larger pads → mid-rise Tokyo commercial
            if area > 800:
                h = 45
            elif area > 400:
                h = 28
            elif area > 150:
                h = 18
            else:
                h = 12
        # jitter ±8% so blocks don't look cloned
        h *= 0.92 + (hash(b["id"]) % 17) / 100
        b["h"] = round(h, 1)
        b["lv"] = round(h / LEVEL, 1)
        filled += 1
    return filled


def line_of_way(e, loc, in_plot, half):
    geom = e.get("geometry") or []
    pts = []
    for g in geom:
        x, y = loc(g["lat"], g["lon"])
        if abs(x) <= half and abs(y) <= half:
            pts.append([round(x, 2), round(y, 2)])
    return pts


def buffer_poly(pts, width):
    """Simple miter-ish strip polygon around a polyline."""
    if len(pts) < 2:
        return None
    left, right = [], []
    w = width / 2
    for i in range(len(pts)):
        if i == 0:
            dx, dy = pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]
        elif i == len(pts) - 1:
            dx, dy = pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]
        else:
            dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L, dx / L
        left.append([round(pts[i][0] + nx * w, 2), round(pts[i][1] + ny * w, 2)])
        right.append([round(pts[i][0] - nx * w, 2), round(pts[i][1] - ny * w, 2)])
    return left + list(reversed(right))


def add_decks_bridges(scene, osm, loc, in_plot, half):
    decks = scene.setdefault("decks", [])
    before = len(decks)
    for e in osm["elements"]:
        if e["type"] != "way":
            continue
        t = e.get("tags") or {}
        if t.get("bridge") != "yes" and t.get("man_made") != "bridge":
            continue
        hw = t.get("highway")
        if not hw and t.get("man_made") != "bridge":
            continue
        # skip true tunnels
        if t.get("tunnel") in ("yes", "building_passage"):
            continue
        pts = line_of_way(e, loc, in_plot, half)
        if len(pts) < 2:
            continue
        leng = sum(
            math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
            for i in range(1, len(pts))
        )
        if leng < 8:
            continue
        layer = num(t.get("layer")) or 1
        z = max(4.5, min(12.0, 4.5 + (layer - 1) * 3.5)) if layer > 0 else 5.5
        w = num(t.get("width")) or (4.5 if hw in ("footway", "path", "steps", "pedestrian") else 8.0)
        ring = buffer_poly(pts, w)
        if not ring or len(ring) < 4:
            continue
        decks.append(
            {
                "ring": ring,
                "z": round(z, 2),
                "kind": "foot" if hw in ("footway", "path", "steps", "pedestrian") else "road",
                "id": f"{e['type'][0]}{e['id']}",
                "len": round(leng, 1),
            }
        )
    # Prefer footbridges + longest road bridges (SVG budget)
    fresh = decks[before:]
    keep_foot = [d for d in fresh if d["kind"] == "foot"]
    keep_road = sorted([d for d in fresh if d["kind"] == "road"], key=lambda d: -d["len"])[:24]
    scene["decks"] = decks[:before] + keep_foot + keep_road
    for d in scene["decks"]:
        d.pop("len", None)
    return len(scene["decks"]) - before


def add_platforms(scene, osm, loc, in_plot, half):
    plats = scene.setdefault("platforms", [])
    before = len(plats)
    for e in osm["elements"]:
        if e["type"] != "way":
            continue
        t = e.get("tags") or {}
        if t.get("railway") != "platform" and t.get("public_transport") != "platform":
            continue
        geom = e.get("geometry") or []
        if len(geom) < 3:
            continue
        ring = []
        for g in geom:
            x, y = loc(g["lat"], g["lon"])
            if abs(x) <= half and abs(y) <= half:
                ring.append([round(x, 2), round(y, 2)])
        if len(ring) < 3:
            continue
        if ring[0] != ring[-1]:
            ring.append(ring[0])
        z = 1.1 if t.get("bridge") == "yes" or (num(t.get("layer") or 0) or 0) > 0 else 0.35
        plats.append({"ring": ring[:-1] if ring[0] == ring[-1] else ring, "z": z})
    return len(plats) - before


def add_furniture(scene, osm, loc, in_plot):
    existing = {(round(f["x"], 1), round(f["y"], 1), f["k"]) for f in scene["furniture"]}
    added = defaultdict(int)

    def add(k, x, y, **extra):
        key = (round(x, 1), round(y, 1), k)
        if key in existing or not in_plot(x, y, 2):
            return
        item = {"k": k, "x": round(x, 2), "y": round(y, 2), **extra}
        scene["furniture"].append(item)
        existing.add(key)
        added[k] += 1

    for e in osm["elements"]:
        if e["type"] != "node":
            continue
        t = e.get("tags") or {}
        x, y = loc(e["lat"], e["lon"])
        if t.get("railway") == "subway_entrance":
            add("subway_entrance", x, y, name=t.get("name", "") or t.get("ref", ""))
        elif t.get("amenity") == "vending_machine":
            add("vending", x, y)
        elif t.get("barrier") == "bollard":
            add("bollard", x, y)
        elif t.get("highway") == "street_lamp":
            add("lamp", x, y)
        elif t.get("amenity") == "waste_basket":
            add("bollard", x, y)  # small post stand-in
        elif t.get("highway") == "traffic_signals":
            add("signal", x, y)

    # Illustrative bollards at zebra ends (Tokyo scramble feel)
    for m in scene.get("markings") or []:
        if len(m) < 2:
            continue
        for p in (m[0], m[-1]):
            if hash(str(p)) % 3 == 0:
                add("bollard", p[0], p[1])

    # Cut cafe spam: keep at most 40, prefer ones near walk
    cafes = [f for f in scene["furniture"] if f["k"] == "cafe"]
    others = [f for f in scene["furniture"] if f["k"] != "cafe"]
    random.seed(42)
    if len(cafes) > 40:
        cafes = random.sample(cafes, 40)
        for i, f in enumerate(cafes):
            f["i"] = i
    scene["furniture"] = others + cafes
    added["cafe_kept"] = len(cafes)
    return dict(added)


def add_trees(scene, osm, loc, in_plot, half):
    trees = scene.get("trees") or []
    species = scene.get("species") or ["Street tree", "Park tree", "Woodland"]
    if "Street tree" not in species:
        species.append("Street tree")
    if "Park tree" not in species:
        species.append("Park tree")
    si_street = species.index("Street tree")
    si_park = species.index("Park tree")
    have = [(t[0], t[1]) for t in trees]
    before = len(trees)

    def place(x, y, sp, h=""):
        if not in_plot(x, y, 4):
            return
        if any(math.hypot(x - a, y - b) < 6 for a, b in have):
            return
        # not inside building
        for b in scene["buildings"]:
            # rough bbox reject
            xs = [p[0] for p in b["ring"]]
            ys = [p[1] for p in b["ring"]]
            if min(xs) <= x <= max(xs) and min(ys) <= y <= max(ys):
                # point-in-poly
                inside = False
                r = b["ring"]
                for i in range(len(r)):
                    x1, y1 = r[i]
                    x2, y2 = r[(i + 1) % len(r)]
                    if ((y1 > y) != (y2 > y)) and (
                        x < (x2 - x1) * (y - y1) / ((y2 - y1) or 1e-9) + x1
                    ):
                        inside = not inside
                if inside:
                    return
        trees.append([round(x, 2), round(y, 2), sp, h])
        have.append((x, y))

    for e in osm["elements"]:
        if e["type"] != "node":
            continue
        t = e.get("tags") or {}
        if t.get("natural") != "tree":
            continue
        x, y = loc(e["lat"], e["lon"])
        place(x, y, si_street, str(num(t.get("height")) or ""))

    # Park scatter on lawns
    for lawn in scene.get("lawns") or []:
        rings = lawn.get("r") or lawn
        if not rings:
            continue
        outer = rings[0] if isinstance(rings[0][0], list) else rings
        xs = [p[0] for p in outer]
        ys = [p[1] for p in outer]
        if not xs:
            continue
        for _ in range(max(3, int(ring_area(outer) / 80))):
            x = random.uniform(min(xs), max(xs))
            y = random.uniform(min(ys), max(ys))
            place(x, y, si_park, "")

    # Street trees along pavement edges of long ped routes
    for r in scene.get("routes") or []:
        if r.get("kind") != "ped":
            continue
        pts = r.get("p") or []
        if len(pts) < 2:
            continue
        dist = 0.0
        for i in range(1, len(pts)):
            a, b = pts[i - 1], pts[i]
            seg = math.hypot(b[0] - a[0], b[1] - a[1])
            dist += seg
            if dist < 14:
                continue
            dist = 0
            dx, dy = b[0] - a[0], b[1] - a[1]
            L = math.hypot(dx, dy) or 1
            nx, ny = -dy / L, dx / L
            place(a[0] + nx * 1.2, a[1] + ny * 1.2, si_street, "")

    scene["trees"] = trees
    scene["species"] = species
    return len(trees) - before


def add_tactile_and_scramble(scene, osm, loc, in_plot, half):
    tactile = scene.setdefault("tactile", [])
    before_t = len(tactile)
    # Yellow tenji strips across tactile crossings
    for e in osm["elements"]:
        if e["type"] != "node":
            continue
        t = e.get("tags") or {}
        if t.get("tactile_paving") != "yes":
            continue
        if not (t.get("highway") == "crossing" or t.get("crossing")):
            continue
        x, y = loc(e["lat"], e["lon"])
        if not in_plot(x, y, 5):
            continue
        # short strip oriented toward nearest centerline
        best = None
        bd = 1e9
        for c in scene.get("centerlines") or []:
            line = c.get("p") or []
            for i in range(1, len(line)):
                a, b = line[i - 1], line[i]
                dx, dy = b[0] - a[0], b[1] - a[1]
                L2 = dx * dx + dy * dy or 1
                tt = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2))
                qx, qy = a[0] + dx * tt, a[1] + dy * tt
                d = math.hypot(x - qx, y - qy)
                if d < bd:
                    bd = d
                    best = (qx, qy, dx, dy, math.hypot(dx, dy) or 1)
        if not best or bd > 10:
            continue
        qx, qy, dx, dy, L = best
        nx, ny = -dy / L, dx / L
        # strip along sidewalk approach (perpendicular to road)
        tactile.append(
            {
                "p": [
                    [round(qx - nx * 1.2, 2), round(qy - ny * 1.2, 2)],
                    [round(qx - nx * 4.5, 2), round(qy - ny * 4.5, 2)],
                ]
            }
        )
        tactile.append(
            {
                "p": [
                    [round(qx + nx * 1.2, 2), round(qy + ny * 1.2, 2)],
                    [round(qx + nx * 4.5, 2), round(qy + ny * 4.5, 2)],
                ]
            }
        )

    # Scramble diagonal paint near station (center of plot ~ scramble)
    # Add X diagonals on largest nearby crossings cluster
    scramble_added = 0
    # Find markings near origin (scramble is near center of our plot)
    near = []
    for m in scene.get("markings") or []:
        if len(m) < 2:
            continue
        mx = (m[0][0] + m[1][0]) / 2
        my = (m[0][1] + m[1][1]) / 2
        if math.hypot(mx, my) < 90:
            near.append(m)
    if len(near) >= 4:
        # bounding box diagonals
        xs = [p[0] for m in near for p in m]
        ys = [p[1] for m in near for p in m]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        # diagonal zebra lines
        for k in range(8):
            t0 = k / 8
            scene["markings"].append(
                [
                    [round(x0 + (x1 - x0) * t0, 2), round(y0, 2)],
                    [round(x0 + (x1 - x0) * t0 + (x1 - x0) * 0.08, 2), round(y1, 2)],
                ]
            )
            scene["markings"].append(
                [
                    [round(x0, 2), round(y0 + (y1 - y0) * t0, 2)],
                    [round(x1, 2), round(y0 + (y1 - y0) * t0 + (y1 - y0) * 0.08, 2)],
                ]
            )
            scramble_added += 2

    return len(tactile) - before_t, scramble_added


def add_lane_arrows(scene):
    """Extra stop-line style markings on primary centerlines near crossings."""
    added = 0
    for c in scene.get("centerlines") or []:
        pts = c.get("p") or []
        if len(pts) < 3:
            continue
        Ltot = sum(
            math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
            for i in range(1, len(pts))
        )
        if Ltot < 40:
            continue
        # mid-segment short cross hatch as stop suggestion every ~55m
        acc = 0
        for i in range(1, len(pts)):
            a, b = pts[i - 1], pts[i]
            seg = math.hypot(b[0] - a[0], b[1] - a[1])
            acc += seg
            if acc < 55:
                continue
            acc = 0
            dx, dy = b[0] - a[0], b[1] - a[1]
            L = math.hypot(dx, dy) or 1
            nx, ny = -dy / L, dx / L
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            scene["markings"].append(
                [
                    [round(mx - nx * 3.2, 2), round(my - ny * 3.2, 2)],
                    [round(mx + nx * 3.2, 2), round(my + ny * 3.2, 2)],
                ]
            )
            added += 1
    return added


def update_city_styles(city, scene):
    city["styles"]["default"]["rooftop"] = True
    city["styles"]["default"]["parapet"] = 0.55
    # sync levels onto overrides for filled heights
    id_h = {b["id"]: b for b in scene["buildings"]}
    for bid, ov in city.get("buildings", {}).items():
        b = id_h.get(bid)
        if not b:
            continue
        h = b.get("h")
        lv = b.get("lv")
        if h:
            ov["levels"] = round(h / LEVEL, 1)
        elif lv:
            ov["levels"] = lv
        if (h or 0) >= 32 or (lv or 0) >= 10:
            ov["rooftop"] = True
        city["buildings"][bid] = ov
    notes = [n for n in city.get("notes") or [] if n.get("title") != "Full fidelity pass"]
    notes.insert(
        0,
        {
            "title": "Full fidelity pass",
            "text": "Heights filled for unknown buildings; elevated bridge decks; rail platforms; subway mouths; tactile strips; scramble diagonals; street/park trees; bollards/vending; rooftop plant; cafe spam cut. Illustrated Pocket City — not photogrammetry mesh.",
        },
    )
    city["notes"] = notes


def main():
    scene, osm, plot, city = load()
    half = scene["meta"]["half"]
    loc, in_plot = projector(plot, half)
    random.seed(7)

    stats = {}
    stats["heights"] = fill_heights(scene)
    stats["decks"] = add_decks_bridges(scene, osm, loc, in_plot, half)
    stats["platforms"] = add_platforms(scene, osm, loc, in_plot, half)
    stats["furniture"] = add_furniture(scene, osm, loc, in_plot)
    stats["trees"] = add_trees(scene, osm, loc, in_plot, half)
    t, sc = add_tactile_and_scramble(scene, osm, loc, in_plot, half)
    stats["tactile"] = t
    stats["scramble"] = sc
    stats["lane_marks"] = add_lane_arrows(scene)
    update_city_styles(city, scene)

    # still zero?
    stats["still_unknown"] = sum(
        1 for b in scene["buildings"] if b.get("h") is None and b.get("lv") is None
    )
    stats["trees_total"] = len(scene["trees"])
    stats["furniture_total"] = len(scene["furniture"])
    stats["decks_total"] = len(scene.get("decks") or [])
    stats["platforms_total"] = len(scene.get("platforms") or [])
    stats["markings"] = len(scene["markings"])

    json.dump(scene, open(ROOT / "scene.json", "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(city, open(ROOT / "city.json", "w"), ensure_ascii=False, indent=2)
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
