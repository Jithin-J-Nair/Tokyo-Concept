/* Pocket Tokyo landmarks — forms from OSM; colours/billboards from Google Photorealistic
   scramble tiles (r7–r8 / c5–c6): silver 109, teal glass Q-FRONT + LED wall, blue-glass
   Scramble Square steps, MAGNET red, Parco/Fukuras pale glass. Illustrated, not photoreal. */

const ONE09 = 'w55895868', QFRONT = 'w136691386';
const SILVER = '#cfd4da', SILVER_DK = '#9aa3ae', RED109 = '#c8102e';
const QGLASS = '#6a8496', SCREEN = '#121820';
const SQUARE = '#9eb4c4', PARCO = '#d8dde2', MAGNET = '#c24a3c', FUKURAS = '#8aa0b0';

function face4(q, col, ink = .4) {
  const n = vNewell(q);
  return vis(n) ? shape(q, tone(n, soft(col)), ink) : '';
}

function insetRing(ring, t) {
  const c = avg(ring.map(p => [...p, 0])).slice(0, 2);
  return ring.map(p => [p[0] + (c[0] - p[0]) * t, p[1] + (c[1] - p[1]) * t]);
}

function radiusOf(ring, c) {
  let s = 0;
  for (const p of ring) s += Math.hypot(p[0] - c[0], p[1] - c[1]);
  return s / ring.length;
}

function shibuya109() {
  const b = findBuilding(ONE09); if (!b) return null;
  const ring = ccw(b.ring), { c } = b.obb;
  const R = Math.min(radiusOf(ring, c) * 0.92, Math.min(b.obb.L, b.obb.W) * 0.48);
  const WALL = b.h || 33.6, FLOORS = 8, floorH = WALL / FLOORS;
  const drum = (r, n = 32) => polygon(c[0], c[1], r, n);
  return obj(ring, WALL + 1.2, () => {
    let s = block(ring, 0, 1.1, { facade: 'plain', wall: SILVER_DK, top: SILVER, shop: 'none' }).draw();
    for (let i = 0; i < FLOORS; i++) {
      const z0 = 1.1 + i * floorH, z1 = z0 + floorH - 0.1;
      const r = R * (1 - i * 0.01);
      const bot = drum(r);
      const band = i % 2 ? SILVER : '#e4e8ec';
      for (let k = 0; k < bot.length; k++) {
        const a = bot[k], q = bot[(k + 1) % bot.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], band, .28);
      }
      s += shape(atZ(drum(r), z1), mix(SILVER, '#ffffff', .12), .22);
      if (UPX < 0.55) {
        for (let k = 0; k < bot.length; k += 2) {
          const a = bot[k], q = bot[(k + 1) % bot.length];
          const m0 = z0 + floorH * 0.28, m1 = z0 + floorH * 0.72;
          s += face4([[a[0], a[1], m0], [q[0], q[1], m0], [q[0], q[1], m1], [a[0], a[1], m1]], '#4a5866', .12);
        }
      }
    }
    const crown = WALL + 0.5;
    s += shape(atZ(drum(R * 0.94), WALL), SILVER_DK, .3);
    for (let k = 0; k < 32; k++) {
      const a = drum(R * 0.96)[k], q = drum(R * 0.96)[(k + 1) % 32];
      s += face4([[a[0], a[1], WALL], [q[0], q[1], WALL], [q[0], q[1], crown], [a[0], a[1], crown]], SILVER_DK, .25);
    }
    s += shape(atZ(drum(R * 0.96), crown), mix(SILVER, '#fff', .16), .28);
    const toC = [-c[0], -c[1]], len = Math.hypot(toC[0], toC[1]) || 1;
    const nx = [toC[0] / len, toC[1] / len], ny = [-nx[1], nx[0]];
    const fx = c[0] + nx[0] * (R - 0.12), fy = c[1] + nx[1] * (R - 0.12);
    const P = (v, z) => [fx + ny[0] * v, fy + ny[1] * v, z];
    if (vis([nx[0], nx[1], 0])) {
      s += shape([P(-4.2, WALL - 6.4), P(4.2, WALL - 6.4), P(4.2, WALL - 2.0), P(-4.2, WALL - 2.0)], RED109, .38);
      // small white "109" bars
      if (UPX < 0.45) {
        for (const [u0, u1] of [[-3.3, -2.5], [-1.2, -0.4], [1.3, 2.9]]) {
          s += shape([P(u0, WALL - 5.6), P(u1, WALL - 5.6), P(u1, WALL - 2.8), P(u0, WALL - 2.8)], '#f4efe3', .15);
        }
      }
    }
    return s;
  });
}

function qFront() {
  const b = findBuilding(QFRONT); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb, WALL = b.h || 45.9;
  const body = block(ring, 0, WALL, {
    facade: 'glass', wall: QGLASS, trim: '#d5e0e8', floor: 5.7, bay: 4.0, shop: 'poi', top: '#3a4550'
  });
  // LED board colours sampled as illustrated pops from scramble billboards
  const leds = ['#ff4d6a', '#4ecbff', '#ffe566', '#7cffb2', '#ff8a4c', '#c792ff', '#ffffff'];
  return obj(ring, WALL + 1, () => {
    let s = body.draw();
    const toC = [-c[0], -c[1]];
    const nx = [-ax[1], ax[0]];
    const side = Math.sign(nx[0] * toC[0] + nx[1] * toC[1]) || -1;
    const faceDir = [nx[0] * side, nx[1] * side];
    const o = [c[0] + faceDir[0] * (W / 2 + 0.05), c[1] + faceDir[1] * (W / 2 + 0.05)];
    const P = (u, z) => [o[0] + ax[0] * u, o[1] + ax[1] * u, z];
    const half = L * 0.44;
    if (vis([faceDir[0], faceDir[1], 0])) {
      s += shape([P(-half, 7.2), P(half, 7.2), P(half, WALL - 3.2), P(-half, WALL - 3.2)], SCREEN, .28);
      if (UPX < 0.6) {
        for (let row = 0; row < 8; row++) for (let col = 0; col < 6; col++) {
          const u0 = -half + 0.3 + col * (2 * half - 0.6) / 6;
          const u1 = u0 + (2 * half - 0.6) / 6 - 0.18;
          const z0 = 8 + row * (WALL - 12.5) / 8;
          const z1 = z0 + (WALL - 12.5) / 8 - 0.25;
          const lit = SEASON.night ? leds[(row * 3 + col) % leds.length] : mix(leds[(row + col) % leds.length], '#2a3340', 0.45);
          s += shape([P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], lit, .1);
        }
      }
    }
    return s;
  });
}

function scrambleSquare() {
  const id = 'w617560918';
  const b = findBuilding(id); if (!b) return null;
  const ring = ccw(b.ring), H = b.h || 229.7;
  const baseH = Math.min(42, H * 0.18);
  const midH = Math.min(78, H * 0.34);
  const base = block(ring, 0, baseH, {
    facade: 'glass', wall: '#b8c8d4', trim: '#eef4f8', floor: 4.6, bay: 5.2, shop: 'poi', top: '#6a7580'
  });
  const midRing = insetRing(ring, 0.08);
  const mid = block(midRing, baseH, midH, {
    facade: 'glass', wall: SQUARE, trim: '#dce8f0', floor: 4.5, bay: 4.8, shop: 'none', top: '#5a6570'
  });
  const shaftRing = insetRing(ring, 0.16);
  const shaft = block(shaftRing, midH, H - 8, {
    facade: 'glass', wall: '#8aa6b8', trim: '#e4eef4', floor: 4.7, bay: 4.4, shop: 'none', top: '#4a5560'
  });
  const crownRing = insetRing(ring, 0.22);
  return obj(ring, H + 2, () => planOrder([
    { fp: ring, z1: baseH, svg: base.draw() },
    { fp: midRing, z1: midH, svg: mid.draw() },
    { fp: shaftRing, z1: H - 8, svg: shaft.draw() },
    { fp: crownRing, z1: H + 1.5, svg: block(crownRing, H - 8, H + 1.5, {
      facade: 'plain', wall: '#e8eef4', top: '#d0dae4', shop: 'none'
    }).draw() },
  ]));
}

function stepped(id, name, wall, podiumRatio = 0.22) {
  return {
    name,
    ids: [id],
    build() {
      const b = findBuilding(id); if (!b) return null;
      const ring = ccw(b.ring), H = b.h || 60;
      const pod = Math.max(8, Math.min(H * podiumRatio, 28));
      const mid = Math.max(pod + 6, Math.min(H * 0.55, H - 10));
      const podium = block(ring, 0, pod, {
        facade: 'modern', wall, trim: '#f2eee6', floor: 3.8, bay: 4.4, shop: 'poi', top: '#6f7882'
      });
      const bodyRing = insetRing(ring, 0.06);
      const body = block(bodyRing, pod, mid, {
        facade: 'glass', wall: mix(wall, '#c8d2da', 0.28), trim: '#e8eef2', floor: 4.0, bay: 4.2, shop: 'none', top: '#65707a'
      });
      const topRing = insetRing(ring, 0.12);
      const tower = block(topRing, mid, H, {
        facade: 'glass', wall: mix(wall, '#aeb8c2', 0.15), trim: '#e4ebf0', floor: 4.1, bay: 4.0, shop: 'none', top: '#555e66'
      });
      return obj(ring, H + 1, () => planOrder([
        { fp: ring, z1: pod, svg: podium.draw() },
        { fp: bodyRing, z1: mid, svg: body.draw() },
        { fp: topRing, z1: H, svg: tower.draw() },
      ]));
    }
  };
}

function magnet() {
  const id = 'w116806281';
  return {
    name: 'MAGNET SHIBUYA',
    ids: [id],
    build() {
      const b = findBuilding(id); if (!b) return null;
      const ring = ccw(b.ring), { c, ax, L, W } = b.obb, H = b.h || 34.2;
      const body = block(ring, 0, H, {
        facade: 'modern', wall: MAGNET, trim: '#f0e6dc', floor: 4.2, bay: 5.0, shop: 'poi', top: '#4a3030'
      });
      return obj(ring, H + 1, () => {
        let s = body.draw();
        const toC = [-c[0], -c[1]];
        const nx = [-ax[1], ax[0]];
        const side = Math.sign(nx[0] * toC[0] + nx[1] * toC[1]) || 1;
        const faceDir = [nx[0] * side, nx[1] * side];
        const o = [c[0] + faceDir[0] * (W / 2 + 0.04), c[1] + faceDir[1] * (W / 2 + 0.04)];
        const P = (u, z) => [o[0] + ax[0] * u, o[1] + ax[1] * u, z];
        const half = L * 0.4;
        if (vis([faceDir[0], faceDir[1], 0])) {
          s += shape([P(-half, 6), P(half, 6), P(half, H - 3), P(-half, H - 3)], SCREEN, .28);
          if (UPX < 0.55) {
            const cols = ['#ff5a6a', '#5ad0ff', '#ffe066'];
            for (let i = 0; i < 3; i++) {
              const z0 = 8 + i * ((H - 12) / 3), z1 = z0 + (H - 12) / 3 - 0.4;
              s += shape([P(-half + 0.4, z0), P(half - 0.4, z0), P(half - 0.4, z1), P(-half + 0.4, z1)],
                SEASON.night ? cols[i] : mix(cols[i], '#2a3038', 0.5), .12);
            }
          }
        }
        return s;
      });
    }
  };
}

const LANDMARKS = [
  { name: 'Shibuya 109', ids: [ONE09], build: shibuya109 },
  { name: 'Q-FRONT', ids: [QFRONT], build: qFront },
  { name: 'Shibuya Scramble Square', ids: ['w617560918'], build: scrambleSquare },
  stepped('w451564412', 'Shibuya Parco', PARCO, 0.2),
  stepped('w55588118', 'Shibuya Fukuras', FUKURAS, 0.18),
  magnet(),
  stepped('w120105804', 'Shibuya Toei Plaza', '#d6cfc2', 0.25),
  stepped('w136608990', 'Meikyoku Kissa Lion', '#e8d8c4', 0.35),
];
