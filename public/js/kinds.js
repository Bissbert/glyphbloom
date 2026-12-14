// Every flower kind: its name in the editor, its group there, how a bouquet
// places it, its size there and how many a bouquet may hold.
//   head:  a flower head on the dome
//   spike: a tall spike that rises out of the dome
//   rim:   a small filler sprig around the edge
//   green: foliage reaching out from under the edge
export const KINDS = {
  rose: { label: "roses", group: "classics", place: "head", size: 0.6, max: 9 },
  lily: { label: "lilies", group: "classics", place: "head", size: 0.6, max: 9 },
  tulip: { label: "tulips", group: "classics", place: "head", size: 0.58, max: 9 },
  peony: { label: "peonies", group: "classics", place: "head", size: 0.52, max: 9 },
  ranunculus: { label: "ranunculus", group: "classics", place: "head", size: 0.58, max: 9 },
  calla: { label: "calla lilies", group: "classics", place: "head", size: 0.6, max: 9 },
  daisy: { label: "daisies", group: "meadow", place: "head", size: 0.62, max: 9 },
  sunflower: { label: "sunflowers", group: "meadow", place: "head", size: 0.52, max: 9 },
  poppy: { label: "poppies", group: "meadow", place: "head", size: 0.6, max: 9 },
  cosmos: { label: "cosmos", group: "meadow", place: "head", size: 0.6, max: 9 },
  anemone: { label: "anemones", group: "meadow", place: "head", size: 0.58, max: 9 },
  hydrangea: { label: "hydrangeas", group: "meadow", place: "head", size: 0.5, max: 9 },
  hibiscus: { label: "hibiscus", group: "tropical", place: "head", size: 0.6, max: 9 },
  plumeria: { label: "plumeria", group: "tropical", place: "head", size: 0.55, max: 9 },
  orchid: { label: "orchids", group: "tropical", place: "head", size: 0.6, max: 9 },
  lotus: { label: "lotus", group: "tropical", place: "head", size: 0.6, max: 9 },
  lavender: { label: "lavender", group: "spikes", place: "spike", size: 0.75, max: 9 },
  snapdragon: { label: "snapdragons", group: "spikes", place: "spike", size: 0.75, max: 9 },
  gyp: { label: "baby's breath", group: "fillers", place: "rim", size: 0.9, max: 8 },
  cherry: { label: "cherry blossom", group: "fillers", place: "rim", size: 0.9, max: 8 },
  eucalyptus: { label: "eucalyptus", group: "fillers", place: "green", size: 0.62, max: 8 },
  fern: { label: "ferns", group: "fillers", place: "green", size: 0.66, max: 8 },
};
export const GROUPS = ["classics", "meadow", "tropical", "spikes", "fillers"];
export const KIND_NAMES = Object.keys(KINDS);
// The first four were in the link from the start; the rest travel as a list
// in this order. Add new kinds at the end only.
export const OLD_KINDS = ["lily", "tulip", "daisy", "gyp"];
export const LINK_KINDS = [
  "hibiscus", "plumeria", "poppy", "cosmos", "anemone", "sunflower", "cherry",
  "rose", "peony", "ranunculus", "calla", "orchid", "lotus", "hydrangea",
  "lavender", "snapdragon", "eucalyptus", "fern",
];
// Heads and spikes together; more than this gets crowded and slow.
export const MAX_STEMS = 30;
