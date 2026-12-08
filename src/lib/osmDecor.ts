import { SHIBUYA_BBOX, latLonToLocal } from "@/lib/geo";
import { buildFallbackDecor } from "@/lib/shibuyaDecorFallback";

export type RoadSegment = {
  a: [number, number, number];
  b: [number, number, number];
  width: number;
};

export type DecorData = {
  roads: RoadSegment[];
  trees: [number, number, number][];
};

const WIDTH: Record<string, number> = {
  trunk: 14,
  primary: 12,
  secondary: 9,
  tertiary: 7,
  residential: 5,
  unclassified: 5,
  pedestrian: 4,
  living_street: 4,
  service: 3.5,
};

const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

function overpassQuery() {
  const { south, west, north, east } = SHIBUYA_BBOX;
  return `
[out:json][timeout:40];
(
  way["highway"~"^(trunk|primary|secondary|tertiary|residential|unclassified|pedestrian|living_street|service)$"](${south},${west},${north},${east});
  node["natural"="tree"](${south},${west},${north},${east});
  way["leisure"="park"](${south},${west},${north},${east});
);
out body;
>;
out skel qt;
`.trim();
}

async function fetchFromOverpass(): Promise<DecorData> {
  let lastError: unknown;
  for (const url of MIRRORS) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(url, {
        method: "POST",
        body: overpassQuery(),
        headers: { "Content-Type": "text/plain" },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      const json = await res.json();
      return parseOverpass(json);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error("Overpass failed");
}

function parseOverpass(json: {
  elements?: Array<Record<string, unknown>>;
}): DecorData {
  const nodes = new Map<number, { lat: number; lon: number }>();
  for (const el of json.elements ?? []) {
    if (el.type === "node") {
      nodes.set(el.id as number, {
        lat: el.lat as number,
        lon: el.lon as number,
      });
    }
  }

  const roads: RoadSegment[] = [];
  const trees: [number, number, number][] = [];
  const parkPolys: { lat: number; lon: number }[][] = [];

  for (const el of json.elements ?? []) {
    if (el.type === "node" && (el.tags as { natural?: string })?.natural === "tree") {
      trees.push(latLonToLocal(el.lat as number, el.lon as number, 0));
      continue;
    }
    if (el.type !== "way" || !Array.isArray(el.nodes)) continue;

    const pts = (el.nodes as number[])
      .map((id) => nodes.get(id))
      .filter(Boolean) as { lat: number; lon: number }[];

    const tags = (el.tags ?? {}) as Record<string, string>;
    if (tags.leisure === "park") {
      parkPolys.push(pts);
      continue;
    }

    const highway = tags.highway;
    if (!highway) continue;
    const width = WIDTH[highway] ?? 5;
    for (let i = 0; i < pts.length - 1; i++) {
      roads.push({
        a: latLonToLocal(pts[i].lat, pts[i].lon, 0.15),
        b: latLonToLocal(pts[i + 1].lat, pts[i + 1].lon, 0.15),
        width,
      });
    }
  }

  for (const poly of parkPolys) {
    if (poly.length < 3) continue;
    let minLat = Infinity,
      maxLat = -Infinity,
      minLon = Infinity,
      maxLon = -Infinity;
    for (const p of poly) {
      minLat = Math.min(minLat, p.lat);
      maxLat = Math.max(maxLat, p.lat);
      minLon = Math.min(minLon, p.lon);
      maxLon = Math.max(maxLon, p.lon);
    }
    for (let i = 0; i < 8; i++) {
      const lat = minLat + (((i * 37) % 100) / 100) * (maxLat - minLat);
      const lon = minLon + (((i * 53) % 100) / 100) * (maxLon - minLon);
      trees.push(latLonToLocal(lat, lon, 0));
    }
  }

  return {
    roads: roads.slice(0, 4000),
    trees: trees.slice(0, 800),
  };
}

/** Prefer live OSM; always fall back so décor never disappears. */
export async function fetchShibuyaDecor(): Promise<DecorData> {
  try {
    return await fetchFromOverpass();
  } catch {
    return buildFallbackDecor();
  }
}
