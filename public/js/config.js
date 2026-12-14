// Bouquet settings, and their encoding into the URL fragment.
// Fragments never reach the server, so messages stay between the two people.
import { PALETTES, PAPERS } from "./palettes.js";
import { CHARSETS } from "./engine.js";
import { STYLES } from "./style.js";

export const LIMITS = { to: 40, from: 40, msg: 180 };

export const DEFAULTS = {
  v: 1, lily: 5, tulip: 0, daisy: 0, gyp: 5,
  palette: "dusk", paper: "kraft", glyphs: "classic", style: "upright", density: 11,
  spin: false, to: "", msg: "", from: "", seed: 7,
};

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
    lily: int(o.lily, 0, 9, d.lily),
    tulip: int(o.tulip, 0, 9, d.tulip),
    daisy: int(o.daisy, 0, 9, d.daisy),
    gyp: int(o.gyp, 0, 8, d.gyp),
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
  };
  if (c.lily + c.tulip + c.daisy === 0) c.lily = 1;
  return c;
}

const KEYS = ["lily", "tulip", "daisy", "gyp", "palette", "paper", "glyphs", "density", "spin", "to", "msg", "from", "seed", "style"]; // add new keys at the end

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
  return pack([1, ...KEYS.map((k) => (k === "spin" ? (cfg.spin ? 1 : 0) : cfg[k]))]);
}

export function decode(s) {
  try {
    const arr = unpack(s);
    if (!arr) return null;
    const o = {};
    KEYS.forEach((k, i) => (o[k] = arr[i + 1]));
    o.spin = o.spin !== 0;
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
