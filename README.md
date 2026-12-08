# Small Tokyo

An interactive isometric Tokyo city explorer inspired by [Small SF](https://smallsf.com/). Built with Next.js, React Three Fiber, Drei, and GSAP.

## Features

- Orthographic isometric camera with smooth pan / zoom
- City mesh loaded from `public/tokyo.glb`
- Building hover highlights
- Landmark markers: Tokyo Tower, Shibuya Crossing, Skytree
- Day / night lighting
- Desktop and mobile layouts

## Run locally

```bash
npm install
npm run generate:city   # creates a stand-in GLB if you do not have one yet
npm run dev -- -H 127.0.0.1 -p 3417
```

Open the printed local URL.

## Use your Blender city

1. In Blender: **File → Export → glTF 2.0**
2. Format: **glTF Binary (.glb)**
3. Save as `public/tokyo.glb` (replace the stand-in)
4. Update landmark world positions in `src/lib/landmarks.ts` to match your model

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run generate:city` | Rebuild the procedural stand-in GLB |

## Notes

- The checked-in `tokyo.glb` is a lightweight procedural stand-in so the app runs before your Blender export arrives.
- Large meshes: the loader clones materials once, enables frustum culling, wraps picking in Drei `Bvh`, and caps DPR for smoother frames.
