// peony: broad guard petals forming a bowl, filled with a fluffy mass of
// ruffled, crumpled smaller petals.
import { PI } from "../flowers.js";
import { smooth, lerp, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { ring } from "./_layered.js";
import { put } from "../flowers.js";

const GA = 2.399963;
const ruffle = (s) => (u) =>
  Math.pow(Math.sin(PI * (0.08 + 0.88 * u)), 0.45) * (1 + 0.22 * Math.sin(9 * u + s * 6.3) * u + 0.12 * Math.sin(17 * u + s * 3)) ;

export function peony(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const w = wilt > 0.5;
  const id = f.id * 13;
  // guard petals
  ring(g, v, {
    n: 5, id, ringIdx: 0, phi0: 0.2, lift: -0.02, r0: 0.07, a0: lerp(0.2, 1.0, eb), curl: lerp(0.0, 0.55, eb),
    L: 0.52 * lerp(1.1, 1, eb), W: 0.5, cup: 0.7, shape: ruffle(0.3), glyph, ja: 0.1, jl: 0.1, jc: 0.2, jphi: 0.3, wilt,
    colourAt: (u, vv, j, k, h) => (w ? C.wilt : u < 0.2 ? C.peony2 : (u > 0.9 && Math.abs(vv) > 0.5) ? C.peony2 : C.peony),
  });
  // filling: crumpled rings, tighter and higher toward the centre
  const R = [
    [6, 0.00, 0.10, 0.45, 0.95, 0.2, 0.7, 0.46, 0.46],
    [7, 0.03, 0.09, 0.35, 0.80, 0.0, 0.6, 0.42, 0.46],
    [6, 0.06, 0.08, 0.25, 0.62, -0.2, 0.5, 0.38, 0.46],
    [5, 0.09, 0.065, 0.15, 0.44, -0.4, 0.3, 0.33, 0.46],
    [4, 0.12, 0.045, 0.10, 0.28, -0.5, 0.0, 0.28, 0.46],
    [3, 0.15, 0.025, 0.05, 0.14, -0.6, -0.3, 0.22, 0.5],
  ];
  R.forEach((r, ri) => {
    const [n, lift, r0, a0c, a0o, cc, co, L, W] = r;
    ring(g, v, {
      n, id, ringIdx: ri + 1, phi0: ri * GA, lift, r0, a0: lerp(a0c, a0o, eb), curl: lerp(cc, co, eb),
      L: L * lerp(1.1, 1, eb), W, cup: 0.9, shape: ruffle(ri * 0.7 + 1), glyph, ja: 0.3, jl: 0.25, jc: 0.8, jphi: 0.8,
      wilt: wilt * 0.8,
      colourAt: (u, vv, j, k, h) => {
        if (w) return C.wilt;
        if (ri >= 4 && u < 0.6) return C.peony3;
        if (u < 0.15) return C.peony3;
        if (u > 0.85 && h < 0.5) return C.peony2;
        if (Math.abs(vv) > 0.85 && u > 0.4 && h < 0.4) return C.peony2;
        return h > 0.8 ? C.peony2 : C.peony;
      },
    });
  });
}
