/* Pocket Tokyo stitched landmarks — OSM footprints, photo-guided massing. */
const ONE09 = 'w55895868', QFRONT = 'w136691386';
const SILVER = '#c8ccd2', SILVER_DK = '#9aa0a8', RED109 = '#c8102e', GLASS = '#9eb0c0', SCREEN = '#1e242c';

function face4(q, col, ink = .5) {
  const n = vNewell(q);
  return vis(n) ? shape(q, tone(n, soft(col)), ink) : '';
}

function shibuya109() {
  const b = findBuilding(ONE09); if (!b) return null;
  const ring = ccw(b.ring), { c } = b.obb;
  const R = 18.5, WALL = b.h || 33.6, FLOORS = 8, floorH = WALL / FLOORS;
  const drum = (r, n = 28) => polygon(c[0], c[1], r, n);
  const draw = () => {
    let s = block(ring, 0, 1.2, { facade: 'plain', wall: SILVER_DK, top: SILVER, shop: 'none' }).draw();
    for (let i = 0; i < FLOORS; i++) {
      const z0 = 1.2 + i * floorH, z1 = z0 + floorH - 0.15, r = R - i * 0.15;
      const bot = drum(r);
      for (let k = 0; k < bot.length; k++) {
        const a = bot[k], q = bot[(k + 1) % bot.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], i % 2 ? SILVER : '#d4d8de', .35);
      }
      s += shape(atZ(drum(r), z1), mix(SILVER, '#ffffff', .08), .3);
    }
    const crownZ = WALL + 0.4;
    s += shape(atZ(drum(R - 1.2), WALL), SILVER_DK, .4);
    for (let k = 0; k < 28; k++) {
      const a = drum(R - 1.0)[k], q = drum(R - 1.0)[(k + 1) % 28];
      s += face4([[a[0], a[1], WALL], [q[0], q[1], WALL], [q[0], q[1], crownZ], [a[0], a[1], crownZ]], SILVER_DK, .3);
    }
    s += shape(atZ(drum(R - 1.0), crownZ), mix(SILVER, '#fff', .12), .35);
    const nx = [0.86, -0.51], ny = [0.51, 0.86];
    const fx = c[0] + nx[0] * (R - 0.2), fy = c[1] + nx[1] * (R - 0.2);
    const hw = 4.2, zSign0 = WALL - 6.5, zSign1 = WALL - 2.2;
    const P = (v, z) => [fx + ny[0] * v, fy + ny[1] * v, z];
    if (vis([nx[0], nx[1], 0])) {
      s += shape([P(-hw, zSign0), P(hw, zSign0), P(hw, zSign1), P(-hw, zSign1)], RED109, .4);
    }
    return s;
  };
  return obj(ring, WALL + 1, draw);
}

function qFront() {
  const b = findBuilding(QFRONT); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb, WALL = b.h || 45.9;
  const body = block(ring, 0, WALL, { facade: 'glass', wall: GLASS, trim: '#dfe6ec', floor: 5.7, bay: 4.2, shop: 'poi', top: '#6f7882' });
  const draw = () => {
    let s = body.draw();
    const nx = [-ax[1], ax[0]], side = -Math.sign(c[0] || 1);
    const faceDir = [nx[0] * side, nx[1] * side];
    const o = [c[0] + faceDir[0] * (W / 2 + 0.06), c[1] + faceDir[1] * (W / 2 + 0.06)];
    const P = (u, z) => [o[0] + ax[0] * u, o[1] + ax[1] * u, z];
    const half = L * 0.42;
    if (vis([faceDir[0], faceDir[1], 0])) {
      s += shape([P(-half, 8), P(half, 8), P(half, WALL - 4), P(-half, WALL - 4)], SCREEN, .35);
      if (UPX < 0.55 && SEASON.night) {
        for (let row = 0; row < 6; row++) for (let col = 0; col < 5; col++) {
          const u0 = -half + 0.4 + col * (2 * half - 0.8) / 5;
          const u1 = u0 + (2 * half - 0.8) / 5 - 0.25;
          const z0 = 9 + row * (WALL - 14) / 6, z1 = z0 + (WALL - 14) / 6 - 0.35;
          s += shape([P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], '#6ec8ff', .15);
        }
      }
    }
    return s;
  };
  return obj(ring, WALL + 1, draw);
}

function mass(id, name, style) {
  return {
    name,
    ids: [id],
    build() {
      const b = findBuilding(id); if (!b) return null;
      const ring = ccw(b.ring), H = b.h || style.h || 40;
      const body = block(ring, 0, H, {
        facade: style.facade || 'glass',
        wall: style.wall || '#b8c0c8',
        trim: '#f4efe3',
        floor: style.floor || Math.max(3.2, H / Math.max(8, b.lv || 12)),
        bay: style.bay || 4.5,
        shop: style.shop || 'none',
        top: style.top || '#6f7882'
      });
      const crown = Math.min(4, Math.max(1.2, H * 0.03));
      return obj(ring, H + crown, () => body.draw() + block(ring, H, H + crown, {
        facade: 'plain', wall: style.top || '#6f7882', top: '#5a6168', shop: 'none'
      }).draw());
    }
  };
}

const LANDMARKS = [
  { name: 'Shibuya 109', ids: [ONE09], build: shibuya109 },
  { name: 'Q-FRONT', ids: [QFRONT], build: qFront },
  mass('w451564412', 'Shibuya Parco', { facade: 'glass', wall: '#b0bac4', h: 99.9, floor: 4.5 }),
  mass('w116806281', 'MAGNET SHIBUYA', { facade: 'modern', wall: '#c45c4a', h: 34.2, shop: 'poi', floor: 4.2 }),
  mass('w120105804', 'Shibuya Toei Plaza', { facade: 'modern', wall: '#d6d0c4', h: 47.5, shop: 'poi' }),
  mass('w55588118', 'Shibuya Fukuras', { facade: 'glass', wall: '#a8b4c0', h: 103.96, floor: 4.2 }),
  mass('w617560918', 'Shibuya Scramble Square', { facade: 'glass', wall: '#c5cdd6', h: 229.7, floor: 4.8, top: '#4a5158' }),
  mass('w136608990', 'Meikyoku Kissa Lion', { facade: 'painted', wall: '#e8dcc8', h: 9.4, shop: 'poi', floor: 3.2, top: '#8a8680' }),
];
