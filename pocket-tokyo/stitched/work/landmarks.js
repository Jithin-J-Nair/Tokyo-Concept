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

/** Shibuya 109 — from Google Maps 3D ([Google Maps roof study](bc-a8c05dfa-4f50-59b6-a79b-ca132d462374)):
    fat wedge (OSM ring), NE cylindrical drum with OPEN X-lattice crown (no solid lid),
    smaller SW turret, dark gravel roof + one pale shed, red badge on drum. Not a full cylinder. */
function shibuya109() {
  const b = findBuilding(ONE09); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const WALL = b.h || 33.6;
  const ay = [-ax[1], ax[0]];
  // NE drum ≈ east tip of OBB (toward scramble / Bunkamura); SW turret opposite
  const ne = [c[0] + ax[0] * (L * 0.28) + ay[0] * (W * 0.12), c[1] + ax[1] * (L * 0.28) + ay[1] * (W * 0.12)];
  const sw = [c[0] - ax[0] * (L * 0.32) - ay[0] * (W * 0.08), c[1] - ax[1] * (L * 0.32) - ay[1] * (W * 0.08)];
  const Rne = Math.min(W, L) * 0.22;
  const Rsw = Math.min(W, L) * 0.10;
  const drumAt = (cx, cy, r, n = 36) => polygon(cx, cy, r, n);

  return obj(ring, WALL + 6, () => {
    let s = '';
    // Main wedge body — silver banded retail mass on real OSM footprint
    s += block(ring, 0, WALL, {
      facade: 'modern', wall: [SILVER, SILVER_BAND], glass: ['#4a5560', '#3a4652'],
      frame: '#6a7078', floor: WALL / 8, bay: 3.2, top: GRAVEL, shop: 'poi', parapet: 0.55
    }).draw();
    s += closedLid(ring, WALL, GRAVEL);

    // Pale-white shed ~1/4 of roof (Google: metal box, slight pitch)
    const shedC = [c[0] - ax[0] * 4, c[1] - ax[1] * 4];
    const shed = [
      [shedC[0] + ax[0] * 9 + ay[0] * 5, shedC[1] + ax[1] * 9 + ay[1] * 5],
      [shedC[0] - ax[0] * 9 + ay[0] * 5, shedC[1] - ax[1] * 9 + ay[1] * 5],
      [shedC[0] - ax[0] * 9 - ay[0] * 5, shedC[1] - ax[1] * 9 - ay[1] * 5],
      [shedC[0] + ax[0] * 9 - ay[0] * 5, shedC[1] + ax[1] * 9 - ay[1] * 5],
    ];
    if (shed.every(p => inside(p, ring))) {
      s += block(shed, WALL, WALL + 3.2, {
        facade: 'plain', wall: '#e8e6e0', top: '#d8d4cc', shop: 'none'
      }).draw();
      // gentle ridge
      const ridge = [
        [shedC[0] + ax[0] * 8, shedC[1] + ax[1] * 8, WALL + 3.8],
        [shedC[0] - ax[0] * 8, shedC[1] - ax[1] * 8, WALL + 3.8],
      ];
      s += edge(ridge[0], ridge[1], '#c8c4bc', .2);
    }

    // A few tiny rust edge boxes (Google: 3–4 along NW edge) — not a grid
    for (let i = 0; i < 3; i++) {
      const t = -0.2 + i * 0.18;
      const bx = c[0] + ax[0] * (L * t) + ay[0] * (W * 0.38);
      const by = c[1] + ax[1] * (L * t) + ay[1] * (W * 0.38);
      const hut = rect(bx, by, 2.2, 1.6);
      if (hut.every(p => inside(p, ring))) {
        s += block(hut, WALL, WALL + 1.4, { facade: 'plain', wall: '#8a5a48', top: '#6a4030', shop: 'none' }).draw();
      }
    }

    // NE cylindrical drum — rises above main roof; OPEN lattice crown (no solid lid)
    const drumH = WALL + 4.5;
    const dRing = drumAt(ne[0], ne[1], Rne);
    for (let i = 0; i < 8; i++) {
      const z0 = i * (drumH / 8), z1 = (i + 1) * (drumH / 8) - 0.05;
      const band = i % 2 ? SILVER : SILVER_BAND;
      const bot = drumAt(ne[0], ne[1], Rne * (1 - i * 0.004));
      for (let k = 0; k < bot.length; k++) {
        const a = bot[k], q = bot[(k + 1) % bot.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], band, .18);
      }
    }
    // Open rim + X-braced steel lattice (Google: billboard/antenna cage)
    const rimZ = drumH, topZ = drumH + 3.2;
    const outer = drumAt(ne[0], ne[1], Rne * 0.98, 24);
    const inner = drumAt(ne[0], ne[1], Rne * 0.72, 24);
    for (let k = 0; k < outer.length; k++) {
      const a = outer[k], q = outer[(k + 1) % outer.length];
      s += edge([a[0], a[1], rimZ], [q[0], q[1], rimZ], '#4a5058', .14);
      s += edge([a[0], a[1], topZ], [q[0], q[1], topZ], '#4a5058', .12);
      s += edge([a[0], a[1], rimZ], [a[0], a[1], topZ], '#5a6068', .1);
    }
    for (let k = 0; k < 8; k++) {
      const a = outer[k * 3], b2 = outer[(k * 3 + 6) % outer.length];
      s += edge([a[0], a[1], rimZ + 0.2], [b2[0], b2[1], topZ - 0.2], '#3a4048', .09);
      s += edge([a[0], a[1], topZ - 0.2], [b2[0], b2[1], rimZ + 0.2], '#3a4048', .09);
    }
    // Pyramid billboard scaffold between main block and drum (Google NE edge)
    const sc = [(c[0] + ne[0]) / 2, (c[1] + ne[1]) / 2];
    s += edge([sc[0], sc[1], WALL], [sc[0], sc[1], WALL + 5], '#4a4e54', .12);
    s += edge([sc[0] - 2, sc[1], WALL + 4.5], [sc[0] + 2, sc[1], WALL + 4.5], '#4a4e54', .1);
    s += edge([sc[0], sc[1] - 2, WALL + 4.5], [sc[0], sc[1] + 2, WALL + 4.5], '#4a4e54', .1);

    // Smaller SW round turret
    const swRing = drumAt(sw[0], sw[1], Rsw, 20);
    for (let i = 0; i < 5; i++) {
      const z0 = WALL * 0.55 + i * ((WALL * 0.45) / 5), z1 = z0 + (WALL * 0.45) / 5;
      for (let k = 0; k < swRing.length; k++) {
        const a = swRing[k], q = swRing[(k + 1) % swRing.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], SILVER_DK, .16);
      }
    }
    s += closedLid(drumAt(sw[0], sw[1], Rsw * 0.95, 20), WALL, GRAVEL);

    // Red 109 badge on drum face toward scramble (origin)
    const toO = [-ne[0], -ne[1]], len = Math.hypot(toO[0], toO[1]) || 1;
    const nx = [toO[0] / len, toO[1] / len], ny = [-nx[1], nx[0]];
    const fx = ne[0] + nx[0] * (Rne * 0.96), fy = ne[1] + nx[1] * (Rne * 0.96);
    const P = (v, z) => [fx + ny[0] * v, fy + ny[1] * v, z];
    if (vis([nx[0], nx[1], 0])) {
      s += shape([P(-4.5, WALL * 0.55), P(4.5, WALL * 0.55), P(4.5, WALL * 0.85), P(-4.5, WALL * 0.85)], RED109, .4);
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
    // Google Maps 3D: tan observation deck + rectangular green turf with circled H; east mechanical strip
    const deck = topRing.map(p => [p[0] + (c[0] - p[0]) * 0.08, p[1] + (c[1] - p[1]) * 0.08]);
    s += closedLid(deck, H + 0.04, '#c4a882'); // terracotta / tan deck
    const green = topRing.map(p => [p[0] + (c[0] - p[0]) * 0.42, p[1] + (c[1] - p[1]) * 0.42]);
    s += closedLid(green, H + 0.1, '#4a8a4a');
    const R = Math.min(b.obb.L, b.obb.W) * 0.09;
    s += closedLid(polygon(c[0], c[1], R, 28), H + 0.16, '#5a9a5a');
    s += closedLid(polygon(c[0], c[1], R * 0.55, 20), H + 0.2, '#e8ece8'); // H disk
    // east mechanical louvers (one strip, not cube spam)
    const ax = b.obb.ax, ay = [-ax[1], ax[0]];
    const mx = c[0] + ay[0] * (b.obb.W * 0.28), my = c[1] + ay[1] * (b.obb.W * 0.28);
    const mech = [
      [mx + ax[0] * 8 + ay[0] * 2.5, my + ax[1] * 8 + ay[1] * 2.5],
      [mx - ax[0] * 8 + ay[0] * 2.5, my - ax[1] * 8 + ay[1] * 2.5],
      [mx - ax[0] * 8 - ay[0] * 2.5, my - ax[1] * 8 - ay[1] * 2.5],
      [mx + ax[0] * 8 - ay[0] * 2.5, my + ax[1] * 8 - ay[1] * 2.5],
    ];
    s += block(mech, H, H + 2.2, { facade: 'plain', wall: '#5a6068', top: '#4a5058', shop: 'none' }).draw();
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
