// A bed of flowers grown from typed text. Each character grows one plant
// whose petals are drawn with that character. Spaces leave a gap, a new
// line starts a new row further back, deleted characters wilt away.
import { STYLES } from "./style.js";
import { splat, hash3, smooth, clamp01, CHARSETS } from "./engine.js";
import { C } from "./palettes.js";
import { frame, bezier, worldLine, leaf } from "./flowers.js";
import { KINDS, KIND_NAMES, OLD_KINDS, LINK_KINDS } from "./kinds.js";
import { HEADS } from "./heads.js";
import { pack, unpack, str, pick } from "./config.js";
import { PALETTES } from "./palettes.js";

export const GARDEN_MAX = 160; // code points
// Soft wrap width in characters: wide screens, and tall ones (phones held
// upright), where shorter rows stacked further back fill the screen.
export const WRAP_WIDE = 11, WRAP_TALL = 6;
const DX = 0.34, DZ = 0.62, GROUND = -0.72;
const GROW = 1.4, BLOOM = 2.2, WILT = 1.3;
const RAMP = Array.from(CHARSETS.classic);

const PUNCT = /[\p{P}\p{S}]/u;
const glyphOf = (ch) => {
  const c = ch.codePointAt(0);
  return c > 0x20 && c <= 0xffff ? c : 42; // astral characters become *
};
// Each letter always grows the same kind; punctuation grows baby's breath.
// With only some kinds chosen, a letter whose kind is left out picks again
// among the chosen ones, so the others keep the kind they always had.
export const LETTER_KINDS = KIND_NAMES.filter((k) => KINDS[k].place === "head" || KINDS[k].place === "spike");
function kindOf(ch, kinds) {
  if (PUNCT.test(ch)) return "gyp";
  const cp = ch.codePointAt(0);
  const pickFrom = (list, h) => list[Math.min(list.length - 1, Math.floor(h * list.length))];
  const k = pickFrom(LETTER_KINDS, hash3(cp, 3, 9));
  if (!kinds?.length || kinds.includes(k)) return k;
  return pickFrom(kinds, hash3(cp, 5, 11));
}
// Chosen kinds travel in links as bits, in the append-only link order.
const BIT_KINDS = [...OLD_KINDS, ...LINK_KINDS];
const kindsToBits = (kinds) => kinds.reduce((m, k) => m | (1 << BIT_KINDS.indexOf(k)), 0);
function kindsFromBits(bits) {
  if (!Number.isInteger(bits) || bits <= 0) return null;
  const kinds = LETTER_KINDS.filter((k) => bits & (1 << BIT_KINDS.indexOf(k)));
  return kinds.length && kinds.length < LETTER_KINDS.length ? kinds : null;
}
// null means every kind; a list with all of them is the same thing
export const normKinds = (kinds) => {
  const list = LETTER_KINDS.filter((k) => kinds?.includes(k));
  return list.length && list.length < LETTER_KINDS.length ? list : null;
};
// Head size in the garden: spikes stand a little taller, fillers spread wider.
const GARDEN_SIZE = { gyp: 0.55, sunflower: 0.33, lavender: 0.4, snapdragon: 0.4 };

// Grid positions (col,row) for each code point; null for spaces and newlines.
function layoutText(cps, ROW = WRAP_WIDE) {
  const pos = new Array(cps.length).fill(null);
  const rows = [];
  let row = 0, col = 0;
  // break before a word that would pass ROW, if the line has something on it
  for (let i = 0; i < cps.length; i++) {
    const ch = cps[i];
    if (ch === "\n") { rows[row] = Math.max(rows[row] || 0, col); row++; col = 0; continue; }
    if (ch === " " || ch === "\t") {
      if (col >= ROW) { rows[row] = col; row++; col = 0; } else col++;
      continue;
    }
    if (col > 0 && (cps[i - 1] === " " || cps[i - 1] === "\t")) {
      let len = 0;
      while (i + len < cps.length && !/\s/.test(cps[i + len])) len++;
      if (col + len > ROW && len <= ROW) { rows[row] = col; row++; col = 0; }
    }
    if (col >= ROW + 4) { rows[row] = col; row++; col = 0; }
    pos[i] = { col, row };
    col++;
    rows[row] = Math.max(rows[row] || 0, col);
  }
  return { pos, rows: rows.map((n) => n || 0), nRows: Math.max(1, row + 1) };
}

export class Garden {
  constructor() {
    this.cps = [];
    this.plants = []; // aligned with cps; null for whitespace
    this.dying = [];
    this.nextId = 1;
    this.wrap = WRAP_WIDE;
    this.lay = layoutText([], this.wrap);
    this.box = null;
    this.kinds = null; // the kinds letters may grow; null for all
    this.bees = new Map(); // flower each bee heads for, per leg of its flight
  }

  // Chooses which kinds the letters grow; plants already up change with it.
  setKinds(kinds) {
    this.kinds = normKinds(kinds);
    for (const pl of [...this.plants, ...this.dying]) if (pl && pl.kind !== "gyp") pl.kind = kindOf(pl.ch, this.kinds);
  }

  // Applies a text edit at time t (seconds). Plants for kept characters stay.
  setText(text, t) {
    const next = Array.from(text);
    const prev = this.cps;
    let p = 0;
    while (p < prev.length && p < next.length && prev[p] === next[p]) p++;
    let s = 0;
    while (s < prev.length - p && s < next.length - p && prev[prev.length - 1 - s] === next[next.length - 1 - s]) s++;
    const removed = this.plants.slice(p, prev.length - s);
    for (const pl of removed) if (pl) { pl.died = t; this.dying.push(pl); }
    const born = next.slice(p, next.length - s).map((ch, k) => this.plant(ch, t + k * 0.05));
    this.plants = [...this.plants.slice(0, p), ...born, ...this.plants.slice(prev.length - s)];
    this.cps = next;
    this.place(false);
  }

  plant(ch, t) {
    if (/\s/.test(ch)) return null;
    const id = this.nextId++;
    const h = hash3(id, ch.codePointAt(0), 1);
    return {
      id, ch, kind: kindOf(ch, this.kinds), glyph: glyphOf(ch), born: t, died: null,
      height: 0.7 + 0.5 * h, lean: (hash3(id, 2, 2) - 0.5) * 0.5,
      roll: hash3(id, 3, 3) * 6.283, phase: hash3(id, 4, 4) * 6.283,
      leafSide: hash3(id, 5, 5) < 0.5 ? -1 : 1, hasLeaf: hash3(id, 6, 6) < 0.6,
      spots: hash3(id, 7, 7) < 0.5, x: null, z: 0, tx: 0, tz: 0,
    };
  }

  // Works out target positions; snap puts plants there at once.
  place(snap) {
    this.lay = this.fixed || layoutText(this.cps, this.wrap);
    const { pos, rows, nRows } = this.lay;
    this.plants.forEach((pl, i) => {
      if (!pl) return;
      const { col, row } = pos[i];
      pl.tx = (col - (rows[row] - 1) / 2) * DX;
      pl.tz = -(nRows - 1 - row) * DZ; // first line at the back
      if (snap || pl.x === null) { pl.x = pl.tx; pl.z = pl.tz; }
    });
  }

  // Changes the wrap width; snap moves plants at once (a replay), else they walk.
  setWrap(n, snap) {
    if (n === this.wrap) return false;
    this.wrap = n;
    this.place(snap);
    this.box = null;
    return true;
  }

  // Moves plants toward their places (live editing only).
  step(dt, t) {
    const k = Math.min(1, dt * 7);
    for (const pl of this.plants) {
      if (!pl) continue;
      pl.x += (pl.tx - pl.x) * k;
      pl.z += (pl.tz - pl.z) * k;
    }
    this.dying = this.dying.filter((pl) => t - pl.died < WILT + 0.4);
  }

  // World box the finished garden is framed in.
  // Rows further back are drawn smaller (perspective), so each row is
  // measured as it will appear on screen.
  frame(pitch = 0.5, persp = 6) {
    const { rows, nRows } = this.lay;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let halfW = 0, top = 1.1;
    for (let r = 0; r < nRows; r++) {
      const z = -(nRows - 1 - r) * DZ;
      const n = Math.max(r === nRows - 1 ? 4 : 1, rows[r] || 0);
      const y = 1.4; // tallest flower top, with a little air
      const k = persp / (persp - (y * sp + z * cp));
      halfW = Math.max(halfW, ((n * DX) / 2 + 0.45) * persp / (persp + -z * cp));
      top = Math.max(top, k * (y * cp - z * sp));
    }
    return { x0: -halfW, x1: halfW, y0: GROUND - 0.25, y1: top };
  }

  // Letters per world unit for a density: set by the garden alone, never by
  // the screen. Small gardens match a bouquet; wide ones cap the letters across.
  scaleAt(perUnit, aspect) {
    const b = this.frame();
    const across = Math.min(perUnit * aspect * (b.x1 - b.x0), perUnit * aspect * 2.5 * 1.9);
    return across / ((b.x1 - b.x0) * aspect);
  }

  // Draws the garden at time t onto a stage.
  paint(stage, t, { still = false, caption = "" } = {}) {
    const g = stage.grid, v = stage.view;
    g.clear();
    const { rows, nRows } = this.lay;
    const { pitch = 0.5, persp = 6, cover = false, yaw = 0.08 } = this.camera || {};
    v.persp = persp;
    const target = this.frame(pitch, persp);
    // ease the framing so typing a long word does not jolt the view
    if (!this.box || still) this.box = { ...target };
    else for (const k in target) this.box[k] += (target[k] - this.box[k]) * 0.08;
    let b = this.box;
    // a covered frame crops into the field so no edge or bare soil shows
    if (cover) b = { x0: b.x0 + 0.6, x1: b.x1 - 0.6, y0: b.y0 + 0.5, y1: b.y1 - 0.45 };
    const top = cover ? 0 : 1, bottom = g.rows - (caption ? 3 : cover ? 0 : 1);
    stage.fit(b.x0, b.x1, b.y0, b.y1, top, bottom, cover);
    v.setAngles(still ? 0 : Math.sin(t * 0.25) * yaw, pitch);

    // soil under each row
    for (let r = 0; r < nRows; r++) {
      const n = Math.max(1, rows[r]);
      const w = (n * DX) / 2 + 0.2;
      const steps = Math.ceil(w * 2 * v.res * 1.2);
      for (let i = 0; i <= steps; i++) {
        const x = -w + (2 * w * i) / steps;
        for (let j = -1; j <= 1; j++) {
          const z = -(nRows - 1 - r) * DZ + j * 0.08;
          splat(g, v, x, GROUND, z, 0, 1, 0, C.wilt, C.wilt, hash3(i, j, r) < 0.5 ? 46 : 95, 0.55);
        }
      }
    }
    for (const pl of this.plants) if (pl && pl.born <= t) this.drawPlant(g, v, pl, t, 0);
    for (const pl of this.dying) this.drawPlant(g, v, pl, t, clamp01((t - pl.died) / WILT));
    if (!still) this.drawBees(g, v, t, b);

    if (caption) {
      const cps = Array.from(caption).slice(0, g.cols - 2);
      g.text(Math.floor((g.cols - cps.length) / 2), g.rows - 2, cps.join(""), C.textDim);
    }
    stage.draw(RAMP);
  }

  // Where a plant's head is at time t.
  headOf(pl, t, wilt = 0) {
    const gr = smooth((t - pl.born) / GROW);
    const sway = Math.sin(t * 0.9 + pl.phase) * 0.035 * (1 - wilt);
    const H = pl.height * gr * (1 - 0.35 * smooth(wilt));
    const droop = smooth(wilt);
    return [pl.x + pl.lean * 0.25 * H + sway + droop * 0.18, GROUND + H, pl.z + droop * 0.08];
  }

  drawPlant(g, v, pl, t, wilt) {
    const age = t - pl.born;
    const gr = smooth(age / GROW);
    if (gr <= 0) return;
    const bloom = clamp01((age - GROW * 0.6) / BLOOM);
    const sway = Math.sin(t * 0.9 + pl.phase) * 0.035 * (1 - wilt);
    const base = [pl.x, GROUND, pl.z];
    const H = pl.height * gr * (1 - 0.35 * smooth(wilt));
    const droop = smooth(wilt);
    const top = this.headOf(pl, t, wilt);
    const ctrl = [pl.x + pl.lean * 0.05, GROUND + H * 0.55, pl.z];
    const pts = bezier(base, ctrl, top, 1, 8);
    worldLine(g, v, pts, wilt > 0.5 ? C.wilt : C.stem);
    if (pl.hasLeaf && gr > 0.5 && pl.kind !== "gyp") {
      const p = pts[3];
      leaf(g, v, p[0], p[1], p[2], pl.leafSide, 0.25, 0.9 - droop * 0.8, 0.2 * smooth((gr - 0.5) / 0.5), 0.035, 0.8);
    }
    // the head nods forward as it wilts
    const ax = [pl.lean * 0.3 + sway * 2, Math.cos(droop * 1.9), 0.55 + Math.sin(droop * 1.9)];
    const size = (GARDEN_SIZE[pl.kind] || 0.3) * (0.4 + 0.6 * gr) * (1 - 0.3 * droop);
    frame(top[0], top[1], top[2], ax[0], ax[1], ax[2], pl.roll, size);
    HEADS[pl.kind](g, v, pl, bloom, wilt, pl.glyph);
  }

  // Bees fly from open flower to open flower. Everything follows from t, so a
  // replay or an export shows the same flight every time. Each leg of a
  // bee's flight heads for a flower chosen among those open when it starts;
  // a bee with nothing open to visit waits off to one side.
  beeTarget(i, leg, t0, t, box) {
    const key = `${i}:${leg}`;
    let pl = this.bees.get(key);
    if (pl === undefined) {
      const open = this.plants.filter((p) => p && p.kind !== "gyp" && t0 - p.born > GROW + BLOOM * 0.5);
      pl = open.length ? open[Math.floor(hash3(i, leg, 31) * open.length)] : null;
      this.bees.set(key, pl);
      if (this.bees.size > 64) this.bees.delete(this.bees.keys().next().value);
    }
    if (pl) {
      const h = this.headOf(pl, t, 0);
      return [h[0], h[1] + 0.2 + (GARDEN_SIZE[pl.kind] || 0.3) * 0.45, h[2] + 0.05];
    }
    const side = hash3(i, leg, 7) < 0.5 ? -1 : 1;
    return [side * ((box.x1 - box.x0) / 2 + 0.8), 0.3 + hash3(i, leg, 8) * 0.6, -0.3];
  }

  drawBees(g, v, t, box) {
    let open = 0;
    for (const p of this.plants) if (p && p.kind !== "gyp" && t - p.born > GROW + BLOOM * 0.5) open++;
    if (!open) return;
    const n = Math.min(this.fixed ? 6 : 4, 1 + Math.floor(open / 7));
    const cw = 1 / (v.scale * v.aspect), ch = 1 / v.scale; // one cell, in world units
    for (let i = 0; i < n; i++) {
      const legT = 2.6 + hash3(i, 1, 1) * 1.4; // seconds per leg
      const u = t / legT + hash3(i, 2, 2);
      const leg = Math.floor(u);
      const f = u - leg;
      const a = this.beeTarget(i, leg - 1, (leg - hash3(i, 2, 2)) * legT - legT, t, box);
      const b = this.beeTarget(i, leg, (leg - hash3(i, 2, 2)) * legT, t, box);
      // fly for the first half of the leg, then hover over the flower
      const m = smooth(Math.min(1, f / 0.5));
      const lift = Math.sin(m * Math.PI) * 0.25;
      const w = t * 3.1 + i * 2;
      const p = [
        a[0] + (b[0] - a[0]) * m + Math.sin(w) * 0.05,
        a[1] + (b[1] - a[1]) * m + lift + Math.sin(w * 1.7) * 0.03,
        a[2] + (b[2] - a[2]) * m,
      ];
      const face = (f < 0.5 ? b[0] - a[0] : Math.cos(w)) >= 0 ? 1 : -1;
      const flap = Math.floor(t * 14 + i) % 2;
      // a striped body, a head in front and wings that beat above
      splat(g, v, p[0] - face * cw, p[1], p[2], 0, 0, 0, C.anther, 0, 61, 1); // =
      splat(g, v, p[0], p[1], p[2], 0, 0, 0, C.disk, 0, 56, 1.2); // 8
      splat(g, v, p[0] + face * cw, p[1], p[2], 0, 0, 0, C.textDim, 0, 111, 1); // o
      splat(g, v, p[0], p[1] + ch, p[2], 0, 0, 0, C.gyp, 0, flap ? 94 : 126, 0.9); // ^ ~
    }
  }

  // Counts for turning the garden into a bouquet.
  tally() {
    const n = Object.fromEntries(KIND_NAMES.map((k) => [k, 0]));
    for (const pl of this.plants) if (pl) n[pl.kind]++;
    return n;
  }
}

// A garden whose characters are typed in one by one from t = 0.
export function replayGarden(text, kinds = null) {
  const g = new Garden();
  g.kinds = normKinds(kinds);
  const cps = Array.from(text);
  g.cps = cps;
  let t = 0.5;
  g.plants = cps.map((ch) => {
    const pl = g.plant(ch, t);
    t += /[\s.,!?;:]/.test(ch) ? 0.32 : 0.13;
    return pl;
  });
  g.place(true);
  g.bloomed = t + GROW + BLOOM;
  g.duration = g.bloomed + 1.2;
  return g;
}

// A garden that fills a tall frame (an Instagram story, 9:16): the text is
// sown in order, then again until the frame is full, in even, staggered rows
// seen almost flat so they stack up the whole screen. The frame is covered, so
// the field runs past every edge.
export function storyGarden(text, kinds = null, ratio = 16 / 9, sow = 6) {
  // spaces stay as gaps, and one more gap parts each repeat of the text, so
  // the words of a short sentence print their own pattern across the field
  const words = Array.from(text.replace(/\s+/g, " ").trim()).slice(0, GARDEN_MAX);
  const seq = [...(words.length ? words : Array.from("flowers")), " "];
  const g = new Garden();
  g.kinds = normKinds(kinds);
  g.camera = { pitch: 0.62, persp: 40, cover: true, yaw: 0 }; // the ground stays put
  // a short word grows a few big flowers, a long message many small ones,
  // and all of it fits: 5 across for one letter, 11 for 160
  const n = seq.length - 1;
  const cols = 5 + Math.round(6 * Math.sqrt(n / GARDEN_MAX));
  let nRows = 2;
  const lay = (r) => ({ pos: [], rows: new Array(r).fill(cols), nRows: r });
  for (; nRows < 60; nRows++) {
    g.lay = lay(nRows);
    const b = g.frame(g.camera.pitch, g.camera.persp);
    if ((b.y1 - b.y0) / (b.x1 - b.x0) >= ratio * 1.04 && cols * nRows >= n) break;
  }
  const cps = [];
  const L = lay(nRows);
  for (let r = 0; r < nRows; r++)
    for (let c = 0; c < cols; c++) {
      L.pos.push({ col: c + (r % 2 ? 0.5 : 0) - 0.25, row: r });
      cps.push(seq[cps.length % seq.length]);
    }
  g.cps = cps;
  g.fixed = L;
  g.plants = cps.map((ch, i) => g.plant(ch, 0.3 + hash3(i, 17, 5) * sow));
  g.place(true);
  g.bloomed = 0.3 + sow + GROW + BLOOM;
  g.duration = g.bloomed + 1.5;
  return g;
}

// Sanitises garden text: printable characters and up to five line breaks.
export function cleanGarden(text) {
  let s = str(text, GARDEN_MAX, true).replace(/\n{2,}/g, "\n");
  let lines = 0;
  s = s.replace(/\n/g, () => (++lines > 5 ? " " : "\n"));
  return s;
}

// [1, text, palette, style, density, kinds]: kinds (bits) only when some are left out
export function encodeGarden({ text, palette, style, density, kinds }) {
  const k = normKinds(kinds);
  return pack(k ? [1, text, palette, style, density, kindsToBits(k)] : [1, text, palette, style, density]);
}

export function gardenFromHash(hash) {
  const m = /^#g=([A-Za-z0-9_-]+)$/.exec(hash || "");
  if (!m) return null;
  const arr = unpack(m[1], 1200);
  if (!arr) return null;
  const text = cleanGarden(arr[1]);
  if (!text.trim()) return null;
  return { text, palette: pick(arr[2], PALETTES, "dusk"), style: pick(arr[3], STYLES, "upright"),
    density: Number.isInteger(arr[4]) ? Math.max(7, Math.min(18, arr[4])) : 11, kinds: kindsFromBits(arr[5]) };
}
