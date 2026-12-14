// Character-grid rasteriser: 3D points are projected into a grid of
// monospace cells with a depth buffer, then drawn to a 2D canvas.

export const LEVELS = 10; // brightness steps per colour

export const CHARSETS = {
  classic: ".:-=+*#%@",
  fine: ".,:;i1tfLCG08@",
  blocks: "░▒▓█",
  dots: ".·:*oO0@",
};

export class Grid {
  constructor(cols = 1, rows = 1) {
    this.resize(cols, rows);
  }
  resize(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    const n = cols * rows;
    this.glyph = new Uint16Array(n); // 0 = use brightness ramp
    this.colour = new Uint16Array(n); // 0 = empty
    this.lum = new Float32Array(n);
    this.depth = new Float32Array(n);
    this.order = new Uint32Array(n);
    // tilt mode: per-cell letter axes in cell units (x axis a,b; y axis c,d)
    this.ta = new Float32Array(n); this.tb = new Float32Array(n);
    this.tc = new Float32Array(n); this.td = new Float32Array(n);
    this.tilted = new Uint8Array(n);
    this.tox = new Float32Array(n); this.toy = new Float32Array(n); // offset from cell centre
    if (!this.pcap) this.grow(4096);
  }
  // Free-glyph buffers: one entry per letter card.
  grow(cap) {
    const mk = { px: Float32Array, py: Float32Array, pz: Float32Array, pa: Float32Array, pb: Float32Array,
      pc: Float32Array, pd: Float32Array, plum: Float32Array, pseq: Uint16Array, pcol: Uint16Array, pgl: Uint16Array, pord: Uint32Array };
    for (const k in mk) {
      const n = new mk[k](cap);
      if (this[k]) n.set(this[k]);
      this[k] = n;
    }
    this.pcap = cap;
  }
  clear() {
    this.np = 0;
    this.tag = 0; // sequence number for the next cards (letters spelled along a curve)
    this.colour.fill(0);
    this.glyph.fill(0);
    this.tilted.fill(0);
    this.depth.fill(-1e9);
  }
  // Text always lands on top of the scene.
  text(col, row, str, colour, lum = 1) {
    if (row < 0 || row >= this.rows) return;
    const cps = Array.from(str);
    for (let i = 0; i < cps.length; i++) {
      const c = col + i;
      if (c < 0 || c >= this.cols) continue;
      const k = row * this.cols + c;
      let code = cps[i].codePointAt(0);
      if (code > 0xffff) code = 42; // astral symbols (emoji) do not fit a cell
      if (code === 32) {
        this.colour[k] = 0;
        continue;
      }
      this.glyph[k] = code;
      this.colour[k] = colour;
      this.lum[k] = lum;
      this.depth[k] = 1e9;
      this.tilted[k] = 0;
    }
  }
}

// Light from the upper left, slightly in front.
const LX = -0.45, LY = 0.62, LZ = 0.64;

export class View {
  constructor() {
    this.cx = 0; this.cy = 0; this.scale = 10; this.aspect = 2;
    this.persp = 6;
    this.resK = 1; // < 1 samples more coarsely (free-glyph mode)
    this.card = 1.3; // letter card height, in sample spacings
    this.setAngles(0, 0.18);
  }
  setAngles(yaw, pitch) {
    this.yaw = yaw; this.pitch = pitch;
    this.cyw = Math.cos(yaw); this.syw = Math.sin(yaw);
    this.cpt = Math.cos(pitch); this.spt = Math.sin(pitch);
  }
  // Cells per world unit along x, used to choose sample density.
  get res() {
    return this.scale * this.aspect * 1.35 * this.resK;
  }
}

// Writes one surface sample. n = world normal (any length; 0 for flat).
// Returns nothing; all state goes into the grid.
// t = optional world tangent: in free-glyph mode the letter's up axis follows it.
export function splat(grid, v, x, y, z, nx, ny, nz, colour, back, glyph, dim = 1, tx = 0, ty = 0, tz = 0) {
  const x1 = x * v.cyw + z * v.syw;
  const z1 = -x * v.syw + z * v.cyw;
  const y2 = y * v.cpt - z1 * v.spt;
  const z2 = y * v.spt + z1 * v.cpt;
  const k = v.persp / (v.persp - z2);
  const fc = v.cx + x1 * k * v.scale * v.aspect;
  const fr = v.cy - y2 * k * v.scale;
  let i = 0;
  if (grid.free) {
    if (fc < -6 || fr < -6 || fc > grid.cols + 6 || fr > grid.rows + 6) return;
  } else {
    const col = (fc + 0.5) | 0, row = (fr + 0.5) | 0;
    if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return;
    i = row * grid.cols + col;
    if (z2 <= grid.depth[i]) return;
  }
  let lum;
  let c = colour;
  // view-space normal (towards the camera), 0 when the sample has none
  let nx2 = 0, ny2 = 0, nz2 = 0;
  if (nx === 0 && ny === 0 && nz === 0) {
    lum = 0.78;
  } else {
    const n1x = nx * v.cyw + nz * v.syw;
    const n1z = -nx * v.syw + nz * v.cyw;
    ny2 = ny * v.cpt - n1z * v.spt;
    nz2 = ny * v.spt + n1z * v.cpt;
    nx2 = n1x;
    const len = Math.hypot(nx2, ny2, nz2) || 1;
    nx2 /= len; ny2 /= len; nz2 /= len;
    if (nz2 < 0) {
      nx2 = -nx2; ny2 = -ny2; nz2 = -nz2;
      if (back) c = back;
    }
    const d = nx2 * LX + ny2 * LY + nz2 * LZ;
    lum = 0.34 + 0.5 * (d > 0 ? d : 0) + 0.24 * nz2;
    if (lum > 1) lum = 1;
  }
  lum *= dim;
  if (grid.free) {
    card(grid, v, fc, fr, z2, k, nx2, ny2, nz2, tx, ty, tz, c, lum, glyph || 0);
    return;
  }
  grid.depth[i] = z2;
  grid.colour[i] = c;
  grid.lum[i] = lum;
  grid.glyph[i] = glyph || 0;
  grid.tilted[i] = 0;
  if (grid.tilt) tiltCell(grid, v, i, nx2, ny2, nz2, tx, ty, tz, glyph, fc, fr, k);
}

// Surface axes for a letter in view space: up follows the tangent (or world
// up), right = up x normal. Leaves them in AX.
const AX = { ux: 0, uy: 0, wx: 0, wy: 0 };
function axes(v, nx, ny, nz, tx, ty, tz) {
  let ux = tx * v.cyw + tz * v.syw;
  const u1z = -tx * v.syw + tz * v.cyw;
  let uy = ty * v.cpt - u1z * v.spt;
  let uz = ty * v.spt + u1z * v.cpt;
  if (nx === 0 && ny === 0 && nz === 0) nz = 1; // no normal: face the camera
  let dt = ux * nx + uy * ny + uz * nz;
  ux -= nx * dt; uy -= ny * dt; uz -= nz * dt;
  let ul = Math.hypot(ux, uy, uz);
  if (ul < 1e-4) {
    ux = 0; uy = 1; uz = 0;
    dt = ny;
    ux -= nx * dt; uy -= ny * dt; uz -= nz * dt;
    ul = Math.hypot(ux, uy, uz) || 1;
  }
  ux /= ul; uy /= ul; uz /= ul;
  AX.ux = ux; AX.uy = uy;
  AX.wx = uy * nz - uz * ny; AX.wy = uz * nx - ux * nz;
}

// Tilt mode: the cell keeps one upright-sized letter, turned to follow the
// surface and squashed where the surface turns away (never below 35%).
function tiltCell(grid, v, i, nx, ny, nz, tx, ty, tz, glyph, fc, fr, k) {
  // no tangent and no normal (text, dots): stays upright
  if (tx === 0 && ty === 0 && tz === 0 && nx === 0 && ny === 0 && nz === 0) return;
  if (glyph === 45 || glyph === 47 || glyph === 92 || glyph === 124 || glyph === 95) return;
  axes(v, nx, ny, nz, tx, ty, tz);
  if (grid.tilt === "turn") {
    // the letter lies in the surface: full turn and foreshortening
    // turn the letter to the surface's direction on screen and squash it by
    // how much each axis is foreshortened, but never shear it (shear smears)
    // letters run along the surface direction, like writing along a petal
    const lw = Math.hypot(AX.wx, AX.wy), lu = Math.hypot(AX.ux, AX.uy);
    if (lu < 1e-4) return;
    let rx = AX.ux / lu, ry = -AX.uy / lu; // on screen, y down
    if (rx < 0) { rx = -rx; ry = -ry; } // reading left to right
    // a little over one cell so neighbours touch, and only mild squashing,
    // so the surface stays as dense as the upright grid
    const sr = 1.12 * Math.max(0.85, Math.min(1, lu)), sd = 1.12 * Math.max(0.85, Math.min(1, lw));
    // sprite x -> along (rx, ry); sprite y (down) -> (-ry, rx)
    grid.ta[i] = rx * sr; grid.tb[i] = ry * sr;
    grid.tc[i] = -ry * sd; grid.td[i] = rx * sd;
    // letters stay pinned to their cell, so they do not drift while turning
    grid.tox[i] = 0; grid.toy[i] = 0;
    grid.tilted[i] = 1;
    return;
  }
  grid.tox[i] = 0; grid.toy[i] = 0;
  const { ux, uy } = AX;
  if (Math.hypot(ux, uy) < 1e-4) return;
  // screen angle of the surface direction, folded to the nearest axis so a
  // letter never lies on its side; then softened so it only leans
  let th = Math.atan2(ux, uy); // 0 = straight up
  const q = Math.PI / 2;
  th -= Math.round(th / q) * q; // -45..45 degrees
  th *= v.lean ?? 1;
  // narrower where the surface turns away from us
  const sx = 1 - (1 - Math.max(0, Math.min(1, Math.abs(nz) || 1))) * 0.45;
  const c = Math.cos(th), sn = Math.sin(th);
  grid.ta[i] = c * sx; grid.tb[i] = sn * sx;
  grid.tc[i] = -sn; grid.td[i] = c;
  grid.tilted[i] = 1;
}

// Adds one letter card. The card lies in the surface: its up axis is the
// tangent, its right axis is tangent x normal, both projected to the screen.
function card(grid, v, fc, fr, z2, k, nx, ny, nz, tx, ty, tz, colour, lum, glyph) {
  if (grid.np >= grid.pcap) grid.grow(grid.pcap * 2);
  // tangent into view space
  let ux = tx * v.cyw + tz * v.syw;
  const u1z = -tx * v.syw + tz * v.cyw;
  let uy = ty * v.cpt - u1z * v.spt;
  let uz = ty * v.spt + u1z * v.cpt;
  if (nx === 0 && ny === 0 && nz === 0) { nz = 1; } // no normal: face the camera
  // make the tangent lie in the surface; fall back to "up"
  let dt = ux * nx + uy * ny + uz * nz;
  ux -= nx * dt; uy -= ny * dt; uz -= nz * dt;
  let ul = Math.hypot(ux, uy, uz);
  if (ul < 1e-4) {
    ux = 0; uy = 1; uz = 0;
    dt = ny;
    ux -= nx * dt; uy -= ny * dt; uz -= nz * dt;
    ul = Math.hypot(ux, uy, uz) || 1;
  }
  ux /= ul; uy /= ul; uz /= ul;
  // right = up x normal
  let wx = uy * nz - uz * ny, wy = uz * nx - ux * nz;
  if (v.flow) {
    // text flows along the tangent: turn the card a quarter
    const t0 = ux, t1 = uy;
    ux = -wx; uy = -wy;
    wx = t0; wy = t1;
  }
  const s = (v.card * 0.59 / v.res) * k * v.scale; // card height in rows
  // direction glyphs are drawn upright and turned by the card instead
  if (glyph === 45 || glyph === 47 || glyph === 92) glyph = 124;
  const j = grid.np++;
  grid.px[j] = fc; grid.py[j] = fr; grid.pz[j] = z2;
  // sprite x -> right, sprite y (down) -> -up; screen y grows downwards
  grid.pa[j] = wx * s; grid.pb[j] = -wy * s;
  grid.pc[j] = -ux * s; grid.pd[j] = uy * s;
  grid.pcol[j] = colour; grid.plum[j] = lum; grid.pgl[j] = glyph; grid.pseq[j] = grid.tag;
}

// Glyph for a line given its world tangent, as seen by the camera.
export function lineGlyph(v, tx, ty, tz) {
  const sx = tx * v.cyw + tz * v.syw;
  const z1 = -tx * v.syw + tz * v.cyw;
  const sy = ty * v.cpt - z1 * v.spt;
  let a = Math.atan2(sy, sx);
  if (a < 0) a += Math.PI;
  const e = Math.PI / 8;
  if (a < e || a >= 7 * e) return 45; // -
  if (a < 3 * e) return 47; // /
  if (a < 5 * e) return 124; // |
  return 92; // \
}

// Converts "#rrggbb" to [r, g, b].
export function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Builds LEVELS shades per base colour, from near the background up to the
// full colour, as css strings and rgb triples.
export function buildShades(baseColours, bg) {
  const b = hex(bg);
  const css = [null];
  const rgb = [null];
  for (let i = 1; i < baseColours.length; i++) {
    const c = hex(baseColours[i]);
    const cs = [], rs = [];
    for (let l = 0; l < LEVELS; l++) {
      const t = 0.28 + 0.72 * (l / (LEVELS - 1));
      const r = Math.round(b[0] + (c[0] - b[0]) * t);
      const g = Math.round(b[1] + (c[1] - b[1]) * t);
      const bl = Math.round(b[2] + (c[2] - b[2]) * t);
      cs.push(`rgb(${r},${g},${bl})`);
      rs.push([r, g, bl]);
    }
    css.push(cs);
    rgb.push(rs);
  }
  return { css, rgb };
}

// Glyph sprites, rasterised once per (character, colour, shade) and then
// copied with drawImage, which is much cheaper than fillText per cell.
const ATLAS_COLS = 64, ATLAS_ROWS = 64;
function atlasFor(layout, shades, font = layout.font, key = "atlas", cw = layout.cellW, chh = layout.cellH) {
  let a = layout[key];
  if (a && a.font === font && a.shades === shades) return a;
  const sw = Math.ceil(cw) + 2, sh = Math.ceil(chh) + 2;
  const canvas = a?.canvas || document.createElement("canvas");
  canvas.width = sw * ATLAS_COLS;
  canvas.height = sh * ATLAS_ROWS;
  const ctx = canvas.getContext("2d");
  ctx.font = font;
  ctx.textBaseline = "top";
  a = layout[key] = { canvas, ctx, font, shades, sw, sh, map: new Map(), next: 0 };
  return a;
}
function sprite(a, code, colour, level, css) {
  const key = code * 4096 + colour * LEVELS + level;
  let slot = a.map.get(key);
  if (slot !== undefined) return slot;
  if (a.next >= ATLAS_COLS * ATLAS_ROWS) {
    a.ctx.clearRect(0, 0, a.canvas.width, a.canvas.height);
    a.map.clear();
    a.next = 0;
  }
  slot = a.next++;
  const x = (slot % ATLAS_COLS) * a.sw, y = ((slot / ATLAS_COLS) | 0) * a.sh;
  const c = a.ctx;
  c.save();
  c.beginPath();
  c.rect(x, y, a.sw, a.sh);
  c.clip();
  c.clearRect(x, y, a.sw, a.sh);
  c.fillStyle = css;
  const ch = String.fromCharCode(code);
  const w = c.measureText(ch).width, room = a.sw - 2;
  if (w > room + 0.5) {
    // wide glyphs (CJK, fullwidth) are squeezed into one cell
    c.translate(x + 1, y + 1);
    c.scale(room / w, 1);
    c.fillText(ch, 0, 0);
  } else {
    c.fillText(ch, x + 1, y + 1);
  }
  c.restore();
  a.map.set(key, slot);
  return slot;
}

// Draws the letter cards back to front, each with its own 2D transform.
function drawCards(ctx, grid, layout, shades, codes, spell) {
  const { cellW, cellH, offX, offY } = layout;
  const big = cellH * 2; // sprites rasterised large so scaled-up cards stay sharp
  const fpx = Math.round(big / 1.2);
  const a = atlasFor(layout, shades, `${layout.weight || ""} ${fpx}px ${MONO}`.trim(), "atlasBig", fpx * 0.62, big);
  const { sw, sh, canvas } = a;
  const n = grid.np, ord = grid.pord, pz = grid.pz;
  for (let i = 0; i < n; i++) ord[i] = i;
  const sub = ord.subarray(0, n);
  sub.sort((p, q) => pz[p] - pz[q]);
  const rl = codes.length - 1;
  const f = cellH / (sh - 2);
  for (let j = 0; j < n; j++) {
    const i = sub[j];
    const colour = grid.pcol[i];
    const lum = grid.plum[i];
    const level = Math.min(LEVELS - 1, (lum * LEVELS) | 0);
    const code = grid.pgl[i] || (spell ? codes[grid.pseq[i] % codes.length]
      : codes[Math.min(rl, (Math.pow(lum, 0.6) * rl + 0.5) | 0)]);
    if (code === 32) continue;
    const slot = sprite(a, code, colour, level, shades.css[colour][level]);
    ctx.setTransform(grid.pa[i] * f, grid.pb[i] * f, grid.pc[i] * f, grid.pd[i] * f,
      offX + grid.px[i] * cellW, offY + grid.py[i] * cellH);
    ctx.drawImage(canvas, (slot % ATLAS_COLS) * sw, ((slot / ATLAS_COLS) | 0) * sh, sw, sh,
      -sw / 2, -sh / 2, sw, sh);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// Draws the grid.
export function drawGrid(ctx, grid, layout, shades, ramp, spell = false) {
  const { cellW, cellH, offX, offY } = layout;
  const a = atlasFor(layout, shades);
  const { sw, sh, canvas } = a;
  ctx.fillStyle = layout.bg;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const codes = ramp.map((c) => c.charCodeAt(0));
  const rl = codes.length - 1;
  if (grid.free && grid.np) drawCards(ctx, grid, layout, shades, codes, spell);
  const cols = grid.cols, rows = grid.rows, n = cols * rows;
  // Turned letters reach past their cell, so they are drawn back to front.
  let m = 0;
  if (!grid.ord2 || grid.ord2.length < n) grid.ord2 = new Uint32Array(n);
  const ord = grid.ord2;
  for (let i = 0; i < n; i++) if (grid.colour[i]) ord[m++] = i;
  if (grid.tilt) {
    const depth = grid.depth;
    ord.subarray(0, m).sort((p, q) => depth[p] - depth[q]);
  }
  for (let q = 0; q < m; q++) {
    const i = ord[q];
    const colour = grid.colour[i];
    const lum = grid.lum[i];
    const level = Math.min(LEVELS - 1, (lum * LEVELS) | 0);
    const code = grid.glyph[i] || codes[Math.min(rl, (Math.pow(lum, 0.6) * rl + 0.5) | 0)];
    if (code === 32) continue;
    const slot = sprite(a, code, colour, level, shades.css[colour][level]);
    const r = (i / cols) | 0;
    if (grid.tilted[i]) {
      // cell axes are in "one cell" units; the sprite is one cell big
      // view space is isotropic in pixels, so the axes apply as they are
      ctx.setTransform(grid.ta[i], grid.tb[i], grid.tc[i], grid.td[i],
        offX + (i - r * cols + 0.5 + grid.tox[i]) * cellW, offY + (r + 0.5 + grid.toy[i]) * cellH);
      ctx.drawImage(canvas, (slot % ATLAS_COLS) * sw, ((slot / ATLAS_COLS) | 0) * sh, sw, sh,
        -sw / 2, -sh / 2, sw, sh);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      continue;
    }
    ctx.drawImage(canvas, (slot % ATLAS_COLS) * sw, ((slot / ATLAS_COLS) | 0) * sh, sw, sh,
      Math.round(offX + (i - r * cols) * cellW) - 1, Math.round(offY + r * cellH) - 1, sw, sh);
  }
}

// Measures a monospace cell for a font size in css px.
export function measureCell(fontPx, family) {
  const c = document.createElement("canvas").getContext("2d");
  const font = `${fontPx}px ${family}`;
  c.font = font;
  const w = c.measureText("M").width;
  return { font, cellW: w, cellH: Math.round(fontPx * 1.2 * 100) / 100 };
}

export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';

// Small deterministic random generator.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function hash3(a, b, c) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
