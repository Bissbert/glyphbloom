// ranunculus: round, flat-ish rosette of many thin cupped petals in
// concentric rings that shrink towards a small green centre.
import { PI } from "../flowers.js";
import { smooth, lerp } from "../engine.js";
import { C } from "../palettes.js";
import { ring } from "./_layered.js";
import { put } from "../flowers.js";

const GA = 2.399963;
const shp = (u) => Math.pow(Math.sin(PI * (0.1 + 0.85 * u)), 0.4);

export function ranunculus(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const w = wilt > 0.5;
  const id = f.id * 17;
  const N = 6;
  for (let ri = 0; ri < N; ri++) {
    const t = ri / (N - 1); // 0 outer .. 1 inner
    const n = Math.round(lerp(11, 4, t));
    const L = lerp(0.40, 0.14, t);
    const openA = lerp(1.35, 0.25, Math.pow(t, 0.8));
    const closedA = lerp(0.35, 0.08, t);
    ring(g, v, {
      n, id, ringIdx: ri, phi0: ri * GA, lift: lerp(-0.02, 0.1, t * t), r0: lerp(0.09, 0.05, t),
      a0: lerp(closedA, openA, eb), curl: lerp(0.0, 0.6, eb) * (1 - t * 0.6),
      L: L * lerp(1.1, 1, eb), W: lerp(0.5, 0.65, t), cup: 1.0, shape: shp, glyph,
      ja: 0.06, jl: 0.06, jc: 0.1, jphi: 0.2, wilt: wilt * (1 - t),
      colourAt: (u, vv, j, k, h) => {
        if (w) return C.wilt;
        if (u > 0.82 || Math.abs(vv) > 0.88) return ri % 2 ? C.ranunculus : C.ranunculus2;
        if (u < 0.25) return C.ranunculus2;
        return ri % 2 ? C.ranunculus2 : C.ranunculus;
      },
    });
  }
  // small green centre
  if (!w) {
    const rc = 0.05;
    const n = Math.max(6, Math.ceil(rc * 60 * v.res * 0.8));
    for (let i = 0; i < n; i++) {
      const a = i * GA, r = rc * Math.sqrt((i + 0.5) / n);
      put(g, v, Math.cos(a) * r, 0.2 + 0.03 * (1 - r / rc), Math.sin(a) * r, 0, 1, 0, C.ranunculus3, C.ranunculus3, 0);
    }
  }
}
