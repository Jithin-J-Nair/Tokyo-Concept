# Small Tokyo

Static **illustrated tile map** of Shibuya, inspired by [Small SF](https://smallsf.com/).

Not live Google 3D. Tiles are baked ahead of time, stitched, and explored with pan / zoom — the same overall architecture as Small SF (render → illustrate → stitch), for a neighborhood slice.

## How tiles are made

```bash
npm run generate:tiles
```

`npm run generate:tiles` uses the free [Pollinations](https://github.com/pollinations/pollinations) Classic image API (no key; ≥45s between free requests). The shipped Shibuya grid was also baked with Cursor image generation for a tighter style match.

**Honest limit vs Small SF:** Small SF redraws each tile from a real 3D orthographic capture (img2img) so streets line up perfectly. This bake is text→image per tile with a shared style reference, so seams are approximate — soft-blended in the viewer.

## Run

```bash
npm install
npm run generate:tiles   # once, writes public/tiles/*.jpg
npm run dev
```

No Maps / Arena secrets required for the illustrated map.

## Map

- 4×4 tiles (~280 m each) centered on Shibuya Crossing
- Landmark fly-to: Crossing, Shibuya Sky, Miyashita Park, Center-gai
