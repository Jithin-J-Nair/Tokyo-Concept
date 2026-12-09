/* Hand-built landmarks for this Shibuya tile. Colours and massing from OSM heights + photos; detail is illustrated. */
const LANDMARKS = [
  {
    name: "MAGNET SHIBUYA",
    ids: ["w116806281"],
    build() {
      const b = findBuilding("w116806281"); if (!b) return null;
      const ring = ccw(b.ring), H = b.h || 34.2;
      const body = block(ring, 0, H, { facade: "modern", wall: "#c45c4a", trim: '#f4efe3', floor: Math.max(3.2, H / Math.max(1, b.lv || 8)), bay: 4.2, shop: "none", top: '#6f7882' });
      const crown = Math.min(3.2, H * 0.04);
      return obj(ring, H + crown, () => {
        let s = body.draw();
        if (crown > 0.4) s += block(ring, H, H + crown, { facade: 'plain', wall: '#6f7882', top: '#5a6168', shop: 'none' }).draw();
        return s;
      });
    }
  },
  {
    name: "Shibuya Toei Plaza",
    ids: ["w120105804"],
    build() {
      const b = findBuilding("w120105804"); if (!b) return null;
      const ring = ccw(b.ring), H = b.h || 47.5;
      const body = block(ring, 0, H, { facade: "modern", wall: "#d6d0c4", trim: '#f4efe3', floor: Math.max(3.2, H / Math.max(1, b.lv || 8)), bay: 4.2, shop: "none", top: '#6f7882' });
      const crown = Math.min(3.2, H * 0.04);
      return obj(ring, H + crown, () => {
        let s = body.draw();
        if (crown > 0.4) s += block(ring, H, H + crown, { facade: 'plain', wall: '#6f7882', top: '#5a6168', shop: 'none' }).draw();
        return s;
      });
    }
  },
];
