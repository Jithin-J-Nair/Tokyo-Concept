#!/usr/bin/env python3
"""Pocket Tokyo rulebook gate. Exit 0 only if checks pass. See ../../RULEBOOK.md."""
from __future__ import annotations

import json
import math
import sys
from collections import Counter
from pathlib import Path

from shapely.geometry import Polygon

WORK = Path(__file__).resolve().parent
ROOT = WORK.parents[1]  # pocket-tokyo
LANDMARKS = {
    55895868: "Shibuya 109",
    617560918: "Scramble Square",
    136691386: "Q-FRONT",
    116806281: "MAGNET",
    451564412: "Parco",
    55588118: "Fukuras",
}


def prep_P(plot):
    lat0, lon0, rot = plot["lat"], plot["lon"], plot["rotation"]
    kx = 111320 * math.cos(math.radians(lat0))
    ky = 110574
    cr, sr = math.cos(math.radians(-rot)), math.sin(math.radians(-rot))

    def P(lat, lon):
        x, y = (lon - lon0) * kx, (lat - lat0) * ky
        return (x * cr - y * sr, x * sr + y * cr)

    return P


def main() -> int:
    errs = []
    warns = []
    scene = json.load(open(WORK / "scene.json"))
    city = json.load(open(WORK / "city.json"))
    plot = json.load(open(WORK / "plot.json"))
    osm = json.load(open(WORK / "osm.json"))
    P = prep_P(plot)
    by = {b["id"]: b for b in scene["buildings"]}
    osm_ways = {
        e["id"]: e
        for e in osm["elements"]
        if e["type"] == "way" and e.get("geometry")
    }

    # --- A2/A3 landmark alignment ---
    for wid, name in LANDMARKS.items():
        bid = f"w{wid}"
        if bid not in by:
            warns.append(f"landmark {name} ({bid}) outside current plot")
            continue
        e = osm_ways.get(wid)
        if not e:
            errs.append(f"landmark {name}: missing OSM way in osm.json")
            continue
        try:
            op = Polygon([P(p["lat"], p["lon"]) for p in e["geometry"]]).buffer(0)
            sp = Polygon(by[bid]["ring"]).buffer(0)
        except Exception as ex:
            errs.append(f"landmark {name}: polygon error {ex}")
            continue
        d = math.hypot(op.centroid.x - sp.centroid.x, op.centroid.y - sp.centroid.y)
        h = op.hausdorff_distance(sp)
        if d > 0.5:
            errs.append(f"landmark {name}: centroid error {d:.2f} m (>0.5)")
        if h > 1.0:
            errs.append(f"landmark {name}: hausdorff {h:.2f} m (>1)")

    # --- A5 marking spam ---
    n_mark = len(scene.get("markings") or [])
    if n_mark > 180:
        errs.append(f"markings spam: {n_mark} (>180)")
    if scene.get("tactile"):
        warns.append(f"tactile extras present: {len(scene['tactile'])} (prefer empty unless designed)")

    # --- A6 glass wash ---
    fac = Counter((city.get("buildings") or {}).get(b["id"], {}).get("facade") or city["styles"]["default"].get("facade") for b in scene["buildings"])
    # count explicit glass overrides
    n_glass = sum(1 for ov in (city.get("buildings") or {}).values() if ov.get("facade") == "glass")
    if n_glass > 40:
        errs.append(f"glass wash: {n_glass} glass overrides (>40)")

    # --- A8 furniture ---
    kinds = Counter(f["k"] for f in scene.get("furniture") or [])
    if kinds.get("cafe", 0) > 50:
        errs.append(f"cafe spam: {kinds['cafe']} (>50)")
    if kinds.get("bollard", 0) > 50:
        errs.append(f"bollard spam: {kinds['bollard']} (>50)")

    # --- heights ---
    unknown = sum(1 for b in scene["buildings"] if b.get("h") is None and b.get("lv") is None)
    if unknown > 0:
        warns.append(f"{unknown} buildings without h/lv (will use style defaults)")

    # --- plot vs osm coverage hint ---
    half = scene["meta"]["half"]
    if abs(scene["meta"]["size"] - plot["size"]) > 0.1:
        errs.append("scene.meta.size != plot.size")

    print("RULEBOOK CHECK")
    print(f"  plot size={plot['size']} rot={plot['rotation']} buildings={len(scene['buildings'])}")
    print(f"  markings={n_mark} furniture={dict(kinds)} glass_overrides={n_glass}")
    for w in warns:
        print("  WARN:", w)
    if errs:
        for e in errs:
            print("  FAIL:", e)
        return 1
    print("  PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
