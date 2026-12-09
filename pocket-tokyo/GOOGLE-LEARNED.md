# Defaults learned from Google Photorealistic bake of this plot

Source tiles (orthographic Google mesh captures of the Pocket Tokyo square):

- `tokyo_r007_c005` scramble / 109  
- `tokyo_r007_c006` east / MAGNET  
- `tokyo_r006_c005` north / Parco  
- `tokyo_r008_c005` south / Fukuras  
- `tokyo_r006_c006`, `tokyo_r008_c006`

Sampled palette (tile medians): bright gravel/walls `#b8bcbf`, mid façades `#67748a`, deep shadow `#10213f`.

## Roofs (do / don’t)

**Do**

- Flat **gravel lids** in `#5c6066`–`#8a8e92` with a dark inset field  
- Low **parapet** (~0.7 m)  
- On **large/tall only** (area ≳ 400 m² or h ≳ 70 m): **one** elevator/mechanical penthouse as a setback volume  
- Scramble Square crown: green helipad disk  
- Rare green roof patch on very large pods  

**Don’t**

- Scatter identical AC cubes on every roof (user-rejected; not how Google 3D reads at city scale)

## Buildings

- 109: silver **tapered cylinder** on irregular podium, banded floors, red badge, clean gravel crown  
- Towers: cool glass `#9aafbc` / `#a8b8c2`, stepped setbacks  
- Mid-rise: warm concrete/cream, flat gravel  

## Ground

- Asphalt `#5a5856`, pavement `#d4cdc2`, rail ballast `#6a5a4e`, darker rails `#3a3e44`  
- Trees sparse; cluster near rails/plazas when mapped  

## Engine note

Pocket City remains illustrated SVG from OSM. These rules pull **look** from Google 3D of *this* plot — not mesh import.
