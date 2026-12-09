/* Pocket Tokyo landmarks — massing learned from Google Maps 3D / bake tiles
   r007_c005–c006, r006_c005, r008_c005 (Shibuya scramble).
   Illustrated Pocket City — not photogrammetry. NO fake AC-cube roofs. */

const ONE09 = 'w55895868', QFRONT = 'w136691386';
const SILVER = '#c5c9ce', SILVER_MID = '#b0b6be', SILVER_BAND = '#d2d6db', SILVER_DK = '#8b929a';
const RED109 = '#c8102e';
const QGLASS = '#9aafbc', SCREEN = '#121820';
const SQUARE = '#a8b8c2', PARCO = '#b4b4b4', MAGNET = '#c24a3c', FUKURAS = '#5a6e82';
const GRAVEL = '#6e7278', GRAVEL_LT = '#9aa0a6';

function face4(q, col, ink = .35) {
  const n = vNewell(q);
  return vis(n) ? shape(q, tone(n, soft(col)), ink) : '';
}

function radiusOf(ring, c) {
  let s = 0;
  for (const p of ring) s += Math.hypot(p[0] - c[0], p[1] - c[1]);
  return s / ring.length;
}

function closedLid(ring, z, col) {
  return shape(atZ(ring, z), col, .45);
}

/** Shibuya 109 — Google 3D: silver cylindrical tower on irregular podium, banded floors,
    flat gravel crown, red 109 badge toward scramble. Slight upward taper. */
function shibuya109() {
  const b = findBuilding(ONE09); if (!b) return null;
  const ring = ccw(b.ring), { c } = b.obb;
  const WALL = b.h || 33.6;
  const FLOORS = 8;
  const floorH = (WALL - 2.8) / FLOORS;
  const R0 = Math.min(radiusOf(ring, c) * 0.86, Math.min(b.obb.L, b.obb.W) * 0.45);
  const drum = (r, n = 40) => polygon(c[0], c[1], r, n);

  return obj(ring, WALL + 2.5, () => {
    let s = '';
    // Irregular retail podium = OSM footprint (Google: wider base under cylinder)
    s += block(ring, 0, 2.8, {
      facade: 'plain', wall: SILVER_DK, top: GRAVEL, shop: 'poi', floor: 3.2, bay: 3.4
    }).draw();
    s += closedLid(ring, 2.8, GRAVEL);

    for (let i = 0; i < FLOORS; i++) {
      const z0 = 2.8 + i * floorH;
      const z1 = z0 + floorH - 0.06;
      const r = R0 * (1 - i * 0.012); // gentle taper like real 109
      const bot = drum(r);
      const band = (i % 2 === 0) ? SILVER : SILVER_BAND;
      for (let k = 0; k < bot.length; k++) {
        const a = bot[k], q = bot[(k + 1) % bot.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], band, .2);
      }
      s += closedLid(drum(r * 0.998), z1, mix(band, '#fff', .06));
      if (UPX < 0.6) {
        for (let k = 0; k < bot.length; k += 2) {
          const a = bot[k], q = bot[(k + 1) % bot.length];
          const m0 = z0 + floorH * 0.3, m1 = z0 + floorH * 0.75;
          s += face4([[a[0], a[1], m0], [q[0], q[1], m0], [q[0], q[1], m1], [a[0], a[1], m1]], '#3a4652', .08);
        }
      }
    }

    // Crown: flat gravel + low parapet ring (Google: clean lid, not AC farm)
    const crown = WALL + 0.45;
    s += closedLid(drum(R0 * 0.97), WALL, SILVER_DK);
    const rim = drum(R0 * 0.95);
    for (let k = 0; k < rim.length; k++) {
      const a = rim[k], q = rim[(k + 1) % rim.length];
      s += face4([[a[0], a[1], WALL], [q[0], q[1], WALL], [q[0], q[1], crown], [a[0], a[1], crown]], SILVER_DK, .18);
    }
    s += closedLid(drum(R0 * 0.95), crown, GRAVEL_LT);
    // One real elevator overrun (small), not cube spam
    s += closedLid(drum(R0 * 0.28), crown + 1.6, '#7a8088');
    for (let k = 0; k < 16; k++) {
      const a = drum(R0 * 0.28, 16)[k], q = drum(R0 * 0.28, 16)[(k + 1) % 16];
      s += face4([[a[0], a[1], crown], [q[0], q[1], crown], [q[0], q[1], crown + 1.6], [a[0], a[1], crown + 1.6]], '#6a7078', .15);
    }

    // Red 109 badge toward scramble (origin)
    const toC = [-c[0], -c[1]], len = Math.hypot(toC[0], toC[1]) || 1;
    const nx = [toC[0] / len, toC[1] / len], ny = [-nx[1], nx[0]];
    const fx = c[0] + nx[0] * (R0 * 0.92), fy = c[1] + nx[1] * (R0 * 0.92);
    const P = (v, z) => [fx + ny[0] * v, fy + ny[1] * v, z];
    if (vis([nx[0], nx[1], 0])) {
      s += shape([P(-5.2, WALL - 8.5), P(5.2, WALL - 8.5), P(5.2, WALL - 2.6), P(-5.2, WALL - 2.6)], RED109, .42);
      if (UPX < 0.5) {
        for (const [u0, u1] of [[-4.1, -3.0], [-2.4, -1.3], [-0.4, 0.7], [1.2, 2.4], [3.0, 4.3]]) {
          s += shape([P(u0, WALL - 7.4), P(u1, WALL - 7.4), P(u1, WALL - 3.4), P(u0, WALL - 3.4)], '#f7f2ea', .1);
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
    facade: 'office', wall: QGLASS, glass: ['#9aafbc', '#a8b8c2', '#8aa0ae'],
    trim: '#c8d0d8', frame: '#2a323c', floor: 3.8, bay: 2.6, mullion: 0.08, spandrel: 0.26,
    shop: 'poi', top: GRAVEL
  });
  const leds = ['#ff4d6a', '#4ecbff', '#ffe566', '#7cffb2', '#ff8a4c', '#c792ff'];
  return obj(ring, WALL + 2, () => {
    let s = body.draw();
    s += closedLid(ring, WALL, GRAVEL);
    const roofInner = ring.map(p => [p[0] + (c[0] - p[0]) * 0.14, p[1] + (c[1] - p[1]) * 0.14]);
    // one mechanical penthouse
    s += block(roofInner, WALL, WALL + 3.2, {
      facade: 'plain', wall: '#5a6068', top: GRAVEL_LT, shop: 'none'
    }).draw();
    const toC = [-c[0], -c[1]];
    const nx = [-ax[1], ax[0]];
    const side = Math.sign(nx[0] * toC[0] + nx[1] * toC[1]) || -1;
    const faceDir = [nx[0] * side, nx[1] * side];
    const o = [c[0] + faceDir[0] * (W / 2 + 0.05), c[1] + faceDir[1] * (W / 2 + 0.05)];
    const P = (u, z) => [o[0] + ax[0] * u, o[1] + ax[1] * u, z];
    const half = L * 0.44;
    if (vis([faceDir[0], faceDir[1], 0])) {
      s += shape([P(-half, 7.2), P(half, 7.2), P(half, WALL - 3.2), P(-half, WALL - 3.2)], SCREEN, .28);
      if (UPX < 0.55) {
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
  const ring = ccw(b.ring), { c } = b.obb;
  const H = b.h || 230;
  const tiers = [
    { t: 0.00, h: H * 0.40, inset: 0.00 },
    { t: 0.40, h: H * 0.28, inset: 0.05 },
    { t: 0.68, h: H * 0.22, inset: 0.11 },
    { t: 0.90, h: H * 0.10, inset: 0.17 },
  ];
  return obj(ring, H + 2, () => {
    let s = '';
    let topRing = ring;
    for (const tier of tiers) {
      const z0 = H * tier.t, z1 = z0 + tier.h;
      const r = ring.map(p => [
        p[0] + (c[0] - p[0]) * tier.inset,
        p[1] + (c[1] - p[1]) * tier.inset,
      ]);
      topRing = r;
      s += block(r, z0, z1, {
        facade: 'glass', wall: SQUARE, glass: ['#a8b8c2', '#b8c6ce', '#9aadb8'],
        frame: '#3a4550', floor: 3.6, bay: 2.4, mullion: 0.07, spandrel: 0.2,
        top: GRAVEL, shop: 'none'
      }).draw();
      s += closedLid(r, z1, GRAVEL);
    }
    // Google: helipad on Scramble Square crown — green circle + H
    const pad = topRing.map(p => [p[0] + (c[0] - p[0]) * 0.35, p[1] + (c[1] - p[1]) * 0.35]);
    s += closedLid(pad, H + 0.05, '#4a7a4a');
    const R = Math.min(b.obb.L, b.obb.W) * 0.12;
    s += closedLid(polygon(c[0], c[1], R, 24), H + 0.12, '#5a8a5a');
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
      return obj(ring, H + 1.5, () => {
        let s = '';
        let top = ring;
        for (let i = 0; i < steps; i++) {
          const t = i / steps, z0 = H * t, z1 = H * ((i + 1) / steps);
          const inset = insetStep * i;
          const r = ring.map(p => [p[0] + (c[0] - p[0]) * inset, p[1] + (c[1] - p[1]) * inset]);
          top = r;
          s += block(r, z0, z1, {
            facade: 'office', wall, glass: ['#a8b8c2', '#b8c6ce'], frame: '#3a4550',
            floor: 3.5, bay: 2.8, top: GRAVEL, shop: i ? 'none' : 'poi'
          }).draw();
          s += closedLid(r, z1, GRAVEL);
        }
        // one penthouse on crown only
        const ph = top.map(p => [p[0] + (c[0] - p[0]) * 0.45, p[1] + (c[1] - p[1]) * 0.45]);
        s += block(ph, H, H + 3.0, { facade: 'plain', wall: '#5a6068', top: GRAVEL_LT, shop: 'none' }).draw();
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
      return obj(ring, H + 1.5, () => {
        let s = block(ring, 0, H, {
          facade: 'modern', wall: MAGNET, glass: ['#a8b8c2'], frame: '#2a3038',
          floor: 3.4, bay: 3.0, top: GRAVEL, shop: 'poi'
        }).draw();
        s += closedLid(ring, H, GRAVEL);
        const ph = ring.map(p => [p[0] + (c[0] - p[0]) * 0.4, p[1] + (c[1] - p[1]) * 0.4]);
        s += block(ph, H, H + 2.8, { facade: 'plain', wall: '#4a3030', top: GRAVEL_LT, shop: 'none' }).draw();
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
