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
  }
  clear() {
    this.colour.fill(0);
    this.glyph.fill(0);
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
    }
  }
}

// Light from the upper left, slightly in front.
const LX = -0.45, LY = 0.62, LZ = 0.64;

export class View {
  constructor() {
    this.cx = 0; this.cy = 0; this.scale = 10; this.aspect = 2;
    this.persp = 6;
    this.setAngles(0, 0.18);
  }
  setAngles(yaw, pitch) {
    this.yaw = yaw; this.pitch = pitch;
    this.cyw = Math.cos(yaw); this.syw = Math.sin(yaw);
    this.cpt = Math.cos(pitch); this.spt = Math.sin(pitch);
  }
  // Cells per world unit along x, used to choose sample density.
  get res() {
    return this.scale * this.aspect * 1.35;
  }
}

// Writes one surface sample. n = world normal (any length; 0 for flat).
// Returns nothing; all state goes into the grid.
export function splat(grid, v, x, y, z, nx, ny, nz, colour, back, glyph, dim = 1) {
  const x1 = x * v.cyw + z * v.syw;
  const z1 = -x * v.syw + z * v.cyw;
  const y2 = y * v.cpt - z1 * v.spt;
  const z2 = y * v.spt + z1 * v.cpt;
  const k = v.persp / (v.persp - z2);
  const col = (v.cx + x1 * k * v.scale * v.aspect + 0.5) | 0;
  const row = (v.cy - y2 * k * v.scale + 0.5) | 0;
  if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return;
  const i = row * grid.cols + col;
  if (z2 <= grid.depth[i]) return;
  let lum;
  let c = colour;
  if (nx === 0 && ny === 0 && nz === 0) {
    lum = 0.78;
  } else {
    const n1x = nx * v.cyw + nz * v.syw;
    const n1z = -nx * v.syw + nz * v.cyw;
    let ny2 = ny * v.cpt - n1z * v.spt;
    let nz2 = ny * v.spt + n1z * v.cpt;
    let nx2 = n1x;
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
  grid.depth[i] = z2;
  grid.colour[i] = c;
  grid.lum[i] = lum;
  grid.glyph[i] = glyph || 0;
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
function atlasFor(layout, shades) {
  let a = layout.atlas;
  if (a && a.font === layout.font && a.shades === shades) return a;
  const sw = Math.ceil(layout.cellW) + 2, sh = Math.ceil(layout.cellH) + 2;
  const canvas = a?.canvas || document.createElement("canvas");
  canvas.width = sw * ATLAS_COLS;
  canvas.height = sh * ATLAS_ROWS;
  const ctx = canvas.getContext("2d");
  ctx.font = layout.font;
  ctx.textBaseline = "top";
  a = layout.atlas = { canvas, ctx, font: layout.font, shades, sw, sh, map: new Map(), next: 0 };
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

// Draws the grid.
export function drawGrid(ctx, grid, layout, shades, ramp) {
  const { cellW, cellH, offX, offY } = layout;
  const a = atlasFor(layout, shades);
  const { sw, sh, canvas } = a;
  ctx.fillStyle = layout.bg;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const codes = ramp.map((c) => c.charCodeAt(0));
  const rl = codes.length - 1;
  const cols = grid.cols, n = cols * grid.rows;
  for (let i = 0; i < n; i++) {
    const colour = grid.colour[i];
    if (!colour) continue;
    const lum = grid.lum[i];
    const level = Math.min(LEVELS - 1, (lum * LEVELS) | 0);
    const code = grid.glyph[i] || codes[Math.min(rl, (Math.pow(lum, 0.6) * rl + 0.5) | 0)];
    if (code === 32) continue;
    const slot = sprite(a, code, colour, level, shades.css[colour][level]);
    const r = (i / cols) | 0;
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
