// Colour roles. Index 0 is reserved for "empty".
export const ROLES = [
  "_", "petal", "edge", "throat", "spot", "bud", "stamen", "anther", "pistil",
  "tulip", "tulipEdge", "daisy", "disk", "gyp", "stem", "leaf", "leafDark",
  "wrap", "wrapInner", "ribbon", "text", "textDim", "wilt", "letter",
];
export const C = Object.fromEntries(ROLES.map((r, i) => [r, i]));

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

// Returns the colour list in role order for a palette and paper.
export function colours(paletteKey, paperKey) {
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
  return { bg: p.bg, list: ROLES.map((r) => (r === "_" ? null : merged[r] || "#ffffff")) };
}
