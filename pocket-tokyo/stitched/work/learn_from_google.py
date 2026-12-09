#!/usr/bin/env python3
"""Learn tree positions, terrain, wall/roof colours from Google Photorealistic bake tiles
and apply them to the Pocket City scene (illustrated, location-matched)."""
from __future__ import annotations

import json
import math
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
BAKE = ROOT / "tokyo-bake"
WORK = Path(__file__).resolve().parent
LEVEL = 3.2


def load():
    bp = json.load(open(BAKE / "blueprint.json"))
    scene = json.load(open(WORK / "scene.json"))
    city = json.load(open(WORK / "city.json"))
    plot = json.load(open(WORK / "plot.json"))
    return bp, scene, city, plot


def pocket_xy(lat, lon, plot, half):
    lat0, lon0 = plot["lat"], plot["lon"]
    rot = math.radians(plot["rotation"])
    kx = 111320 * math.cos(math.radians(lat0))
    ky = 110574
    e = (lon - lon0) * kx
    n = (lat - lat0) * ky
    cr, sr = math.cos(rot), math.sin(rot)
    x = e * cr + n * sr
    y = -e * sr + n * cr
    return x, y


def in_plot(x, y, half, m=3):
    return abs(x) <= half - m and abs(y) <= half - m


def tiles_for_plot(bp, plot, half):
    lat0, lon0 = plot["lat"], plot["lon"]
    kx = 111320 * math.cos(math.radians(lat0))
    ky = 110574
    out = []
    for t in bp["tiles"]:
        dlat = (t["center"]["lat"] - lat0) * ky
        dlon = (t["center"]["lon"] - lon0) * kx
        if abs(dlat) < half + 80 and abs(dlon) < half + 80:
            fp = BAKE / "tiles" / t["filename"]
            if fp.exists():
                out.append((t, fp))
    return out


def pixel_to_latlon(t, px, py, size=2048):
    """Approx ground UV from iso capture using tile WGS bounds.
    Image top ≈ north of tile bounds, left ≈ west (bake pans west→east)."""
    b = t["bounds"]
    u = px / (size - 1)
    v = py / (size - 1)
    lon = b["west"] + u * (b["east"] - b["west"])
    lat = b["north"] - v * (b["north"] - b["south"])
    return lat, lon


def extract_trees(tiles, plot, half):
    """Green canopy blobs from Google bake → pocket local tree points."""
    pts = []
    for t, fp in tiles:
        im = np.array(Image.open(fp).convert("RGB"))
        # downsample for speed
        step = 4
        h, w, _ = im.shape
        visited = np.zeros((h // step + 1, w // step + 1), dtype=bool)
        for yi in range(0, h, step):
            for xi in range(0, w, step):
                r, g, b = map(int, im[yi, xi])
                # canopy: green-dominant, mid value (not grass lawn flat, not neon)
                if g < 45 or g > 210:
                    continue
                if g <= r + 8 or g <= b + 5:
                    continue
                if abs(r - b) > 70:
                    continue
                # skip very top sky strip
                if yi < h * 0.04:
                    continue
                cy, cx = yi // step, xi // step
                if visited[cy, cx]:
                    continue
                # flood small blob
                stack = [(yi, xi)]
                cells = []
                while stack and len(cells) < 500:
                    yy, xx = stack.pop()
                    if yy < 0 or xx < 0 or yy >= h or xx >= w:
                        continue
                    cy2, cx2 = yy // step, xx // step
                    if visited[cy2, cx2]:
                        continue
                    rr, gg, bb = map(int, im[yy, xx])
                    if not (gg > rr + 8 and gg > bb + 5 and 45 < gg < 210):
                        continue
                    visited[cy2, cx2] = True
                    cells.append((xx, yy))
                    for dy, dx in ((0, step), (0, -step), (step, 0), (-step, 0)):
                        stack.append((yy + dy, xx + dx))
                if len(cells) < 4 or len(cells) > 450:
                    continue
                mx = sum(c[0] for c in cells) / len(cells)
                my = sum(c[1] for c in cells) / len(cells)
                lat, lon = pixel_to_latlon(t, mx, my, w)
                x, y = pocket_xy(lat, lon, plot, half)
                if in_plot(x, y, half, 6):
                    pts.append((round(x, 2), round(y, 2), len(cells)))
    # NMS
    pts.sort(key=lambda p: -p[2])
    kept = []
    for x, y, s in pts:
        if any(math.hypot(x - a, y - b) < 7 for a, b, _ in kept):
            continue
        kept.append((x, y, s))
    return kept


def sample_building_colors(tiles, scene, plot, half):
    """For each building centroid, sample Google tile colours → wall + roof."""
    # preload tiles as arrays + bounds
    loaded = []
    for t, fp in tiles:
        im = np.array(Image.open(fp).convert("RGB"))
        loaded.append((t, im))

    def sample_at(lat, lon):
        # find tile containing point
        for t, im in loaded:
            b = t["bounds"]
            if not (b["south"] <= lat <= b["north"] and b["west"] <= lon <= b["east"]):
                continue
            h, w, _ = im.shape
            u = (lon - b["west"]) / (b["east"] - b["west"])
            v = (b["north"] - lat) / (b["north"] - b["south"])
            px = int(np.clip(u * (w - 1), 0, w - 1))
            # facade band sits lower in iso than pure nadir — sample mid-lower
            py = int(np.clip(v * (h - 1) * 0.55 + h * 0.35, 0, h - 1))
            # sample patch
            patch = im[max(0, py - 6) : py + 7, max(0, px - 6) : px + 7]
            if patch.size == 0:
                continue
            # roof-ish: darker / upper relative sample
            py_r = int(np.clip(v * (h - 1) * 0.4 + h * 0.2, 0, h - 1))
            roof = im[max(0, py_r - 4) : py_r + 5, max(0, px - 4) : px + 5]
            return patch.reshape(-1, 3), roof.reshape(-1, 3)
        return None, None

    def hex_of(rgb):
        return "#{:02x}{:02x}{:02x}".format(*[int(x) for x in rgb])

    def median_rgb(arr):
        return np.median(arr, axis=0)

    def classify_glass(rgb):
        r, g, b = rgb
        if b > r + 8 and b >= g - 5 and 40 < b < 160:
            return True
        return False

    out = {}
    for bld in scene["buildings"]:
        # centroid from ring
        ring = bld["ring"]
        cx = sum(p[0] for p in ring) / len(ring)
        cy = sum(p[1] for p in ring) / len(ring)
        # pocket → latlon
        lat0, lon0 = plot["lat"], plot["lon"]
        rot = math.radians(plot["rotation"])
        kx = 111320 * math.cos(math.radians(lat0))
        ky = 110574
        cr, sr = math.cos(rot), math.sin(rot)
        # inverse: e = x*cr - y*sr; n = x*sr + y*cr
        e = cx * cr - cy * sr
        n = cx * sr + cy * cr
        lon = lon0 + e / kx
        lat = lat0 + n / ky
        facade, roof = sample_at(lat, lon)
        if facade is None:
            continue
        # filter out extreme green (trees) and sky
        def clean(arr):
            keep = []
            for r, g, b in arr:
                mx = max(r, g, b)
                if mx > 245 and min(r, g, b) > 220:
                    continue
                if g > r + 25 and g > b + 20:
                    continue
                keep.append((r, g, b))
            return np.array(keep) if keep else arr

        facade = clean(facade)
        roof = clean(roof)
        fm = median_rgb(facade)
        rm = median_rgb(roof)
        # second wall tone: slight darker
        wall = [hex_of(fm), hex_of(np.clip(fm * 0.88, 0, 255))]
        flat_roof = hex_of(np.clip(rm * 0.75, 0, 255))
        h = bld.get("h") or (bld.get("lv") or 0) * LEVEL or 0
        strongly_glass = classify_glass(fm) and (fm[2] > fm[0] + 18)
        cool_tower = h >= 50 and fm[2] >= fm[0]
        # Curtain glass when Google sample is clearly blue glass, or a cool mega-tower
        if strongly_glass or cool_tower:
            gcol = [
                hex_of([fm[0] * 0.45, fm[1] * 0.55, min(255, fm[2] * 0.85 + 40)]),
                hex_of([fm[0] * 0.35, fm[1] * 0.45, min(255, fm[2] * 0.75 + 30)]),
                "#374b69",
            ]
            facade_kind = "glass"
        elif h >= 24:
            gcol = [
                hex_of(np.clip(fm * 0.7 + np.array([40, 55, 70]), 0, 255)),
                "#697387",
                "#a5afb9",
            ]
            facade_kind = "office"
        else:
            # illustrated window glass still cool, walls keep Google wall paint
            gcol = ["#697387", "#a5afb9", "#556987"]
            # warm concrete / cream / charcoal from sample
            facade_kind = "apartment" if h >= 14 else "modern"
        out[bld["id"]] = {
            "wall": wall,
            "flatRoof": flat_roof,
            "glass": gcol,
            "facade": facade_kind,
            "frame": "#2a323c" if facade_kind == "glass" else "#3a4550",
        }
    return out


def sample_terrain(tiles):
    road, pave, ground = [], [], []
    for t, fp in tiles:
        im = np.array(Image.open(fp).convert("RGB"))[::6, ::6]
        for row in im:
            for r, g, b in row:
                r, g, b = int(r), int(g), int(b)
                mx, mn = max(r, g, b), min(r, g, b)
                s = 0 if mx == 0 else (mx - mn) / mx
                if s < 0.12 and 40 < mx < 100:
                    road.append((r, g, b))
                elif s < 0.16 and 100 < mx < 170 and abs(r - g) < 30:
                    pave.append((r, g, b))
                elif s < 0.14 and 130 < mx < 200:
                    ground.append((r, g, b))

    def med(samples, fallback):
        if not samples:
            return fallback
        m = np.median(np.array(samples), axis=0)
        return "#{:02x}{:02x}{:02x}".format(*[int(x) for x in m])

    return {
        "road": med(road, "#5c5c64"),
        "pavement": med(pave, "#9aa3ab"),
        "walk": med(pave, "#a8aeb4"),
        "ground": med(ground, "#8a929a"),
        "slab": med(pave, "#7d8791"),
    }


def apply_trees(scene, google_trees):
    species = scene.get("species") or ["Street tree", "Park tree", "Woodland"]
    if "Google canopy" not in species:
        species.append("Google canopy")
    si = species.index("Google canopy")
    # keep a few OSM natural trees that are far from Google hits
    old = scene.get("trees") or []
    kept_osm = []
    for t in old:
        x, y = t[0], t[1]
        if any(math.hypot(x - gx, y - gy) < 8 for gx, gy, _ in google_trees):
            continue
        # only keep if tagged as real mapped (species index 0 often street) and sparse
        if len(kept_osm) < 20 and math.hypot(x, y) < 280:
            kept_osm.append([x, y, t[2] if len(t) > 2 else 0, t[3] if len(t) > 3 else ""])
    new = [[x, y, si, ""] for x, y, _ in google_trees]
    scene["trees"] = new + kept_osm
    scene["species"] = species
    return len(new), len(kept_osm)


def apply_building_colors(city, colors, scene):
    for bid, col in colors.items():
        ov = city.setdefault("buildings", {}).setdefault(bid, {})
        ov["wall"] = col["wall"]
        ov["flatRoof"] = col["flatRoof"]
        ov["glass"] = col["glass"]
        ov["frame"] = col["frame"]
        b = next((x for x in scene["buildings"] if x["id"] == bid), None)
        h = (b or {}).get("h") or ((b or {}).get("lv") or 0) * LEVEL
        kind = col["facade"]
        ov["facade"] = kind
        if kind == "glass":
            ov["bay"] = 2.1
            ov["mullion"] = 0.07
            ov["spandrel"] = 0.24
            ov["rooftop"] = True
        elif kind == "office":
            ov["bay"] = 2.5
            ov["rooftop"] = True
        else:
            ov["bay"] = ov.get("bay", 3.0)
            ov["rooftop"] = True if h >= 20 else ov.get("rooftop", True)
            if kind == "apartment":
                ov["balcony"] = True
        city["buildings"][bid] = ov


def main():
    bp, scene, city, plot = load()
    half = scene["meta"]["half"]
    tiles = tiles_for_plot(bp, plot, half)
    print(f"tiles: {len(tiles)} {[t['id'] for t,_ in tiles]}")

    trees = extract_trees(tiles, plot, half)
    print(f"google trees: {len(trees)}")
    n_g, n_o = apply_trees(scene, trees)
    print(f"applied trees google={n_g} osm_kept={n_o}")

    terrain = sample_terrain(tiles)
    city["palette"].update(terrain)
    city["palette"]["tactile"] = "#e8c84a"
    city["palette"]["platform"] = "#aeb6bc"
    city["palette"]["rail"] = "#6a6e74"
    city["palette"]["subway"] = "#5a6a7a"
    print("terrain", terrain)

    colors = sample_building_colors(tiles, scene, plot, half)
    print(f"building colour samples: {len(colors)}")
    apply_building_colors(city, colors, scene)

    # roofs default dark like Google mechanical roofs
    city["styles"]["default"]["flatRoof"] = terrain.get("slab", "#34343c")
    city["styles"]["default"]["rooftop"] = True
    city["styles"]["default"]["parapet"] = 0.6

    notes = [n for n in city.get("notes") or [] if n.get("title") != "Google location match"]
    notes.insert(
        0,
        {
            "title": "Google location match",
            "text": f"Trees placed from Google Photorealistic canopy blobs on bake tiles ({', '.join(t['id'] for t,_ in tiles)}); wall/roof colours sampled at building footprints; terrain asphalt/pavement from the same mesh captures.",
            "links": [
                {
                    "label": "Google Photorealistic 3D Tiles",
                    "url": "https://developers.google.com/maps/documentation/tile",
                }
            ],
        },
    )
    city["notes"] = notes

    json.dump(scene, open(WORK / "scene.json", "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(city, open(WORK / "city.json", "w"), ensure_ascii=False, indent=2)

    fac = Counter(city["buildings"][b].get("facade") for b in colors)
    print("facades from google", fac.most_common())
    print("trees total", len(scene["trees"]))


if __name__ == "__main__":
    main()
