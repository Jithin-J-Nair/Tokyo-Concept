# Small Tokyo

An isometric Shibuya city explorer inspired by [Small SF](https://smallsf.com/). Built with Next.js, React Three Fiber, and Japan’s open [Project PLATEAU](https://www.mlit.go.jp/plateau/) 3D city model.

## What this is (v1)

- **Area:** Shibuya-ku (not all of Tokyo) — same “grow a pocket of the city” approach as Small SF
- **Buildings:** PLATEAU LOD2 3D Tiles, streamed live
- **Camera:** Fixed isometric orthographic view with pan / zoom
- **Extras:** Day / night lighting, landmark fly-tos (Crossing, Shibuya Sky, Miyashita Park)

Not in v1: AI-illustrated redraw of every tile, live transit, full 23 wards.

## Run locally

```bash
npm install
npm run dev
```

Dev server: `http://127.0.0.1:3417`

## Data credit

出典：国土交通省 PLATEAU（渋谷区 建築物モデル）

## Stack

- Next.js + React Three Fiber + Drei + GSAP
- [`3d-tiles-renderer`](https://github.com/NASA-AMMOS/3DTilesRendererJS) for PLATEAU tiles
