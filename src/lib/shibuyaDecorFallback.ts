import type { DecorData, RoadSegment } from "@/lib/osmDecor";
import { enuToLocal } from "@/lib/tokyo";

/** Local décor when Overpass is unreachable — denser near the scramble. */
export function buildFallbackDecor(): DecorData {
  const roads: RoadSegment[] = [];
  const trees: [number, number, number][] = [];

  const addRoad = (
    e0: number,
    n0: number,
    e1: number,
    n1: number,
    width: number,
  ) => {
    roads.push({
      a: enuToLocal(e0, n0, 0.15),
      b: enuToLocal(e1, n1, 0.15),
      width,
    });
  };

  // Major corridors around Shibuya Crossing (metres east/north of origin)
  addRoad(-40, -220, -40, 420, 12); // Meiji-dori-ish
  addRoad(-180, 30, 260, 30, 11); // scramble E-W
  addRoad(-160, -160, 200, 220, 10); // diagonal
  addRoad(-200, 180, 240, -140, 10); // crossing diagonal
  addRoad(120, -240, 120, 360, 9);
  addRoad(-220, -80, 280, -80, 8);
  addRoad(-220, 160, 280, 160, 8);
  addRoad(280, -200, 280, 300, 8);

  // Secondary grid
  for (let e = -280; e <= 320; e += 40) {
    if (Math.abs(e + 40) < 8 || Math.abs(e - 120) < 8 || Math.abs(e - 280) < 8)
      continue;
    addRoad(e, -260, e, 380, 5);
  }
  for (let n = -240; n <= 360; n += 40) {
    if (Math.abs(n - 30) < 8 || Math.abs(n + 80) < 8 || Math.abs(n - 160) < 8)
      continue;
    addRoad(-280, n, 320, n, 5);
  }

  // Miyashita / Meiji-dori trees
  for (let n = -40; n <= 280; n += 18) {
    trees.push(enuToLocal(-55, n, 0));
    trees.push(enuToLocal(-25, n + 9, 0));
  }
  // Park pocket NE
  for (let i = 0; i < 40; i++) {
    const e = 220 + (i % 8) * 12;
    const n = 180 + Math.floor(i / 8) * 14;
    trees.push(enuToLocal(e, n, 0));
  }
  // Yoyogi edge north
  for (let e = -200; e <= 80; e += 16) {
    trees.push(enuToLocal(e, 340, 0));
    trees.push(enuToLocal(e + 8, 360, 0));
  }

  return { roads, trees };
}
