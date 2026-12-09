/* Pocket Tokyo landmarks — forms from OSM footprints + Google Photorealistic bake
   (tokyo_r007_c005 / scramble tiles): silver cylindrical 109, LED Q-FRONT, stepped towers.
   Illustrated Pocket City — not photogrammetry mesh. */

const ONE09 = 'w55895868', QFRONT = 'w136691386';
const SILVER = '#c9ced4', SILVER_MID = '#b0b6be', SILVER_DK = '#8a929c', RED109 = '#c8102e';
const QGLASS = '#b0bcc6', SCREEN = '#121820';
const SQUARE = '#9aafbc', PARCO = '#bababa', MAGNET = '#c24a3c', FUKURAS = '#4b5f7d';

function face4(q, col, ink = .4) {
  const n = vNewell(q);
  return vis(n) ? shape(q, tone(n, soft(col)), ink) : '';
}

function radiusOf(ring, c) {
  let s = 0;
  for (const p of ring) s += Math.hypot(p[0] - c[0], p[1] - c[1]);
  return s / ring.length;
}

/** Shibuya 109 — silver cylinder with banded floors + red 109 badge (Google bake r007_c005). */
function shibuya109() {
  const b = findBuilding(ONE09); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const WALL = b.h || 33.6;
  const FLOORS = 8;
  const floorH = WALL / FLOORS;
  const R = Math.min(radiusOf(ring, c) * 0.88, Math.min(L, W) * 0.46);
  const drum = (r, n = 36) => polygon(c[0], c[1], r, n);
  const roofCol = '#9aa3ac';

  return obj(ring, WALL + 2.2, () => {
    let s = '';
    // Podium follows real OSM footprint (irregular base under the cylinder)
    s += block(ring, 0, 2.4, {
      facade: 'plain', wall: SILVER_DK, top: SILVER_MID, shop: 'poi', floor: 3.2, bay: 3.2
    }).draw();

    // Cylindrical shaft — horizontal silver bands like the real 109
    for (let i = 0; i < FLOORS; i++) {
      const z0 = 2.4 + i * floorH;
      const z1 = z0 + floorH - 0.08;
      const r = R * (1 - i * 0.006);
      const bot = drum(r);
      const band = (i % 2 === 0) ? SILVER : '#dfe3e8';
      for (let k = 0; k < bot.length; k++) {
        const a = bot[k], q = bot[(k + 1) % bot.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], band, .22);
      }
      // close each floor slab (prevents see-through “missing roof”)
      s += shape(atZ(drum(r * 0.995), z1), mix(band, '#ffffff', .08), .18);
      // dark window strip mid-band
      if (UPX < 0.62) {
        for (let k = 0; k < bot.length; k += 2) {
          const a = bot[k], q = bot[(k + 1) % bot.length];
          const m0 = z0 + floorH * 0.32, m1 = z0 + floorH * 0.78;
          s += face4([[a[0], a[1], m0], [q[0], q[1], m0], [q[0], q[1], m1], [a[0], a[1], m1]], '#3e4a56', .1);
        }
      }
    }

    // Crown ring + closed flat roof with parapet (Google: pale gravel lid)
    const crownZ = WALL + 0.55;
    s += shape(atZ(drum(R * 0.98), WALL), SILVER_DK, .28);
    const crown = drum(R * 0.96);
    for (let k = 0; k < crown.length; k++) {
      const a = crown[k], q = crown[(k + 1) % crown.length];
      s += face4([[a[0], a[1], WALL], [q[0], q[1], WALL], [q[0], q[1], crownZ], [a[0], a[1], crownZ]], SILVER_DK, .2);
    }
    s += shape(atZ(drum(R * 0.96), crownZ), roofCol, .32);
    s += shape(atZ(drum(R * 0.72), crownZ + 0.35), mix(roofCol, '#7a8088', .2), .25); // mechanical penthouse

    // Red 109 badge facing scramble (toward origin)
    const toC = [-c[0], -c[1]], len = Math.hypot(toC[0], toC[1]) || 1;
    const nx = [toC[0] / len, toC[1] / len], ny = [-nx[1], nx[0]];
    const fx = c[0] + nx[0] * (R - 0.08), fy = c[1] + nx[1] * (R - 0.08);
    const P = (v, z) => [fx + ny[0] * v, fy + ny[1] * v, z];
    if (vis([nx[0], nx[1], 0])) {
      s += shape([P(-5.0, WALL - 8.2), P(5.0, WALL - 8.2), P(5.0, WALL - 2.4), P(-5.0, WALL - 2.4)], RED109, .4);
      if (UPX < 0.5) {
        // simplified white "109" bars
        const bars = [[-4.0, -3.1], [-2.6, -1.7], [-0.5, 0.5], [1.0, 2.2], [2.8, 4.2]];
        for (const [u0, u1] of bars) {
          s += shape([P(u0, WALL - 7.2), P(u1, WALL - 7.2), P(u1, WALL - 3.2), P(u0, WALL - 3.2)], '#f7f2ea', .12);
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
    facade: 'office', wall: QGLASS, glass: ['#b0bcc6', '#c0cad2', '#a0b0ba'],
    trim: '#c8d0d8', frame: '#2a323c', floor: 3.8, bay: 2.6, mullion: 0.08, spandrel: 0.26,
    shop: 'poi', top: '#34343c'
  });
  const leds = ['#ff4d6a', '#4ecbff', '#ffe566', '#7cffb2', '#ff8a4c', '#c792ff', '#ffffff'];
  return obj(ring, WALL + 1.4, () => {
    let s = body.draw();
    // closed roof parapet
    s += shape(atZ(ring, WALL), '#3a4048', .5);
    const roofInner = ring.map(p => [p[0] + (c[0] - p[0]) * 0.12, p[1] + (c[1] - p[1]) * 0.12]);
    s += shape(atZ(roofInner, WALL + 0.7), '#4a5058', .35);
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
          const u1 = u0 + (2 * half - 0.6) / 6 - 0.15;
          const z0 = 8 + row * ((WALL - 12) / 8);
          const z1 = z0 + ((WALL - 12) / 8) - 0.25;
          s += shape([P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)],
            SEASON.night ? leds[(row + col) % leds.length] : mix(leds[(row + col) % leds.length], '#1a2030', .55), .08);
        }
      }
    }
    return s;
  });
}

function scrambleSquare() {
  const b = findBuilding('w617560918'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 230;
  // stepped glass tower — closed roofs on each terrace
  const tiers = [
    { t: 0.00, h: H * 0.42, inset: 0.00 },
    { t: 0.42, h: H * 0.28, inset: 0.06 },
    { t: 0.70, h: H * 0.22, inset: 0.12 },
    { t: 0.92, h: H * 0.08, inset: 0.18 },
  ];
  return obj(ring, H + 1, () => {
    let s = '';
    for (const tier of tiers) {
      const z0 = H * tier.t, z1 = z0 + tier.h;
      const r = ring.map(p => [
        p[0] + (c[0] - p[0]) * tier.inset,
        p[1] + (c[1] - p[1]) * tier.inset,
      ]);
      s += block(r, z0, z1, {
        facade: 'glass', wall: SQUARE, glass: ['#a8b8c2', '#b8c6ce', '#9aadb8'],
        frame: '#3a4550', floor: 3.6, bay: 2.4, mullion: 0.07, spandrel: 0.2,
        top: '#5a6068', shop: 'none'
      }).draw();
      s += shape(atZ(r, z1), '#5a6068', .45);
    }
    return s;
  });
}

function stepped(id, name, wall, insetStep) {
  return {
    name,
    ids: [id],
    build() {
      const b = findBuilding(id); if (!b) return null;
      const ring = ccw(b.ring), { c } = b.obb, H = b.h || 40;
      const steps = 3;
      return obj(ring, H + 1, () => {
        let s = '';
        for (let i = 0; i < steps; i++) {
          const t = i / steps, z0 = H * t, z1 = H * ((i + 1) / steps);
          const inset = insetStep * i;
          const r = ring.map(p => [p[0] + (c[0] - p[0]) * inset, p[1] + (c[1] - p[1]) * inset]);
          s += block(r, z0, z1, {
            facade: 'office', wall, glass: ['#a8b8c2', '#b8c6ce'], frame: '#3a4550',
            floor: 3.5, bay: 2.8, top: mix(wall, '#2a2e34', .35), shop: i ? 'none' : 'poi'
          }).draw();
          s += shape(atZ(r, z1), mix(wall, '#3a3e44', .4), .4);
        }
        return s;
      });
    }
  };
}

function magnet() {
  return {
    name: 'MAGNET',
    ids: ['w116806281'],
    build() {
      const b = findBuilding('w116806281'); if (!b) return null;
      const ring = ccw(b.ring), { c, ax, L, W } = b.obb, H = b.h || 34;
      return obj(ring, H + 1.2, () => {
        let s = block(ring, 0, H, {
          facade: 'modern', wall: MAGNET, glass: ['#a8b8c2'], frame: '#2a3038',
          floor: 3.4, bay: 3.0, top: '#3a2020', shop: 'poi'
        }).draw();
        s += shape(atZ(ring, H), '#4a3030', .45);
        const toC = [-c[0], -c[1]];
        const nx = [-ax[1], ax[0]];
        const side = Math.sign(nx[0] * toC[0] + nx[1] * toC[1]) || -1;
        const faceDir = [nx[0] * side, nx[1] * side];
        const o = [c[0] + faceDir[0] * (W / 2 + 0.04), c[1] + faceDir[1] * (W / 2 + 0.04)];
        const P = (u, z) => [o[0] + ax[0] * u, o[1] + ax[1] * u, z];
        const half = L * 0.4;
        if (vis([faceDir[0], faceDir[1], 0])) {
          s += shape([P(-half, 6), P(half, 6), P(half, H - 3), P(-half, H - 3)], SCREEN, .28);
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
