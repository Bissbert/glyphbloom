// Colour roles. Index 0 is reserved for "empty".
export const ROLES = [
  "_", "petal", "edge", "throat", "spot", "bud", "stamen", "anther", "pistil",
  "tulip", "tulipEdge", "daisy", "disk", "gyp", "stem", "leaf", "leafDark",
  "wrap", "wrapInner", "ribbon", "text", "textDim", "wilt", "letter",
];

// Each newer flower has three colour roles: its own name (main petal colour),
// name+"2" (accent: edges, lip, eye) and name+"3" (centre: disc, column,
// spadix). Accent and centre either have their own colour or follow the main
// one (see FLOWER_COLOURS), so a flower recoloured in the editor stays whole.
export const NEW_KINDS = [
  "hibiscus", "plumeria", "poppy", "cosmos", "anemone", "sunflower", "cherry",
  "rose", "peony", "ranunculus", "calla", "orchid", "lotus", "hydrangea",
  "lavender", "snapdragon", "eucalyptus", "fern",
];
for (const k of NEW_KINDS) ROLES.push(k, k + "2", k + "3");

// Default colours. A string is a colour; {from, l, s} follows the main colour
// with lightness and saturation shifted (l and s in -1..1).
export const C = Object.fromEntries(ROLES.map((r, i) => [r, i]));

export const FLOWER_COLOURS = {
  hibiscus: { main: "#e8344e", accent: { l: -0.32, s: 0.1 }, centre: "#f6d65a" },
  plumeria: { main: "#fff4e6", accent: "#ffc93c", centre: "#ffb02e" },
  poppy: { main: "#ff3b1f", accent: { l: -0.3 }, centre: "#3a2430" },
  cosmos: { main: "#ff8fc4", accent: { l: 0.18 }, centre: "#f2b632" },
  anemone: { main: "#f7f3ff", accent: { l: -0.1 }, centre: "#3b2f6b" },
  sunflower: { main: "#ffc21a", accent: { l: -0.15, s: 0.1 }, centre: "#5a3412" },
  cherry: { main: "#ffd1dc", accent: { l: 0.1 }, centre: "#c2185b" },
  rose: { main: "#e8264a", accent: { l: 0.14 }, centre: { l: -0.36 } },
  peony: { main: "#ffb3c7", accent: { l: 0.12 }, centre: { l: -0.12, s: 0.1 } },
  ranunculus: { main: "#ff9a76", accent: { l: 0.14 }, centre: "#7fae5a" },
  calla: { main: "#fbf8f0", accent: { l: -0.12 }, centre: "#f6d65a" },
  orchid: { main: "#d58cf0", accent: { l: -0.3, s: 0.1 }, centre: "#fff1a8" },
  lotus: { main: "#ffc0d6", accent: { l: -0.16, s: 0.15 }, centre: "#e8d36a" },
  hydrangea: { main: "#8fb4ff", accent: { l: 0.14 }, centre: "#d6c6ff" },
  lavender: { main: "#9a7ce0", accent: { l: -0.16 }, centre: "#7d8f6e" },
  snapdragon: { main: "#ff7aa0", accent: { l: 0.16 }, centre: "#ffe08a" },
  eucalyptus: { main: "#8fb3a4", accent: { l: -0.14 }, centre: "#6d8a7e" },
  fern: { main: "#5aa04e", accent: { l: -0.16 }, centre: "#3f6b37" },
};

// The older flowers keep their palette roles; a tint recolours them too.
export const TINT_ROLES = {
  lily: { main: "petal", accent: "edge", centre: "spot", accentShift: { l: 0.22 }, centreShift: { l: -0.3, s: 0.1 } },
  tulip: { main: "tulip", accent: "tulipEdge", accentShift: { l: 0.2 } },
  daisy: { main: "daisy" },
  gyp: { main: "gyp" },
};



const base = {
  stem: "#5f8f4e", leaf: "#6fa35a", leafDark: "#3f6b37", bud: "#9cc07a",
  stamen: "#c9d49a", anther: "#b8452a", pistil: "#bcd88e", gyp: "#f4efe6",
  disk: "#f2b632", text: "#f1e8dc", textDim: "#8a7f73", wilt: "#8b6a45",
  letter: "#f1e8dc",
};

export const PALETTES = {
  dusk: {
    label: "dusk", bg: "#0e0b0d",
    ...base,
    petal: "#ff7aa8", edge: "#ffd3e2", throat: "#ffe9a8", spot: "#b3124d",
    tulip: "#ff6f61", tulipEdge: "#ffc2a8", daisy: "#fff4ea",
  },
  snow: {
    label: "snow", bg: "#0b0d0e",
    ...base,
    petal: "#f6f3ee", edge: "#ffffff", throat: "#e7e09a", spot: "#d9cfc2",
    tulip: "#ffe08a", tulipEdge: "#fff5d1", daisy: "#ffffff", anther: "#c8752c",
  },
  ember: {
    label: "ember", bg: "#0f0a07",
    ...base,
    petal: "#ff8a2b", edge: "#ffc076", throat: "#ffd36b", spot: "#5c1a0b",
    tulip: "#e8402a", tulipEdge: "#ff9d6b", daisy: "#ffe2b8", anther: "#6e2410",
  },
  iris: {
    label: "iris", bg: "#0b0a10",
    ...base,
    petal: "#a98bff", edge: "#e2d8ff", throat: "#fff0a0", spot: "#4b2aa8",
    tulip: "#7a7cff", tulipEdge: "#cfd0ff", daisy: "#f3efff", ribbon: "#c9b8ff",
  },
  phosphor: {
    label: "phosphor", bg: "#050a06",
    petal: "#7dff9b", edge: "#c8ffd4", throat: "#b6ff7a", spot: "#2f9e4c", bud: "#4fd06e",
    stamen: "#9cffb2", anther: "#e6ffe9", pistil: "#9cffb2", tulip: "#5cf08a",
    tulipEdge: "#b8ffc9", daisy: "#d6ffe0", disk: "#a6ff6a", gyp: "#e6ffe9",
    stem: "#2f9e4c", leaf: "#3fbf60", leafDark: "#1f6e35", text: "#b8ffc9",
    textDim: "#3f8f55", wilt: "#2a5a35", letter: "#d6ffe0",
  },
};

export const PAPERS = {
  kraft: { label: "kraft", wrap: "#c49a6c", wrapInner: "#8e6a45", ribbon: "#f1e8dc" },
  ivory: { label: "ivory", wrap: "#efe7d8", wrapInner: "#b8ad9a", ribbon: "#d6475d" },
  ink: { label: "ink", wrap: "#2b2a33", wrapInner: "#55535f", ribbon: "#e0b45a" },
  blush: { label: "blush", wrap: "#f2b8c6", wrapInner: "#c47d90", ribbon: "#f8f1ec" },
  none: { label: "none", wrap: null },
};

// Colour helpers for the shifts above.
function toHsl(h) {
  const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const hue = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, s, l];
}
function toHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v + m)) * 255).toString(16).padStart(2, "0")).join("");
}
const clamp = (x) => Math.max(0, Math.min(1, x));
export function shift(hex, { l = 0, s = 0 } = {}) {
  const [h, sa, li] = toHsl(hex);
  // lighter towards white keeps a little colour; darker keeps the hue
  return toHex(h, clamp(sa + s), clamp(li + l * (l > 0 ? 1 - li : li) * 1.6));
}
const resolve = (spec, main) => (typeof spec === "string" ? spec : shift(main, spec || {}));

// Phosphor draws everything in its own greens.
const MONO = { main: "#7dff9b", accent: "#c8ffd4", centre: "#3fbf60" };

// Returns the colour list in role order for a palette and paper.
// tints: optional { kind: "#rrggbb" } from the flower editor.
export function colours(paletteKey, paperKey, tints = {}) {
  const p = PALETTES[paletteKey] || PALETTES.dusk;
  const paper = PAPERS[paperKey] || PAPERS.kraft;
  const mono = paletteKey === "phosphor";
  const merged = {
    wrap: mono ? "#2f9e4c" : paper.wrap || "#000000",
    wrapInner: mono ? "#1f6e35" : paper.wrapInner || "#000000",
    ribbon: mono ? "#c8ffd4" : p.ribbon || paper.ribbon || "#ffffff",
    ...p,
  };
  if (!mono && p.ribbon === undefined) merged.ribbon = paper.ribbon || "#ffffff";
  for (const k of NEW_KINDS) {
    const d = FLOWER_COLOURS[k];
    if (mono) {
      Object.assign(merged, { [k]: MONO.main, [k + "2"]: MONO.accent, [k + "3"]: MONO.centre });
      continue;
    }
    const main = tints[k] || d.main;
    merged[k] = main;
    merged[k + "2"] = resolve(d.accent, main);
    merged[k + "3"] = resolve(d.centre, main);
  }
  if (!mono) {
    for (const [k, r] of Object.entries(TINT_ROLES)) {
      const t = tints[k];
      if (!t) continue;
      merged[r.main] = t;
      if (r.accent) merged[r.accent] = shift(t, r.accentShift);
      if (r.centre) merged[r.centre] = shift(t, r.centreShift);
    }
  }
  return { bg: p.bg, list: ROLES.map((r) => (r === "_" ? null : merged[r] || "#ffffff")) };
}

// The colour a kind shows in the builder's editor: its own pick, else its
// default (the palette's colour for the four first kinds).
export function mainColour(kind, paletteKey, tints = {}) {
  if (tints[kind]) return tints[kind];
  if (FLOWER_COLOURS[kind]) return FLOWER_COLOURS[kind].main;
  const p = PALETTES[paletteKey] || PALETTES.dusk;
  return p[TINT_ROLES[kind]?.main] || "#ffffff";
}
