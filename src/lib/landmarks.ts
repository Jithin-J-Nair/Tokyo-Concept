export type Landmark = {
  id: string;
  name: string;
  blurb: string;
  /** World position matching the stand-in GLB layout (replace when using a real model). */
  position: [number, number, number];
};

export const LANDMARKS: Landmark[] = [
  {
    id: "tokyo-tower",
    name: "Tokyo Tower",
    blurb: "Orange lattice landmark over Minato.",
    position: [-8, 24, 18],
  },
  {
    id: "shibuya",
    name: "Shibuya Crossing",
    blurb: "The scramble — dense mid-rises and neon edges.",
    position: [-22, 8, -16],
  },
  {
    id: "skytree",
    name: "Tokyo Skytree",
    blurb: "Tallest needle on the east side of the map.",
    position: [26, 36, -22],
  },
];
