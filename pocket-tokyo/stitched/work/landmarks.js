/* Pocket Tokyo landmarks — massing from Google Maps / Earth 3D
   [Google Maps building study](bc-a8c05dfa-4f50-59b6-a79b-ca132d462374)
   + user Google Earth Shibuya tab (refs/google-3d/earth/).
   Illustrated Pocket City — not photogrammetry. */

const ONE09 = 'w55895868', QFRONT = 'w136691386';
const SILVER = '#c5c9ce', SILVER_MID = '#b0b6be', SILVER_BAND = '#d2d6db', SILVER_DK = '#8b929a';
const RED109 = '#c8102e';
const QGLASS = '#9aafbc', SCREEN = '#121820';
const SQUARE = '#a8b8c2', PARCO = '#b4b4b4', MAGNET = '#c24a3c', FUKURAS = '#5a6e82';
const GRAVEL = '#6e7278', GRAVEL_LT = '#9aa0a6';
const CREAM = '#e6dfd2', CREAM_DK = '#d0c8b8';
const GLASS_COOL = ['#9aafbc', '#a8b8c2', '#8aa0ae'];
const GLASS_STREAM = ['#c8d4dc', '#a8b8c8', '#d8e0e6', '#98a8b8'];

function face4(q, col, ink = .35) {
  const n = vNewell(q);
  return vis(n) ? shape(q, tone(n, soft(col)), ink) : '';
}

function closedLid(ring, z, col) {
  return shape(atZ(ring, z), col, .45);
}

function insetRing(ring, c, t) {
  return ring.map(p => [p[0] + (c[0] - p[0]) * t, p[1] + (c[1] - p[1]) * t]);
}

function helipadAt(c, z, R, turf = '#4a9a4a', ringCol = '#e8c84a', disk = '#e8ece8') {
  let s = closedLid(polygon(c[0], c[1], R * 1.15, 28), z, turf);
  s += closedLid(polygon(c[0], c[1], R * 0.95, 28), z + 0.04, ringCol);
  s += closedLid(polygon(c[0], c[1], R * 0.55, 20), z + 0.08, disk);
  return s;
}

function mechStrip(c, ax, ay, L, W, z, h = 2.2) {
  const mx = c[0] + ay[0] * (W * 0.28), my = c[1] + ay[1] * (W * 0.28);
  const mech = [
    [mx + ax[0] * L + ay[0] * 2.2, my + ax[1] * L + ay[1] * 2.2],
    [mx - ax[0] * L + ay[0] * 2.2, my - ax[1] * L + ay[1] * 2.2],
    [mx - ax[0] * L - ay[0] * 2.2, my - ax[1] * L - ay[1] * 2.2],
    [mx + ax[0] * L - ay[0] * 2.2, my + ax[1] * L - ay[1] * 2.2],
  ];
  return block(mech, z, z + h, { facade: 'plain', wall: '#5a6068', top: '#4a5058', shop: 'none' });
}

function steppedTower(ring, c, H, tiers, paint) {
  return () => {
    let s = '', top = ring;
    for (const tier of tiers) {
      const z0 = H * tier.t, z1 = z0 + tier.h;
      const r = insetRing(ring, c, tier.inset);
      top = r;
      s += block(r, z0, z1, paint(tier)).draw();
      s += closedLid(r, z1, tier.lid || GRAVEL);
    }
    return { s, top };
  };
}

/** Shibuya 109 — fat wedge + NE open X-lattice drum (Google: not solid lid). */
function shibuya109() {
  const b = findBuilding(ONE09); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const WALL = b.h || 33.6;
  const ay = [-ax[1], ax[0]];
  const ne = [c[0] + ax[0] * (L * 0.28) + ay[0] * (W * 0.12), c[1] + ax[1] * (L * 0.28) + ay[1] * (W * 0.12)];
  const sw = [c[0] - ax[0] * (L * 0.32) - ay[0] * (W * 0.08), c[1] - ax[1] * (L * 0.32) - ay[1] * (W * 0.08)];
  const Rne = Math.min(W, L) * 0.22;
  const Rsw = Math.min(W, L) * 0.10;
  const drumAt = (cx, cy, r, n = 36) => polygon(cx, cy, r, n);

  return obj(ring, WALL + 6, () => {
    let s = '';
    s += block(ring, 0, WALL, {
      facade: 'modern', wall: [SILVER, SILVER_BAND], glass: ['#4a5560', '#3a4652'],
      frame: '#6a7078', floor: WALL / 8, bay: 3.2, top: GRAVEL, shop: 'poi', parapet: 0.55
    }).draw();
    s += closedLid(ring, WALL, GRAVEL);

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
      s += edge([shedC[0] + ax[0] * 8, shedC[1] + ax[1] * 8, WALL + 3.8],
        [shedC[0] - ax[0] * 8, shedC[1] - ax[1] * 8, WALL + 3.8], '#c8c4bc', .2);
    }

    for (let i = 0; i < 3; i++) {
      const t = -0.2 + i * 0.18;
      const bx = c[0] + ax[0] * (L * t) + ay[0] * (W * 0.38);
      const by = c[1] + ax[1] * (L * t) + ay[1] * (W * 0.38);
      const hut = rect(bx, by, 2.2, 1.6);
      if (hut.every(p => inside(p, ring))) {
        s += block(hut, WALL, WALL + 1.4, { facade: 'plain', wall: '#8a5a48', top: '#6a4030', shop: 'none' }).draw();
      }
    }

    const drumH = WALL + 4.5;
    for (let i = 0; i < 8; i++) {
      const z0 = i * (drumH / 8), z1 = (i + 1) * (drumH / 8) - 0.05;
      const band = i % 2 ? SILVER : SILVER_BAND;
      const bot = drumAt(ne[0], ne[1], Rne * (1 - i * 0.004));
      for (let k = 0; k < bot.length; k++) {
        const a = bot[k], q = bot[(k + 1) % bot.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], band, .18);
      }
    }
    const rimZ = drumH, topZ = drumH + 3.2;
    const outer = drumAt(ne[0], ne[1], Rne * 0.98, 24);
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
    const sc = [(c[0] + ne[0]) / 2, (c[1] + ne[1]) / 2];
    s += edge([sc[0], sc[1], WALL], [sc[0], sc[1], WALL + 5], '#4a4e54', .12);
    s += edge([sc[0] - 2, sc[1], WALL + 4.5], [sc[0] + 2, sc[1], WALL + 4.5], '#4a4e54', .1);

    const swRing = drumAt(sw[0], sw[1], Rsw, 20);
    for (let i = 0; i < 5; i++) {
      const z0 = WALL * 0.55 + i * ((WALL * 0.45) / 5), z1 = z0 + (WALL * 0.45) / 5;
      for (let k = 0; k < swRing.length; k++) {
        const a = swRing[k], q = swRing[(k + 1) % swRing.length];
        s += face4([[a[0], a[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [a[0], a[1], z1]], SILVER_DK, .16);
      }
    }
    s += closedLid(drumAt(sw[0], sw[1], Rsw * 0.95, 20), WALL, GRAVEL);

    const toO = [-ne[0], -ne[1]], len = Math.hypot(toO[0], toO[1]) || 1;
    const nx = [toO[0] / len, toO[1] / len], ny = [-nx[1], nx[0]];
    const fx = ne[0] + nx[0] * (Rne * 0.96), fy = ne[1] + nx[1] * (Rne * 0.96);
    const P = (v, z) => [fx + ny[0] * v, fy + ny[1] * v, z];
    if (vis([nx[0], nx[1], 0])) {
      // Google Earth: pink 109 band + dark H&M / poster panel on drum
      s += shape([P(-5.2, WALL * 0.62), P(5.2, WALL * 0.62), P(5.2, WALL * 0.88), P(-5.2, WALL * 0.88)], '#e02070', .35);
      s += shape([P(-6.5, WALL * 0.22), P(6.5, WALL * 0.22), P(6.5, WALL * 0.55), P(-6.5, WALL * 0.55)], '#1a1c22', .28);
      s += shape([P(-2.2, WALL * 0.32), P(2.2, WALL * 0.32), P(2.2, WALL * 0.48), P(-2.2, WALL * 0.48)], '#c4102e', .2);
    }
    return s;
  });
}

/** Rooftop sign cube (THE PRIME / LOFT) — from Google Earth Shibuya. */
function roofSignCube(c, ax, ay, z, w, d, h, faceCol, topCol) {
  const ring = [
    [c[0] + ax[0] * w + ay[0] * d, c[1] + ax[1] * w + ay[1] * d],
    [c[0] - ax[0] * w + ay[0] * d, c[1] - ax[1] * w + ay[1] * d],
    [c[0] - ax[0] * w - ay[0] * d, c[1] - ax[1] * w - ay[1] * d],
    [c[0] + ax[0] * w - ay[0] * d, c[1] + ax[1] * w - ay[1] * d],
  ];
  let s = block(ring, z, z + h, { facade: 'plain', wall: faceCol, top: topCol || faceCol, shop: 'none' }).draw();
  s += edge([ring[0][0], ring[0][1], z + h], [ring[2][0], ring[2][1], z + h + 1.2], '#c8ccd0', .08);
  s += edge([ring[1][0], ring[1][1], z + h], [ring[3][0], ring[3][1], z + h + 1.2], '#c8ccd0', .08);
  return s;
}

function thePrime() {
  const b = findBuilding('w116710255'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 37;
  const ay = [-ax[1], ax[0]];
  return obj(ring, H + 6, () => {
    let s = block(ring, 0, H, {
      facade: 'modern', wall: ['#d8d4cc', '#c8c4bc'], glass: GLASS_COOL,
      frame: '#6a6860', floor: 3.4, bay: 3.0, top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, H, GRAVEL);
    s += block(insetRing(ring, c, 0.4), H, H + 2.0, {
      facade: 'plain', wall: '#5a6068', top: GRAVEL_LT, shop: 'none'
    }).draw();
    const sc = [c[0] + ax[0] * (L * 0.25) + ay[0] * (W * 0.2), c[1] + ax[1] * (L * 0.25) + ay[1] * (W * 0.2)];
    if (inside(sc, ring)) s += roofSignCube(sc, ax, ay, H + 2.0, 4.5, 2.2, 3.2, '#1a4a9a', '#153d80');
    return s;
  });
}

function shibutoCinema() {
  const b = findBuilding('w136587834'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 49;
  const ay = [-ax[1], ax[0]];
  return obj(ring, H + 3, () => {
    let s = block(ring, 0, H, {
      facade: 'office', wall: ['#6a6e74', '#5a5e64'], glass: ['#4a5058', '#3a4048'],
      frame: '#2a2e34', floor: 3.5, bay: 2.6, top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, H, GRAVEL);
    const nx = [-ax[1], ax[0]];
    const toC = [-c[0], -c[1]];
    const side = Math.sign(nx[0] * toC[0] + nx[1] * toC[1]) || -1;
    const faceDir = [nx[0] * side, nx[1] * side];
    const o = [c[0] + faceDir[0] * (W / 2 + 0.04), c[1] + faceDir[1] * (W / 2 + 0.04)];
    const P = (u, z) => [o[0] + ax[0] * u, o[1] + ax[1] * u, z];
    if (vis([faceDir[0], faceDir[1], 0])) {
      s += shape([P(-4, H * 0.72), P(4, H * 0.72), P(4, H * 0.88), P(-4, H * 0.88)], '#c4102e', .3);
      s += shape([P(-3.2, H * 0.76), P(3.2, H * 0.76), P(3.2, H * 0.84), P(-3.2, H * 0.84)], '#f4f4f4', .15);
    }
    s += mechStrip(c, ax, ay, 5, W, H).draw();
    s += edge([c[0] + ay[0] * (W * 0.48), c[1] + ay[1] * (W * 0.48), H * 0.4],
      [c[0] + ay[0] * (W * 0.48), c[1] + ay[1] * (W * 0.48), H * 0.9], '#4a5058', .1);
    return s;
  });
}

function seibuLoft() {
  const b = findBuilding('w136692138'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 34;
  const ay = [-ax[1], ax[0]];
  return obj(ring, H + 5, () => {
    let s = block(ring, 0, H, {
      facade: 'modern', wall: ['#e8e4dc', '#d8d4cc'], glass: GLASS_COOL,
      frame: '#6a6860', floor: 3.4, bay: 3.2, top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, H, GRAVEL);
    const sc = [c[0] + ax[0] * (L * 0.15), c[1] + ax[1] * (L * 0.15)];
    if (inside(sc, ring)) s += roofSignCube(sc, ax, ay, H, 5.0, 2.0, 2.8, '#f0d040', '#e0c030');
    return s;
  });
}

function qFront() {
  const b = findBuilding(QFRONT); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb, WALL = b.h || 45.9;
  const body = block(ring, 0, WALL, {
    facade: 'office', wall: QGLASS, glass: GLASS_COOL,
    trim: '#c8d0d8', frame: '#2a323c', floor: 3.8, bay: 2.6, mullion: 0.08, spandrel: 0.26,
    shop: 'poi', top: GRAVEL
  });
  const leds = ['#ff4d6a', '#4ecbff', '#ffe566', '#7cffb2', '#ff8a4c', '#c792ff'];
  return obj(ring, WALL + 2, () => {
    let s = body.draw();
    s += closedLid(ring, WALL, GRAVEL);
    // Google: recessed glass-grid roof well + corner mech
    const well = insetRing(ring, c, 0.22);
    s += closedLid(well, WALL - 0.4, '#7a8a94');
    s += block(insetRing(ring, c, 0.55), WALL, WALL + 2.4, {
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
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 230;
  const ay = [-ax[1], ax[0]];
  const tiers = [
    { t: 0.00, h: H * 0.40, inset: 0.00 },
    { t: 0.40, h: H * 0.28, inset: 0.05 },
    { t: 0.68, h: H * 0.22, inset: 0.11 },
    { t: 0.90, h: H * 0.10, inset: 0.17 },
  ];
  return obj(ring, H + 2, () => {
    let s = '', topRing = ring;
    for (const tier of tiers) {
      const z0 = H * tier.t, z1 = z0 + tier.h;
      const r = insetRing(ring, c, tier.inset);
      topRing = r;
      s += block(r, z0, z1, {
        facade: 'glass', wall: SQUARE, glass: GLASS_COOL,
        frame: '#3a4550', floor: 3.6, bay: 2.4, mullion: 0.07, spandrel: 0.2,
        top: GRAVEL, shop: 'none'
      }).draw();
      s += closedLid(r, z1, GRAVEL);
    }
    // Shibuya Sky: tan deck tiers + green turf + circled H
    const deck = insetRing(topRing, c, 0.08);
    s += closedLid(deck, H + 0.04, '#c4a882');
    const mid = insetRing(topRing, c, 0.22);
    s += closedLid(mid, H + 0.08, '#b89872');
    const green = insetRing(topRing, c, 0.42);
    s += closedLid(green, H + 0.12, '#4a8a4a');
    s += helipadAt(c, H + 0.16, Math.min(L, W) * 0.09, '#5a9a5a', '#e8c84a', '#e8ece8');
    s += mechStrip(c, ax, ay, 8, W, H).draw();
    return s;
  });
}

/** Cerulean Tower — cream slab, stepped crown, yellow-green helipad (Google). */
function ceruleanTower() {
  const b = findBuilding('w55441040'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 184;
  const ay = [-ax[1], ax[0]];
  const tiers = [
    { t: 0.00, h: H * 0.55, inset: 0.00 },
    { t: 0.55, h: H * 0.25, inset: 0.06 },
    { t: 0.80, h: H * 0.14, inset: 0.12 },
    { t: 0.94, h: H * 0.06, inset: 0.18 },
  ];
  return obj(ring, H + 3, () => {
    let s = '', top = ring;
    for (const tier of tiers) {
      const z0 = H * tier.t, z1 = z0 + tier.h;
      const r = insetRing(ring, c, tier.inset);
      top = r;
      s += block(r, z0, z1, {
        facade: 'office', wall: [CREAM, CREAM_DK], glass: ['#6a7a88', '#7a8a98'],
        frame: '#9a9488', floor: 3.5, bay: 2.2, mullion: 0.06, spandrel: 0.22,
        top: GRAVEL, shop: tier.t === 0 ? 'poi' : 'none'
      }).draw();
      s += closedLid(r, z1, GRAVEL);
    }
    s += helipadAt(c, H + 0.2, Math.min(L, W) * 0.16, '#8bc34a', '#f0d040', '#f4f6f0');
    s += mechStrip(c, ax, ay, 6, W * 0.9, H - 2, 2.5).draw();
    // low curved podium cue (Noh theatre side) — elliptical cap at SW
    const pod = [c[0] - ax[0] * (L * 0.35) - ay[0] * (W * 0.45), c[1] - ax[1] * (L * 0.35) - ay[1] * (W * 0.45)];
    const podR = Math.min(L, W) * 0.18;
    if (inside(pod, ring) || true) {
      const pr = polygon(pod[0], pod[1], podR, 20);
      s += block(pr, 0, 12, {
        facade: 'plain', wall: '#d8d0c4', top: '#c8c0b4', shop: 'none'
      }).draw();
      // lattice dome cue
      for (let k = 0; k < 8; k++) {
        const a = polygon(pod[0], pod[1], podR * 0.9, 16)[k * 2];
        if (a) s += edge([a[0], a[1], 12], [pod[0], pod[1], 16], '#6a7068', .08);
      }
    }
    return s;
  });
}

/** Shibuya Stream — mosaic glass slab, stepped crown, green/orange helipad. */
function shibuyaStream() {
  const b = findBuilding('w521438304'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 180;
  const ay = [-ax[1], ax[0]];
  const tiers = [
    { t: 0.00, h: H * 0.62, inset: 0.00 },
    { t: 0.62, h: H * 0.22, inset: 0.07 },
    { t: 0.84, h: H * 0.16, inset: 0.14 },
  ];
  return obj(ring, H + 3, () => {
    let s = '', top = ring;
    for (const tier of tiers) {
      const z0 = H * tier.t, z1 = z0 + tier.h;
      const r = insetRing(ring, c, tier.inset);
      top = r;
      s += block(r, z0, z1, {
        facade: 'glass', wall: '#c8d0d8', glass: GLASS_STREAM,
        frame: '#6a7888', floor: 3.7, bay: 2.3, mullion: 0.05, spandrel: 0.18,
        top: GRAVEL, shop: tier.t === 0 ? 'poi' : 'none'
      }).draw();
      s += closedLid(r, z1, GRAVEL);
    }
    // lower-tier teal/orange court cue
    const court = insetRing(top, c, 0.35);
    s += closedLid(court, H * 0.84 + 0.1, '#2a9a8a');
    s += closedLid(insetRing(court, c, 0.4), H * 0.84 + 0.14, '#e07040');
    s += helipadAt(c, H + 0.2, Math.min(L, W) * 0.12, '#4a9a4a', '#e07040', '#f0f2ee');
    s += mechStrip(c, ax, ay, 9, W, H).draw();
    return s;
  });
}

/** Sakura Stage SHIBUYA Tower — pale stepped slab + terrace greens. */
function sakuraStage() {
  const b = findBuilding('w1200029947'); if (!b) return null;
  const ring = ccw(b.ring), { c } = b.obb;
  const H = b.h || 180;
  const tiers = [
    { t: 0.00, h: H * 0.50, inset: 0.00, lid: GRAVEL },
    { t: 0.50, h: H * 0.28, inset: 0.08, lid: '#6a8a5a' },
    { t: 0.78, h: H * 0.22, inset: 0.16, lid: GRAVEL },
  ];
  return obj(ring, H + 2, () => {
    let s = '';
    for (const tier of tiers) {
      const z0 = H * tier.t, z1 = z0 + tier.h;
      const r = insetRing(ring, c, tier.inset);
      s += block(r, z0, z1, {
        facade: 'office', wall: ['#f0ece4', '#e4e0d8'], glass: GLASS_COOL,
        frame: '#8a9088', floor: 3.6, bay: 2.5, top: GRAVEL, shop: tier.t === 0 ? 'poi' : 'none'
      }).draw();
      s += closedLid(r, z1, tier.lid);
    }
    s += block(insetRing(ring, c, 0.5), H, H + 3, {
      facade: 'plain', wall: '#5a6068', top: GRAVEL_LT, shop: 'none'
    }).draw();
    return s;
  });
}

/** Shibuya Solasta — white horizontal louvers, green roof pad + fans. */
function solasta() {
  const b = findBuilding('w680254745'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 107;
  const ay = [-ax[1], ax[0]];
  return obj(ring, H + 3, () => {
    let s = block(ring, 0, H * 0.88, {
      facade: 'office', wall: ['#f4f4f2', '#e8e8e4'], glass: ['#3a4a58', '#4a5a68'],
      frame: '#d0d0cc', floor: 3.4, bay: 3.4, mullion: 0.04, spandrel: 0.35,
      top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, H * 0.88, GRAVEL);
    const crown = insetRing(ring, c, 0.08);
    s += block(crown, H * 0.88, H, {
      facade: 'plain', wall: '#e8e8e4', top: GRAVEL, shop: 'none'
    }).draw();
    s += closedLid(crown, H, GRAVEL);
    // green pad toward west end of slab
    const gx = c[0] - ax[0] * (L * 0.28), gy = c[1] - ax[1] * (L * 0.28);
    const green = rect(gx, gy, Math.min(L, 18) * 0.35, Math.min(W, 14) * 0.45);
    if (green.every(p => inside(p, ring))) {
      s += closedLid(green, H + 0.08, '#5aaa4a');
      s += closedLid(polygon(gx, gy, 3.2, 20), H + 0.12, '#6aba5a');
    }
    // round HVAC fan cues
    for (let i = 0; i < 4; i++) {
      const fx = c[0] + ax[0] * (L * (0.1 + i * 0.08)) + ay[0] * (W * 0.15);
      const fy = c[1] + ax[1] * (L * (0.1 + i * 0.08)) + ay[1] * (W * 0.15);
      if (inside([fx, fy], ring)) {
        s += closedLid(polygon(fx, fy, 1.4, 12), H + 0.2, '#8a9098');
        s += closedLid(polygon(fx, fy, 0.9, 12), H + 0.28, '#5a6068');
      }
    }
    s += mechStrip(c, ax, ay, 7, W, H).draw();
    return s;
  });
}

/** Abema Towers — cool blue-grey glass, central void, rim equipment. */
function abemaTowers() {
  const b = findBuilding('w1493582798'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 104;
  const ay = [-ax[1], ax[0]];
  return obj(ring, H + 2, () => {
    let s = block(ring, 0, H, {
      facade: 'glass', wall: '#8a9aaa', glass: ['#6a8aaa', '#7a9aba', '#5a7a9a'],
      frame: '#2a3848', floor: 3.6, bay: 2.2, mullion: 0.05, spandrel: 0.15,
      top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, H, GRAVEL);
    // dark central void / court
    const voidR = insetRing(ring, c, 0.42);
    s += closedLid(voidR, H * 0.15, '#1a2228');
    s += block(insetRing(ring, c, 0.55), H, H + 2.8, {
      facade: 'plain', wall: '#4a5560', top: GRAVEL_LT, shop: 'none'
    }).draw();
    // west-edge steel frame cue
    const wx = c[0] - ax[0] * (L * 0.4), wy = c[1] - ax[1] * (L * 0.4);
    s += edge([wx, wy, H], [wx, wy, H + 6], '#3a4048', .1);
    s += edge([wx - 3, wy, H + 5], [wx + 3, wy, H + 5], '#3a4048', .08);
    s += mechStrip(c, ax, ay, 6, W, H).draw();
    return s;
  });
}

/** sequence MIYASHITA PARK — long strip with green park roof. */
function miyashitaPark() {
  const b = findBuilding('w1243122188'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 75;
  return obj(ring, H + 1.5, () => {
    let s = '';
    const podium = H * 0.35;
    s += block(ring, 0, podium, {
      facade: 'modern', wall: ['#e8e4dc', '#d8d4cc'], glass: GLASS_COOL,
      frame: '#6a7068', floor: 3.5, bay: 3.2, top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, podium, '#d0c8b8');
    const mid = insetRing(ring, c, 0.04);
    s += block(mid, podium, H, {
      facade: 'apartment', wall: ['#f0ece6', '#e4e0da'], glass: GLASS_COOL,
      frame: '#8a8880', floor: 3.2, bay: 2.8, balcony: true, top: GRAVEL, shop: 'none'
    }).draw();
    // green rooftop park with path cue
    s += closedLid(mid, H, '#5a9a4a');
    const path = insetRing(mid, c, 0.35);
    s += closedLid(path, H + 0.06, '#c8bca8');
    const greenInner = insetRing(mid, c, 0.18);
    s += closedLid(greenInner, H + 0.04, '#4a8a3a');
    return s;
  });
}

/** Shibuya Cast — cream bands + roof garden patches. */
function shibuyaCast() {
  const b = findBuilding('w209462774'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 72;
  const ay = [-ax[1], ax[0]];
  return obj(ring, H + 2, () => {
    let s = block(ring, 0, H * 0.75, {
      facade: 'apartment', wall: [CREAM, '#f2eee6'], glass: GLASS_COOL,
      frame: '#b0aaa0', floor: 3.2, bay: 3.0, balcony: true, top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, H * 0.75, GRAVEL);
    const upper = insetRing(ring, c, 0.1);
    s += block(upper, H * 0.75, H, {
      facade: 'apartment', wall: CREAM, glass: GLASS_COOL, floor: 3.2, bay: 3.0,
      top: GRAVEL, shop: 'none'
    }).draw();
    s += closedLid(upper, H, '#5a9a4a');
    const patch = rect(c[0] + ax[0] * 4, c[1] + ax[1] * 4, 8, 5);
    if (patch.every(p => inside(p, ring))) s += closedLid(patch, H + 0.08, '#6aaa5a');
    s += mechStrip(c, ax, ay, 5, W, H * 0.75, 2).draw();
    return s;
  });
}

/** Shibuya Hikarie — wide podium + tower (height missing in OSM → 182.5 m). */
function hikarie() {
  const b = findBuilding('w521569267'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 182.5;
  const ay = [-ax[1], ax[0]];
  const podH = Math.min(48, H * 0.28);
  return obj(ring, H + 2, () => {
    let s = block(ring, 0, podH, {
      facade: 'glass', wall: '#b8c4cc', glass: GLASS_COOL,
      frame: '#3a4550', floor: 3.8, bay: 2.6, top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, podH, GRAVEL);
    // green landscaped strip on podium
    const strip = [
      [c[0] + ax[0] * (L * 0.3) + ay[0] * (W * 0.35), c[1] + ax[1] * (L * 0.3) + ay[1] * (W * 0.35)],
      [c[0] - ax[0] * (L * 0.3) + ay[0] * (W * 0.35), c[1] - ax[1] * (L * 0.3) + ay[1] * (W * 0.35)],
      [c[0] - ax[0] * (L * 0.3) + ay[0] * (W * 0.15), c[1] - ax[1] * (L * 0.3) + ay[1] * (W * 0.15)],
      [c[0] + ax[0] * (L * 0.3) + ay[0] * (W * 0.15), c[1] + ax[1] * (L * 0.3) + ay[1] * (W * 0.15)],
    ];
    if (strip.every(p => inside(p, ring))) s += closedLid(strip, podH + 0.08, '#5a9a4a');
    const tower = insetRing(ring, c, 0.18);
    const tiers = [
      { t: 0.00, h: 0.45, inset: 0.00 },
      { t: 0.45, h: 0.30, inset: 0.06 },
      { t: 0.75, h: 0.25, inset: 0.12 },
    ];
    for (const tier of tiers) {
      const z0 = podH + (H - podH) * tier.t;
      const z1 = z0 + (H - podH) * tier.h;
      const r = insetRing(tower, c, tier.inset);
      s += block(r, z0, z1, {
        facade: 'glass', wall: '#a8b8c2', glass: GLASS_COOL,
        frame: '#2a343e', floor: 3.7, bay: 2.4, top: GRAVEL, shop: 'none'
      }).draw();
      s += closedLid(r, z1, GRAVEL);
    }
    s += mechStrip(c, ax, ay, 8, W * 0.7, H).draw();
    return s;
  });
}

/** Tower Records — narrow grey slab, blue roof, red/orange lattice sign. */
function towerRecords() {
  const b = findBuilding('w136730046'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 39.6;
  const ay = [-ax[1], ax[0]];
  return obj(ring, H + 4, () => {
    let s = block(ring, 0, H, {
      facade: 'modern', wall: ['#9a9890', '#8a8880'], glass: GLASS_COOL,
      frame: '#4a4840', floor: 3.4, bay: 2.8, top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, H, '#3a6aaa'); // blue painted roof
    s += block(insetRing(ring, c, 0.4), H, H + 2.2, {
      facade: 'plain', wall: '#5a6068', top: GRAVEL_LT, shop: 'none'
    }).draw();
    // red/orange lattice sign frame at north end
    const nx = c[0] + ax[0] * (L * 0.42), ny = c[1] + ax[1] * (L * 0.42);
    const col = '#e05030';
    s += edge([nx - 2, ny, H], [nx - 2, ny, H + 8], col, .12);
    s += edge([nx + 2, ny, H], [nx + 2, ny, H + 8], col, .12);
    s += edge([nx - 2, ny, H + 8], [nx + 2, ny, H + 8], col, .12);
    s += edge([nx - 2, ny, H + 2], [nx + 2, ny, H + 6], col, .08);
    s += edge([nx + 2, ny, H + 2], [nx - 2, ny, H + 6], col, .08);
    return s;
  });
}

/** Hotel Indigo — cream vertical bands + teal/orange sport court roof. */
function hotelIndigo() {
  const b = findBuilding('w1246201081'); if (!b) return null;
  const ring = ccw(b.ring), { c, ax, L, W } = b.obb;
  const H = b.h || 119;
  return obj(ring, H + 1.5, () => {
    let s = block(ring, 0, H, {
      facade: 'office', wall: [CREAM, '#f0ebe2'], glass: ['#5a6a78', '#6a7a88'],
      frame: '#c8c0b4', floor: 3.5, bay: 2.4, mullion: 0.08, spandrel: 0.12,
      top: GRAVEL, shop: 'poi'
    }).draw();
    s += closedLid(ring, H, GRAVEL);
    // teal + orange court (Google Maps 3D)
    const court = insetRing(ring, c, 0.28);
    s += closedLid(court, H + 0.06, '#1a9a9a');
    const axu = b.obb.ax;
    s += closedLid(insetRing(ring, [c[0] + axu[0] * 3, c[1] + axu[1] * 3], 0.45), H + 0.1, '#e07030');
    s += block(insetRing(ring, c, 0.6), H, H + 2.5, {
      facade: 'plain', wall: '#5a6068', top: GRAVEL_LT, shop: 'none'
    }).draw();
    return s;
  });
}

function magnet() {
  return {
    name: 'MAGNET',
    ids: ['w116806281'],
    build() {
      const b = findBuilding('w116806281'); if (!b) return null;
      const ring = ccw(b.ring), { c, ax, L, W } = b.obb, H = b.h || 34;
      const ay = [-ax[1], ax[0]];
      return obj(ring, H + 2, () => {
        let s = block(ring, 0, H, {
          facade: 'modern', wall: MAGNET, glass: GLASS_COOL, frame: '#2a3038',
          floor: 3.4, bay: 3.0, top: GRAVEL, shop: 'poi'
        }).draw();
        // Mag's Park terrace
        s += closedLid(ring, H, '#5a5e64');
        const rail = insetRing(ring, c, 0.04);
        for (let i = 0; i < rail.length; i++) {
          const a = rail[i], q = rail[(i + 1) % rail.length];
          s += edge([a[0], a[1], H + 1.1], [q[0], q[1], H + 1.1], '#c8ccd0', .08);
        }
        s += block(insetRing(ring, c, 0.45), H, H + 2.4, {
          facade: 'plain', wall: '#4a3030', top: GRAVEL_LT, shop: 'none'
        }).draw();
        // south steel lattice cue
        const sx = c[0] + ay[0] * (W * 0.4), sy = c[1] + ay[1] * (W * 0.4);
        s += edge([sx, sy, H], [sx, sy, H + 5], '#3a4048', .1);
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

function retailStep(id, name, wall, insetStep) {
  return {
    name,
    ids: [id],
    build() {
      const b = findBuilding(id); if (!b) return null;
      const ring = ccw(b.ring), { c } = b.obb, H = b.h || 40;
      return obj(ring, H + 1.5, () => {
        let s = '', top = ring;
        for (let i = 0; i < 3; i++) {
          const t = i / 3, z0 = H * t, z1 = H * ((i + 1) / 3);
          const r = insetRing(ring, c, insetStep * i);
          top = r;
          s += block(r, z0, z1, {
            facade: 'office', wall, glass: GLASS_COOL, frame: '#3a4550',
            floor: 3.5, bay: 2.8, top: GRAVEL, shop: i ? 'none' : 'poi'
          }).draw();
          s += closedLid(r, z1, GRAVEL);
        }
        s += block(insetRing(top, c, 0.45), H, H + 3.0, {
          facade: 'plain', wall: '#5a6068', top: GRAVEL_LT, shop: 'none'
        }).draw();
        return s;
      });
    }
  };
}

const LANDMARKS = [
  { name: 'Shibuya 109', ids: [ONE09], build: shibuya109 },
  { name: 'Q-FRONT', ids: [QFRONT], build: qFront },
  { name: 'Shibuya Scramble Square', ids: ['w617560918'], build: scrambleSquare },
  { name: 'Cerulean Tower', ids: ['w55441040'], build: ceruleanTower },
  { name: 'Shibuya Stream', ids: ['w521438304'], build: shibuyaStream },
  { name: 'Sakura Stage', ids: ['w1200029947'], build: sakuraStage },
  { name: 'Shibuya Solasta', ids: ['w680254745'], build: solasta },
  { name: 'Abema Towers', ids: ['w1493582798'], build: abemaTowers },
  { name: 'sequence MIYASHITA PARK', ids: ['w1243122188'], build: miyashitaPark },
  { name: 'Shibuya Cast', ids: ['w209462774'], build: shibuyaCast },
  { name: 'Shibuya Hikarie', ids: ['w521569267'], build: hikarie },
  { name: 'Tower Records', ids: ['w136730046'], build: towerRecords },
  { name: 'Hotel Indigo', ids: ['w1246201081'], build: hotelIndigo },
  { name: 'THE PRIME', ids: ['w116710255'], build: thePrime },
  { name: 'Shibuto Cinema Tower', ids: ['w136587834'], build: shibutoCinema },
  { name: 'Seibu Loft', ids: ['w136692138'], build: seibuLoft },
  retailStep('w451564412', 'Shibuya Parco', PARCO, 0.2),
  retailStep('w55588118', 'Shibuya Fukuras', FUKURAS, 0.18),
  magnet(),
  retailStep('w120105804', 'Shibuya Toei Plaza', '#d6cfc2', 0.25),
  retailStep('w136608990', 'Meikyoku Kissa Lion', '#e8d8c4', 0.35),
];
