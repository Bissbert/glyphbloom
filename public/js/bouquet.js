// Bouquet scene: lays out flowers from a config and renders a frame at time t.
import { tiltOf } from "./style.js";
import { splat, rng, smooth, clamp01, lerp, hash3, CHARSETS } from "./engine.js";
import { wrap } from "./config.js";
import { frame, worldLine, leaf, bezier } from "./flowers.js";
import { HEADS } from "./heads.js";
import { C } from "./palettes.js";
import { KINDS, KIND_NAMES } from "./kinds.js";

const PI = Math.PI;
const TIE = [0, -0.55, 0];
const WRAP = { y0: -0.78, y1: 0.08, r0: 0.07, r1: 0.6 };
const SIZE = Object.fromEntries(KIND_NAMES.map((k) => [k, KINDS[k].size]));
const ofPlace = (cfg, place) => KIND_NAMES.filter((k) => KINDS[k].place === place && cfg[k] > 0);
// Dome radius grows with the number of heads so a few flowers sit close together.
const DOME = (n) => 0.5 + Math.min(0.28, n * 0.025);
// Lean the dome toward the viewer, like a one-sided florist's bouquet.
const LEAN = 0.22, CL = Math.cos(LEAN), SL = Math.sin(LEAN);
const tilt = ([x, y, z]) => [x, y * CL - z * SL, y * SL + z * CL];

export function buildBouquet(cfg) {
  const r = rng(cfg.seed * 2654435761);
  const kinds = [];
  // the first three keep their old order, so old links draw the same bouquet
  const heads = ["lily", "tulip", "daisy", ...ofPlace(cfg, "head").filter((k) => !["lily", "tulip", "daisy"].includes(k))];
  for (const k of heads) for (let i = 0; i < (cfg[k] || 0); i++) kinds.push(k);
  // shuffle so kinds mix through the dome
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const N = kinds.length;
  const golden = PI * (3 - Math.sqrt(5));
  const az0 = r() * 2 * PI;
  const spread = N <= 1 ? 0 : Math.min(1.0, 0.45 + N * 0.06);
  const flowers = [];
  kinds.forEach((kind, i) => {
    const th = N === 1 ? 0 : spread * Math.sqrt(i / (N - 1)) + (i ? (r() - 0.5) * 0.12 : 0);
    const az = az0 + i * golden + (r() - 0.5) * 0.3;
    const dir = tilt([Math.sin(th) * Math.cos(az), Math.cos(th), Math.sin(th) * Math.sin(az)]);
    const R = DOME(N) + (r() - 0.5) * 0.1 + (kind === "lily" ? 0.04 : -0.03);
    const head = [dir[0] * R, -0.22 + dir[1] * R, dir[2] * R];
    flowers.push({
      id: i + 1, kind, head,
      axis: [dir[0] * 0.85, dir[1] * 0.85 + 0.15, dir[2] * 0.85 + 0.5],
      roll: r() * 2 * PI,
      size: SIZE[kind] * (0.88 + r() * 0.24),
      spots: cfg.palette !== "snow" && r() < 0.8,
      order: i, leafSide: r() * 2 * PI, hasLeaf: kind !== "daisy" && r() < 0.7,
    });
  });
  // baby's breath and blossom sprigs fill gaps around the rim, mixed evenly
  const rim = [];
  for (const k of ofPlace(cfg, "rim")) for (let i = 0; i < cfg[k]; i++) rim.push({ k, at: (i + 0.5) / cfg[k] });
  rim.sort((a, b) => a.at - b.at || (a.k < b.k ? -1 : 1));
  for (let i = 0; i < rim.length; i++) {
    const kind = rim[i].k;
    const az = az0 + (i + 0.5) * ((2 * PI) / Math.max(1, rim.length)) + (r() - 0.5) * 0.5;
    const th = (N <= 1 ? 0.6 : spread * 0.95) + (r() - 0.5) * 0.25;
    const dir = tilt([Math.sin(th) * Math.cos(az), Math.cos(th), Math.sin(th) * Math.sin(az)]);
    const R = DOME(N) - 0.06 + r() * 0.1;
    flowers.push({
      id: 100 + i, kind, head: [dir[0] * R, -0.22 + dir[1] * R, dir[2] * R],
      axis: [dir[0], dir[1] + 0.6, dir[2] + 0.4], roll: r() * 2 * PI, size: SIZE[kind],
      order: N * 0.5 + i * 0.3, hasLeaf: false,
    });
  }
  // greenery around the top of the wrap
  const leaves = [];
  const nl = 7;
  for (let i = 0; i < nl; i++) {
    const a = az0 + (i / nl) * 2 * PI + (r() - 0.5) * 0.4;
    leaves.push({ a, len: 0.34 + r() * 0.14, up: 0.9 + r() * 0.5, y: 0.02 + r() * 0.08 });
  }
  const petals = [];
  for (let i = 0; i < 6; i++) petals.push({ f: (r() * N) | 0, seed: r(), period: 5 + r() * 4, delay: r() * 5 });
  // spikes rise from inside the dome and stand above the heads
  const spikes = [];
  for (const k of ofPlace(cfg, "spike")) for (let i = 0; i < cfg[k]; i++) spikes.push(k);
  for (let i = spikes.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [spikes[i], spikes[j]] = [spikes[j], spikes[i]];
  }
  const NS = spikes.length;
  spikes.forEach((kind, i) => {
    const th = (NS === 1 ? 0.25 : 0.12 + (Math.max(0.35, spread) * 0.85) * Math.sqrt((i + 0.5) / NS)) + (r() - 0.5) * 0.1;
    const az = az0 + 0.9 + i * golden * 1.7 + (r() - 0.5) * 0.4;
    const dir = tilt([Math.sin(th) * Math.cos(az), Math.cos(th), Math.sin(th) * Math.sin(az)]);
    const R = DOME(N) * 0.72;
    flowers.push({
      id: 200 + i, kind, head: [dir[0] * R, -0.22 + dir[1] * R, dir[2] * R],
      axis: [dir[0] * 0.55, 1, dir[2] * 0.55 + 0.12], roll: r() * 2 * PI,
      size: SIZE[kind] * (0.9 + r() * 0.2) * (1 + Math.min(0.3, N * 0.02)),
      order: 1 + i * 0.6, leafSide: r() * 2 * PI, hasLeaf: r() < 0.5,
    });
  });
  // foliage sprigs reach out over the paper's edge at the sides and back,
  // where they frame the heads instead of covering them
  const greens = [];
  for (const k of ofPlace(cfg, "green")) for (let i = 0; i < cfg[k]; i++) greens.push({ k, at: (i + 0.5) / cfg[k] });
  greens.sort((a, b) => a.at - b.at || (a.k < b.k ? -1 : 1));
  greens.forEach(({ k: kind }, i) => {
    const az = PI / 2 + 1.1 + (2 * PI - 2.2) * ((i + 0.5) / greens.length) + (r() - 0.5) * 0.3;
    const dx = Math.cos(az), dz = Math.sin(az);
    const rad = 0.32 + r() * 0.1;
    flowers.push({
      id: 300 + i, kind, head: [dx * rad, -0.02 + r() * 0.1, dz * rad],
      axis: [dx, 0.35 + r() * 0.45, dz], roll: r() * 2 * PI,
      size: SIZE[kind] * (0.85 + r() * 0.25), order: 0.4 + i * 0.25, hasLeaf: false,
    });
  });
  return { cfg, flowers, leaves, petals, N, spread };
}

// Timeline (seconds).
export const T_FULL = 6.5;
const grow = (f, t) => clamp01((t - 0.25 - f.order * 0.06) / 1.5);
const bloomAt = (f, t) => clamp01((t - 1.3 - f.order * 0.22) / 2.2);


// Domed bed of foliage under the heads, so the inside of the bouquet reads full.
function drawBed(g, v, sc, k) {
  if (k <= 0) return;
  const R = 0.7 * (0.5 + 0.5 * k), cy = -0.22;
  const maxTh = Math.min(1.25, sc.spread + 0.3);
  const nt = Math.ceil(maxTh * R * v.res * 1.4);
  for (let i = 0; i <= nt; i++) {
    const th = (i / nt) * maxTh;
    const st = Math.sin(th), ct = Math.cos(th);
    const na = Math.max(1, Math.ceil(2 * PI * st * R * v.res * 1.4));
    for (let j = 0; j < na; j++) {
      const a = (j / na) * 2 * PI;
      const n1 = hash3(i, j, 5) - 0.5, n2 = hash3(i, j, 6) - 0.5;
      const rr = R * (1 + n1 * 0.12);
      const x = st * Math.cos(a) * rr, y = cy + ct * rr, z = st * Math.sin(a) * rr;
      splat(g, v, x, y, z, st * Math.cos(a) + n1 * 1.4, ct + n2, st * Math.sin(a) + n2 * 1.4,
        hash3(i, j, 7) < 0.7 ? C.leafDark : C.leaf, C.leafDark, 0, 0.45 + 0.2 * hash3(i, j, 8));
    }
  }
}

function drawWrap(g, v, t, paper) {
  if (!paper) return;
  const open = smooth(t / 1.2);
  const y0 = WRAP.y0, y1 = WRAP.y1;
  const r0 = WRAP.r0, r1 = WRAP.r1;
  const span = lerp(0.6, 1.72, open) * PI; // angular coverage, centred on front (+z)
  const h = y1 - y0;
  const ny = Math.max(10, Math.ceil(h * v.res * 1.5));
  const na = Math.max(24, Math.ceil(span * r1 * v.res * 1.5));
  for (let j = 0; j <= na; j++) {
    const a = PI / 2 - span / 2 + (j / na) * span;
    const pleat = 1 + 0.07 * Math.sin(a * 9);
    const top = y1 + 0.07 * Math.sin(a * 5 + 1) * open;
    const ca = Math.cos(a), sa = Math.sin(a);
    // normal of a cone with pleats: radial, tilted down by the cone slope
    const slope = (r1 - r0) / h;
    const dp = 0.63 * Math.cos(a * 9);
    const nx = ca * pleat - sa * dp, nz = sa * pleat + ca * dp;
    for (let i = 0; i <= ny; i++) {
      const y = y0 + (i / ny) * (top - y0);
      const rad = (r0 + (r1 - r0) * ((y - y0) / h)) * pleat;
      splat(g, v, ca * rad, y, sa * rad, nx, -slope, nz, C.wrap, C.wrapInner, 0);
    }
  }
}

function drawRibbon(g, v, t) {
  const k = smooth((t - 0.6) / 0.8);
  if (k <= 0) return;
  const y = TIE[1], rad = WRAP.r0 + (WRAP.r1 - WRAP.r0) * ((y - WRAP.y0) / (WRAP.y1 - WRAP.y0)) + 0.012;
  const na = Math.ceil(2 * PI * rad * v.res * 1.6);
  for (let j = 0; j < na; j++) {
    const a = (j / na) * 2 * PI;
    for (let i = -1; i <= 1; i++) {
      splat(g, v, Math.cos(a) * rad, y + i * 0.018, Math.sin(a) * rad, Math.cos(a), 0, Math.sin(a), C.ribbon, C.ribbon, 0);
    }
  }
  // bow at the front
  const fz = rad + 0.02;
  const nb = Math.ceil(0.7 * v.res * 1.6 * k);
  for (const side of [-1, 1]) {
    for (let j = 0; j <= nb; j++) {
      const s = (j / nb) * 2 * PI;
      const lx = side * (0.1 * k) * (1 - Math.cos(s)) * 0.5 * 1.8;
      const ly = 0.055 * k * Math.sin(s);
      splat(g, v, lx, y + ly, fz + 0.02 * Math.cos(s), side * 0.3, Math.sin(s), 1, C.ribbon, C.ribbon, 0);
    }
    const tail = bezier([0, y, fz], [side * 0.06, y - 0.1, fz + 0.04], [side * 0.1, y - 0.22 * k, fz + 0.02], 1, 6);
    worldLine(g, v, tail, C.ribbon);
  }
  splat(g, v, 0, y, fz + 0.03, 0, 0, 1, C.ribbon, C.ribbon, 0);
}

function drawFallingPetals(g, v, sc, t) {
  if (t < T_FULL) return;
  for (const p of sc.petals) {
    const f = sc.flowers[p.f];
    if (!f || KINDS[f.kind].place !== "head") continue;
    const ph = (t - T_FULL - p.delay) / p.period;
    if (ph < 0) continue;
    const u = ph - Math.floor(ph);
    const cyc = Math.floor(ph);
    const sx = f.head[0] + (hash3(cyc, p.f, 1) - 0.5) * 0.3, sz = f.head[2] + (hash3(cyc, p.f, 2) - 0.5) * 0.3;
    const y = f.head[1] - u * 2.4;
    if (y < -1.3) continue;
    const x = sx + Math.sin(u * 7 + p.seed * 6) * 0.15 + u * 0.3;
    const z = sz + Math.cos(u * 5 + p.seed * 6) * 0.1;
    const col = f.kind === "lily" ? C.petal : C[f.kind];
    const tilt = Math.sin(u * 11 + p.seed * 9);
    for (let i = -1; i <= 1; i++) splat(g, v, x + i * 0.025, y + i * 0.01 * tilt, z, tilt, 1, 0.5, col, col, 0);
  }
}

// Renders the bouquet into the grid at time t (seconds).
export function renderBouquet(g, v, sc, t, opts = {}) {
  const paper = sc.cfg.paper !== "none";
  drawWrap(g, v, t, paper);
  if (paper) drawRibbon(g, v, t);
  // leaves around the top of the wrap
  const lk = smooth((t - 0.4) / 1.4);
  if (lk > 0) {
    for (const l of sc.leaves) {
      const dx = Math.cos(l.a), dz = Math.sin(l.a);
      leaf(g, v, dx * 0.4, l.y, dz * 0.4, dx, dz, l.up, l.len * lk, 0.065 * lk, 0.9);
    }
  }
  drawBed(g, v, sc, lk);
  for (const f of sc.flowers) {
    const gr = grow(f, t);
    if (gr <= 0) continue;
    const ctrl = [f.head[0] * 0.25, (TIE[1] + f.head[1]) * 0.5, f.head[2] * 0.25];
    const pts = bezier(TIE, ctrl, f.head, gr, 10);
    worldLine(g, v, pts, C.stem);
    // stems continue under the tie to cut ends
    worldLine(g, v, [TIE, [f.head[0] * 0.1, -1.08, f.head[2] * 0.1]], C.stem);
    const tip = pts[pts.length - 1];
    if (f.hasLeaf && gr > 0.6) {
      const p = pts[6];
      leaf(g, v, p[0], p[1], p[2], Math.cos(f.leafSide), Math.sin(f.leafSide), 0.8, 0.3 * smooth((gr - 0.6) / 0.4), 0.05, 0.9);
    }
    const s = f.size * (0.35 + 0.65 * gr);
    frame(tip[0], tip[1], tip[2], f.axis[0], f.axis[1], f.axis[2], f.roll, s);
    HEADS[f.kind](g, v, f, bloomAt(f, t), 0, opts.glyphFor ? opts.glyphFor(f) : 0);
  }
  if (!opts.still) drawFallingPetals(g, v, sc, t);
}

// Ramp of glyphs for a config.
export function rampFor(cfg) {
  if (cfg.glyphs === "name") {
    const letters = Array.from((cfg.to || cfg.from || "").replace(/\s+/g, "")).filter((c) => c.codePointAt(0) <= 0xffff);
    if (letters.length) return letters;
    return Array.from(CHARSETS.classic);
  }
  return Array.from(CHARSETS[cfg.glyphs] || CHARSETS.classic);
}

// Lays out text and the bouquet, and draws one frame on a stage.
export function paintBouquet(stage, sc, t, still = false) {
  const cfg = sc.cfg;
  stage.setTilt(tiltOf(cfg.style));
  const g = stage.grid, v = stage.view;
  g.clear();
  // The note is set in its own readable size, apart from the letter grid, so
  // the bouquet keeps the same letters on every screen.
  const tc = stage.textCell, W = stage.canvas.width, L = stage.layout;
  const lh = tc.cellH * 1.25;
  const width = Math.max(12, Math.min(Math.floor(W / tc.cellW) - 4, 52));
  const lines = cfg.msg ? wrap(cfg.msg, width) : [];
  const sign = cfg.from ? `— ${cfg.from}` : "";
  const nh = stage.nameCell.cellH * 1.25; // a name line
  const gap = stage.textTop * stage.canvas.height;
  const topPx = gap + (cfg.to ? 1.6 * lh + nh : 0.8 * lh);
  const textPx = ((lines.length ? lines.length + 1.2 : 0) + 0.8) * lh + (sign ? 0.6 * lh + nh : 0);
  const top = Math.ceil((topPx - L.offY) / L.cellH);
  const bottom = g.rows - Math.ceil((textPx - L.offY) / L.cellH);
  stage.fit(-1.25, 1.25, -1.12, 1.3, top, Math.max(top + 8, bottom));
  const yaw = cfg.spin && !still ? t * 0.32 : Math.sin(t * 0.35) * 0.22;
  v.setAngles(yaw, 0.3);
  renderBouquet(g, v, sc, t, { still });
  // text, typed out over time
  const tt = still ? 1e9 : t;
  const texts = (stage.texts = []);
  // typed text is padded to its full length so it stays put while it grows
  const typed = (cps, n) => cps.slice(0, n).join("") + " ".repeat(Math.max(0, cps.length - n));
  if (cfg.to) {
    const cps = Array.from(`for ${cfg.to}`);
    const n = Math.max(0, Math.floor((tt - 0.4) * 18));
    texts.push({ str: typed(cps, n), x: W / 2, y: gap + 0.8 * lh, colour: C.text, big: true });
  }
  let budget = Math.max(0, Math.floor((tt - 3) * 24));
  let y = L.offY + bottom * L.cellH + 0.4 * lh;
  for (const line of lines) {
    const cps = Array.from(line);
    texts.push({ str: typed(cps, Math.max(0, budget)), x: W / 2, y, colour: C.text });
    budget -= cps.length;
    y += lh;
  }
  if (sign && budget > 0) {
    const cps = Array.from(sign);
    texts.push({ str: typed(cps, budget), x: W / 2, y: y + 0.6 * lh, colour: C.textDim, big: true });
  }
  stage.draw(rampFor(cfg));
}
