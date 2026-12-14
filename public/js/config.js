// Bouquet settings, and their encoding into the URL fragment.
// Fragments never reach the server, so messages stay between the two people.
import { PALETTES, PAPERS } from "./palettes.js";
import { CHARSETS } from "./engine.js";
import { STYLES } from "./style.js";
import { KINDS, OLD_KINDS, LINK_KINDS, MAX_STEMS } from "./kinds.js";

export const LIMITS = { to: 40, from: 40, msg: 180 };

export const DEFAULTS = {
  v: 1, lily: 5, tulip: 0, daisy: 0, gyp: 5,
  palette: "dusk", paper: "kraft", glyphs: "classic", style: "upright", density: 11,
  spin: false, to: "", msg: "", from: "", seed: 7,
  ...Object.fromEntries(LINK_KINDS.map((k) => [k, 0])),
  tints: {},
};
const HEX = /^#?([0-9a-f]{6})$/i;

const int = (x, lo, hi, d) => {
  const n = Number(x);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : d;
};
export const pick = (x, obj, d) => (typeof x === "string" && Object.hasOwn(obj, x) ? x : d);
// Strip control characters and clamp length (counting code points).
const CTRL = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]/g;
const CTRL_KEEP_NL = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]/g;
export const str = (x, max, nl = false) =>
  typeof x === "string"
    ? Array.from(x.replace(nl ? CTRL_KEEP_NL : CTRL, " ").replace(/\n{3,}/g, "\n\n")).slice(0, max).join("")
    : "";

export const GLYPH_MODES = { ...CHARSETS, name: "" };

export function sanitise(o) {
  const d = DEFAULTS;
  if (!o || typeof o !== "object") return { ...d };
  const c = {
    v: 1,
    ...Object.fromEntries(Object.keys(KINDS).map((k) => [k, int(o[k], 0, KINDS[k].max, d[k])])),
    palette: pick(o.palette, PALETTES, d.palette),
    paper: pick(o.paper, PAPERS, d.paper),
    glyphs: pick(o.glyphs, GLYPH_MODES, d.glyphs),
    style: pick(o.style, STYLES, d.style),
    density: int(o.density, 7, 18, d.density),
    spin: o.spin !== false,
    to: str(o.to, LIMITS.to),
    msg: str(o.msg, LIMITS.msg, true),
    from: str(o.from, LIMITS.from),
    seed: int(o.seed, 1, 99999, d.seed),
    tints: {},
  };
  // colours from the flower editor: known kinds, six hex digits each
  if (o.tints && typeof o.tints === "object") {
    for (const k of Object.keys(KINDS)) {
      const m = Object.hasOwn(o.tints, k) && typeof o.tints[k] === "string" && HEX.exec(o.tints[k]);
      if (m) c.tints[k] = "#" + m[1].toLowerCase();
    }
  }
  // heads and spikes: at least one, at most MAX_STEMS (dropping from the end)
  const stems = Object.keys(KINDS).filter((k) => KINDS[k].place === "head" || KINDS[k].place === "spike");
  let total = stems.reduce((n, k) => n + c[k], 0);
  for (let i = stems.length - 1; total > MAX_STEMS && i >= 0; i--) {
    const cut = Math.min(c[stems[i]], total - MAX_STEMS);
    c[stems[i]] -= cut;
    total -= cut;
  }
  if (total === 0) c.lily = 1;
  return c;
}

// add new keys at the end. "n": counts of LINK_KINDS in order; "t": colours
// from the flower editor as [kind index in TINT_ORDER, "rrggbb"] pairs.
const KEYS = ["lily", "tulip", "daisy", "gyp", "palette", "paper", "glyphs", "density", "spin", "to", "msg", "from", "seed", "style", "n", "t"];
const TINT_ORDER = [...OLD_KINDS, ...LINK_KINDS];
const out = {
  n: (cfg) => {
    const a = LINK_KINDS.map((k) => cfg[k] || 0);
    while (a.length && !a[a.length - 1]) a.pop();
    return a;
  },
  t: (cfg) => Object.entries(cfg.tints || {}).map(([k, h]) => [TINT_ORDER.indexOf(k), h.slice(1)]).filter((p) => p[0] >= 0),
  spin: (cfg) => (cfg.spin ? 1 : 0),
};

// JSON array <-> base64url. unpack returns null for anything malformed.
export function pack(arr) {
  const bytes = new TextEncoder().encode(JSON.stringify(arr));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unpack(s, maxLen = 2000) {
  try {
    if (typeof s !== "string" || s.length > maxLen) return null;
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const arr = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return Array.isArray(arr) && arr[0] === 1 ? arr : null;
  } catch {
    return null;
  }
}

export function encode(cfg) {
  const arr = [1, ...KEYS.map((k) => (out[k] ? out[k](cfg) : cfg[k]))];
  // links without the newer flowers stay as short as they were
  while (arr.length > 15 && Array.isArray(arr[arr.length - 1]) && !arr[arr.length - 1].length) arr.pop();
  return pack(arr);
}

export function decode(s) {
  try {
    const arr = unpack(s);
    if (!arr) return null;
    const o = {};
    KEYS.forEach((k, i) => (o[k] = arr[i + 1]));
    o.spin = o.spin !== 0;
    if (Array.isArray(o.n)) LINK_KINDS.forEach((k, i) => (o[k] = o.n[i]));
    o.tints = {};
    if (Array.isArray(o.t)) {
      for (const p of o.t.slice(0, TINT_ORDER.length)) {
        if (Array.isArray(p) && Number.isInteger(p[0]) && TINT_ORDER[p[0]]) o.tints[TINT_ORDER[p[0]]] = p[1];
      }
    }
    delete o.n;
    delete o.t;
    return sanitise(o);
  } catch {
    return null;
  }
}

export function fromHash(hash) {
  const m = /^#b=([A-Za-z0-9_-]+)$/.exec(hash || "");
  return m ? decode(m[1]) : null;
}

// Wraps text to a width, breaking long words.
export function wrap(text, width) {
  const out = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (let word of para.split(/\s+/).filter(Boolean)) {
      while (Array.from(word).length > width) {
        if (line) { out.push(line); line = ""; }
        const cps = Array.from(word);
        out.push(cps.slice(0, width).join(""));
        word = cps.slice(width).join("");
      }
      if (!line) line = word;
      else if (Array.from(line).length + 1 + Array.from(word).length <= width) line += " " + word;
      else { out.push(line); line = word; }
    }
    if (line) out.push(line);
  }
  return out;
}
