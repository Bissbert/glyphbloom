// lavender: a slim grey-green stalk carrying tiers of tiny purple florets,
// the tiers packing closer toward a pointed tip. Opens from the bottom up.
import { put, localLine } from "../flowers.js";
import { hash3, smooth, lerp } from "../engine.js";
import { C } from "../palettes.js";
import { spine, openAt } from "./_spikes.js";

const FL = [58, 46, 44, 59, 39, 58]; // : . , ; ' :
const TAU = Math.PI * 2;

export function lavender(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const H = lerp(0.92, 1.12, eb);
  const P = spine(f, H, wilt, 0.34);
  const dead = wilt > 0.5;
  const stalkC = dead ? C.wilt : C.lavender3;
  // stalk
  const N = 14;
  let prev = P(0);
  for (let i = 1; i <= N; i++) {
    const p = P(i / N);
    localLine(g, v, prev[0], prev[1], prev[2], p[0], p[1], p[2], stalkC);
    prev = p;
  }
  // tiers from t=0.34 to 0.98, spacing shrinks toward the top
  const T = 8;
  const res = v.res * (v.scale ? 1 : 1);
  for (let i = 0; i < T; i++) {
    const q = i / (T - 1); // 0 bottom .. 1 top
    const t = 0.3 + 0.68 * (1 - Math.pow(1 - q, 1.5));
    const o = openAt(eb, q, 0.5);
    const c = P(t);
    const taper = 1 - 0.78 * Math.pow(q, 1.3);          // slim, pointed
    const rad = (0.04 + 0.07 * o) * (0.4 + 0.6 * taper) * (1 + (hash3(f.id, i, 5) - 0.5) * 0.25);
    const nflo = Math.max(3, Math.round(4 + 4.5 * taper));
    const ph0 = hash3(f.id, i, 6) * TAU;
    const tiers = Math.max(1, Math.round(3 * taper * 0.9));
    for (let m = 0; m < nflo; m++) {
      const ph = ph0 + (m / nflo) * TAU + (hash3(f.id, i, 10 + m) - 0.5) * 0.5;
      const cp = Math.cos(ph), sp = Math.sin(ph);
      const dy = (hash3(f.id, i, 30 + m) - 0.5) * 0.05 * (0.5 + taper);
      const sag = wilt * 0.03;
      const r1 = rad * (0.9 + 0.2 * hash3(f.id, i, 50 + m));
      // calyx (darker, grey-green-purple), sits close to the stalk
      const rc = r1 * 0.45;
      put(g, v, c[0] + cp * rc, c[1] + dy - sag, c[2] + sp * rc, cp, 0.2, sp,
        dead ? C.wilt : o < 0.15 ? C.lavender3 : C.lavender2, 0, FL[(m + i) % 5]);
      if (o > 0.12) {
        // corolla: two or three points outwards, lighter at the tip
        const gl = glyph && hash3(f.id, i, 70 + m) < 0.7 ? glyph : FL[(m * 2 + i) % 6];
        put(g, v, c[0] + cp * r1, c[1] + dy + 0.012 - sag, c[2] + sp * r1, cp, 0.4, sp,
          dead ? C.wilt : C.lavender, 0, gl);
        if (o > 0.45 && taper > 0.3) {
          const gl2 = glyph && hash3(f.id, i, 80 + m) < 0.5 ? glyph : FL[(m + 3) % 6];
          put(g, v, c[0] + cp * r1 * 0.72 - sp * 0.012, c[1] + dy - 0.014 - sag, c[2] + sp * r1 * 0.72 + cp * 0.012,
            cp, 0.4, sp, dead ? C.wilt : C.lavender, 0, gl2);
        }
      }
    }
    // a bunch of florets between tiers fills the spike
    if (false) {
      const t2 = t + (0.34 + 0.64 * (1 - Math.pow(1 - (i + 1) / (T - 1), 1.55)) - t) * 0.5;
      const c2 = P(t2), r2 = rad * 0.75;
      for (let m = 0; m < 3; m++) {
        const ph = ph0 + 1 + m * 2.1;
        put(g, v, c2[0] + Math.cos(ph) * r2, c2[1], c2[2] + Math.sin(ph) * r2, Math.cos(ph), 0.3, Math.sin(ph),
          dead ? C.wilt : C.lavender, 0, glyph && m === 0 ? glyph : FL[(m + i) % 5]);
      }
    }
  }
  // pointed tip bud
  const tp = P(1), tp2 = P(0.93);
  localLine(g, v, tp2[0], tp2[1], tp2[2], tp[0], tp[1] + 0.03, tp[2], dead ? C.wilt : C.lavender2);
  put(g, v, tp[0], tp[1] + 0.04, tp[2], 0, 1, 0, dead ? C.wilt : C.lavender, 0, 39);
}
