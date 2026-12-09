/* Shibuya landmarks.
   Shibuya 109 (OSM w55895868): cylindrical fashion mall opened 1979 on Dōgenzaka
   (en.wikipedia.org/wiki/Shibuya_109). Drawn as stacked circular drums on the mapped
   footprint centre, silver cladding with floor bands and a red 109 fascia — proportions
   from photographs, not a measured elevation.
   Q-FRONT (OSM w136691386): glass commercial block facing the scramble with the large
   TSUTAYA media wall (photos / OSM). Drawn as a glass block with a dark screen strip
   on the street-facing long elevation. */

const ONE09 = 'w55895868', QFRONT = 'w136691386';
const SILVER = '#c8ccd2', SILVER_DK = '#9aa0a8', RED109 = '#c8102e', GLASS = '#9eb0c0', SCREEN = '#1e242c';

function face4(q, col, ink = .5) {
  const n = vNewell(q);
  return vis(n) ? shape(q, tone(n, soft(col)), ink) : '';
}

function shibuya109() {
  const b = findBuilding(ONE09); if (!b) return null;
  const ring = ccw(b.ring), { c } = b.obb;
  const R = 18.5, WALL = 33.6, FLOORS = 8, floorH = WALL / FLOORS;
  const drum = (r, n = 28) => polygon(c[0], c[1], r, n);
  const draw = () => {
    let s = '';
    // ground plinth follows the OSM footprint
    s += block(ring, 0, 1.2, { facade: 'plain', wall: SILVER_DK, top: SILVER, shop: 'none' }).draw();
    for (let i = 0; i < FLOORS; i++) {
      const z0 = 1.2 + i * floorH, z1 = z0 + floorH - 0.15;
      const r = R - i * 0.15;
      const bot = drum(r), top = drum(r);
      for (let k = 0; k < bot.length; k++) {
        const a = bot[k], q = bot[(k + 1) % bot.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], i % 2 ? SILVER : '#d4d8de', .35);
      }
      s += shape(atZ(drum(r), z1), mix(SILVER, '#ffffff', .08), .3);
      // dark window band
      if (UPX < 0.55) {
        for (let k = 0; k < bot.length; k += 2) {
          const a = bot[k], q = bot[(k + 1) % bot.length];
          const mid0 = z0 + floorH * 0.28, mid1 = z0 + floorH * 0.72;
          s += face4([[a[0], a[1], mid0], [q[0], q[1], mid0], [q[0], q[1], mid1], [a[0], a[1], mid1]], '#5a6570', .2);
        }
      }
    }
    // crown ring + red 109 mark on the upper drum facing roughly +x toward the scramble
    const crownZ = WALL + 0.4;
    s += shape(atZ(drum(R - 1.2), WALL), SILVER_DK, .4);
    for (let k = 0; k < 28; k++) {
      const a = drum(R - 1.0)[k], q = drum(R - 1.0)[(k + 1) % 28];
      s += face4([[a[0], a[1], WALL], [q[0], q[1], WALL], [q[0], q[1], crownZ], [a[0], a[1], crownZ]], SILVER_DK, .3);
    }
    s += shape(atZ(drum(R - 1.0), crownZ), mix(SILVER, '#fff', .12), .35);
    // red fascia plaque (approximate, street side toward positive x of plot centre)
    const nx = [0.86, -0.51], ny = [0.51, 0.86];
    const fx = c[0] + nx[0] * (R - 0.2), fy = c[1] + nx[1] * (R - 0.2);
    const hw = 4.2, zSign0 = WALL - 6.5, zSign1 = WALL - 2.2;
    const P = (v, z) => [fx + ny[0] * v, fy + ny[1] * v, z];
    if (vis([nx[0], nx[1], 0])) {
      s += shape([P(-hw, zSign0), P(hw, zSign0), P(hw, zSign1), P(-hw, zSign1)], RED109, .4);
      if (UPX < 0.4) {
        // simple "1 0 9" bars
        for (const [u0, u1] of [[-3.2, -2.4], [-1.1, -0.3], [1.4, 2.8]]) {
          s += shape([P(u0, zSign0 + 0.6), P(u1, zSign0 + 0.6), P(u1, zSign1 - 0.5), P(u0, zSign1 - 0.5)], '#f4efe3', .2);
        }
      }
    }
    return s;
  };
  return obj(ring, WALL + 1, draw);
}

function qFront() {
  const b = findBuilding(QFRONT); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb, WALL = 45.9;
  const body = block(ring, 0, WALL, {
    facade: 'glass',
    wall: GLASS,
    trim: '#dfe6ec',
    floor: 5.7,
    bay: 4.2,
    shop: 'poi',
    top: '#6f7882'
  });
  const draw = () => {
    let s = body.draw();
    // media wall on the long elevation facing the scramble (toward plot centre / -x roughly)
    const nx = [-ax[1], ax[0]];
    const side = -Math.sign(c[0]); // face toward x=0
    const faceDir = [nx[0] * side, nx[1] * side];
    const o = [c[0] + faceDir[0] * (W / 2 + 0.06), c[1] + faceDir[1] * (W / 2 + 0.06)];
    const P = (u, z) => [o[0] + ax[0] * u, o[1] + ax[1] * u, z];
    const half = L * 0.42;
    if (vis([faceDir[0], faceDir[1], 0])) {
      s += shape([P(-half, 8), P(half, 8), P(half, WALL - 4), P(-half, WALL - 4)], SCREEN, .35);
      if (UPX < 0.5) {
        // lit panels
        const cols = 5, rows = 6;
        for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
          const u0 = -half + 0.4 + col * (2 * half - 0.8) / cols;
          const u1 = u0 + (2 * half - 0.8) / cols - 0.25;
          const z0 = 9 + row * (WALL - 14) / rows;
          const z1 = z0 + (WALL - 14) / rows - 0.35;
          const lit = SEASON.night ? '#6ec8ff' : '#3a4550';
          s += shape([P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], lit, .15);
        }
      }
    }
    // thin canopy over the ground-floor shop edge
    const canopy = [
      [c[0] + faceDir[0] * (W / 2 - 0.5) - ax[0] * half, c[1] + faceDir[1] * (W / 2 - 0.5) - ax[1] * half],
      [c[0] + faceDir[0] * (W / 2 + 2.2) - ax[0] * half, c[1] + faceDir[1] * (W / 2 + 2.2) - ax[1] * half],
      [c[0] + faceDir[0] * (W / 2 + 2.2) + ax[0] * half, c[1] + faceDir[1] * (W / 2 + 2.2) + ax[1] * half],
      [c[0] + faceDir[0] * (W / 2 - 0.5) + ax[0] * half, c[1] + faceDir[1] * (W / 2 - 0.5) + ax[1] * half]
    ];
    s += block(canopy, 5.4, 5.7, { facade: 'plain', wall: '#2a2c34', top: '#2a2c34', shop: 'none' }).draw();
    return s;
  };
  return obj(ring, WALL + 1, draw);
}

const LANDMARKS = [
  { name: 'Shibuya 109', ids: [ONE09], build: shibuya109 },
  { name: 'Q-FRONT', ids: [QFRONT], build: qFront }
];
