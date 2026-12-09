/* Pocket Tokyo landmarks — OSM footprints + Google Photorealistic / published form.
   109: cylindrical silver mall (1979). Q-FRONT: glass box + scramble media wall.
   Scramble Square East: soft low base → hard glass shaft → Sky crown (Nikken / Kuma).
   Parco / Fukuras / MAGNET / Toei: stepped massing from OSM height + photo proportions. */

const ONE09 = 'w55895868', QFRONT = 'w136691386';
const SILVER = '#c8ccd2', SILVER_DK = '#9aa0a8', RED109 = '#c8102e';
const GLASS = '#a8b8c6', GLASS_LT = '#c5d0da', SCREEN = '#1a222c';
const PARCO = '#b7c0c8', MAGNET = '#b84a3c', FUKURAS = '#9eacb8', TOEI = '#d2cbc0';

function face4(q, col, ink = .45) {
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
    let s = block(ring, 0, 1.15, { facade: 'plain', wall: SILVER_DK, top: SILVER, shop: 'none' }).draw();
    for (let i = 0; i < FLOORS; i++) {
      const z0 = 1.15 + i * floorH, z1 = z0 + floorH - 0.12;
      const r = R * (1 - i * 0.012);
      const bot = drum(r);
      for (let k = 0; k < bot.length; k++) {
        const a = bot[k], q = bot[(k + 1) % bot.length];
        const col = i % 2 ? SILVER : '#d5dae0';
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], col, .3);
      }
      s += shape(atZ(drum(r), z1), mix(SILVER, '#fff', .1), .25);
      if (UPX < 0.5) {
        for (let k = 0; k < bot.length; k += 2) {
          const a = bot[k], q = bot[(k + 1) % bot.length];
          const m0 = z0 + floorH * 0.3, m1 = z0 + floorH * 0.7;
          s += face4([[a[0], a[1], m0], [q[0], q[1], m0], [q[0], q[1], m1], [a[0], a[1], m1]], '#55626e', .15);
        }
      }
    }
    const crown = WALL + 0.55;
    s += shape(atZ(drum(R * 0.94), WALL), SILVER_DK, .35);
    for (let k = 0; k < 32; k++) {
      const a = drum(R * 0.96)[k], q = drum(R * 0.96)[(k + 1) % 32];
      s += face4([[a[0], a[1], WALL], [q[0], q[1], WALL], [q[0], q[1], crown], [a[0], a[1], crown]], SILVER_DK, .28);
    }
    s += shape(atZ(drum(R * 0.96), crown), mix(SILVER, '#fff', .14), .3);
    // red 109 fascia toward scramble (plot centre)
    const toC = [-c[0], -c[1]], len = Math.hypot(toC[0], toC[1]) || 1;
    const nx = [toC[0] / len, toC[1] / len], ny = [-nx[1], nx[0]];
    const fx = c[0] + nx[0] * (R - 0.15), fy = c[1] + nx[1] * (R - 0.15);
    const P = (v, z) => [fx + ny[0] * v, fy + ny[1] * v, z];
    const z0 = WALL - 6.2, z1 = WALL - 2.1, hw = 4.0;
    if (vis([nx[0], nx[1], 0])) {
      s += shape([P(-hw, z0), P(hw, z0), P(hw, z1), P(-hw, z1)], RED109, .4);
    }
    return s;
  });
}

function qFront() {
  const b = findBuilding(QFRONT); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb, WALL = b.h || 45.9;
  const body = block(ring, 0, WALL, {
    facade: 'glass', wall: GLASS, trim: '#e4ebf0', floor: 5.7, bay: 4.0, shop: 'poi', top: '#65707a'
  });
  return obj(ring, WALL + 1, () => {
    let s = body.draw();
    // media wall faces scramble / plot centre
    const toC = [-c[0], -c[1]];
    const nx = [-ax[1], ax[0]];
    const side = Math.sign(nx[0] * toC[0] + nx[1] * toC[1]) || -1;
    const faceDir = [nx[0] * side, nx[1] * side];
    const o = [c[0] + faceDir[0] * (W / 2 + 0.05), c[1] + faceDir[1] * (W / 2 + 0.05)];
    const P = (u, z) => [o[0] + ax[0] * u, o[1] + ax[1] * u, z];
    const half = L * 0.44;
    if (vis([faceDir[0], faceDir[1], 0])) {
      s += shape([P(-half, 7.5), P(half, 7.5), P(half, WALL - 3.5), P(-half, WALL - 3.5)], SCREEN, .32);
      if (UPX < 0.55) {
        const lit = SEASON.night ? '#5ec4ff' : '#2e3944';
        for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) {
          const u0 = -half + 0.35 + col * (2 * half - 0.7) / 5;
          const u1 = u0 + (2 * half - 0.7) / 5 - 0.22;
          const z0 = 8.2 + row * (WALL - 13) / 7;
          const z1 = z0 + (WALL - 13) / 7 - 0.3;
          s += shape([P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], lit, .12);
        }
      }
    }
    return s;
  });
}

/** Soft podium + inset shaft + crown — Scramble Square East reading */
function scrambleSquare() {
  const id = 'w617560918';
  const b = findBuilding(id); if (!b) return null;
  const ring = ccw(b.ring), H = b.h || 229.7;
  const baseH = Math.min(42, H * 0.18);
  const midH = Math.min(78, H * 0.34);
  const base = block(ring, 0, baseH, {
    facade: 'glass', wall: GLASS_LT, trim: '#eef3f6', floor: 4.6, bay: 5.2, shop: 'poi', top: '#7a858f'
  });
  const midRing = insetRing(ring, 0.08);
  const mid = block(midRing, baseH, midH, {
    facade: 'glass', wall: GLASS, trim: '#dce5ec', floor: 4.5, bay: 4.8, shop: 'none', top: '#6a747e'
  });
  const shaftRing = insetRing(ring, 0.16);
  const shaft = block(shaftRing, midH, H - 8, {
    facade: 'glass', wall: '#b7c4cf', trim: '#e8eef3', floor: 4.7, bay: 4.4, shop: 'none', top: '#5a646e'
  });
  const crownRing = insetRing(ring, 0.22);
  return obj(ring, H + 2, () => planOrder([
    { fp: ring, z1: baseH, svg: base.draw() },
    { fp: midRing, z1: midH, svg: mid.draw() },
    { fp: shaftRing, z1: H - 8, svg: shaft.draw() },
    { fp: crownRing, z1: H + 1.5, svg: block(crownRing, H - 8, H + 1.5, {
      facade: 'plain', wall: '#dfe6ec', top: '#cfd8e0', shop: 'none'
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
        facade: 'glass', wall: mix(wall, '#c8d2da', 0.35), trim: '#e8eef2', floor: 4.0, bay: 4.2, shop: 'none', top: '#65707a'
      });
      const topRing = insetRing(ring, 0.12);
      const tower = block(topRing, mid, H, {
        facade: 'glass', wall: mix(wall, '#aeb8c2', 0.2), trim: '#e4ebf0', floor: 4.1, bay: 4.0, shop: 'none', top: '#555e66'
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
        facade: 'modern', wall: MAGNET, trim: '#f0e6dc', floor: 4.2, bay: 5.0, shop: 'poi', top: '#5a4540'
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
          s += shape([P(-half, 6), P(half, 6), P(half, H - 3), P(-half, H - 3)], SCREEN, .3);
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
  stepped('w120105804', 'Shibuya Toei Plaza', TOEI, 0.25),
  stepped('w136608990', 'Meikyoku Kissa Lion', '#e8dcc8', 0.35),
];
