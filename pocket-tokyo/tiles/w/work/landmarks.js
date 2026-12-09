/* Hand-built landmarks for this Shibuya tile. Colours and massing from OSM heights + photos; detail is illustrated. */
const LANDMARKS = [
  {
    name: "Meikyoku Kissa Lion",
    ids: ["w136608990"],
    build() {
      const b = findBuilding("w136608990"); if (!b) return null;
      const ring = ccw(b.ring), H = b.h || 9.4;
      const body = block(ring, 0, H, { facade: "painted", wall: "#e8dcc8", trim: '#f4efe3', floor: Math.max(3.2, H / Math.max(1, b.lv || 8)), bay: 4.2, shop: "poi", top: '#6f7882' });
      const crown = Math.min(3.2, H * 0.04);
      return obj(ring, H + crown, () => {
        let s = body.draw();
        if (crown > 0.4) s += block(ring, H, H + crown, { facade: 'plain', wall: '#6f7882', top: '#5a6168', shop: 'none' }).draw();
        return s;
      });
    }
  },
];
