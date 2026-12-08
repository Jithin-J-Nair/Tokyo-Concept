/** Shibuya Crossing — map origin after PLATEAU reorientation. */
export const ORIGIN = {
  latDeg: 35.6595,
  lonDeg: 139.7004,
  lat: (35.6595 * Math.PI) / 180,
  lon: (139.7004 * Math.PI) / 180,
};

/**
 * Shibuya-ku LOD1 buildings (Project PLATEAU).
 * LOD1 = height-extruded boxes — denser and more map-like for v1 than sparse LOD2 fragments.
 */
export const SHIBUYA_TILESET =
  "https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/13113-bldg-lod1-texture-latest/tileset.json";

/**
 * ReorientationPlugin frame: +X west, +Y up, +Z north.
 * Convert east/north/up metres into that local frame.
 */
export function enuToLocal(
  east: number,
  north: number,
  up = 0,
): [number, number, number] {
  return [-east, up, north];
}

export type Landmark = {
  id: string;
  name: string;
  blurb: string;
  /** Metres east / north of Shibuya Crossing. */
  east: number;
  north: number;
  pinHeight: number;
};

export const LANDMARKS: Landmark[] = [
  {
    id: "crossing",
    name: "Shibuya Crossing",
    blurb: "The scramble — center of the map.",
    east: 0,
    north: 0,
    pinHeight: 45,
  },
  {
    id: "sky",
    name: "Shibuya Sky",
    blurb: "Scramble Square rooftop above the crossing.",
    east: 120,
    north: -90,
    pinHeight: 230,
  },
  {
    id: "miyashita",
    name: "Miyashita Park",
    blurb: "Park and retail deck on Meiji-dori.",
    east: 280,
    north: 220,
    pinHeight: 40,
  },
];
