// rose: tight spiral bud of curled inner petals, looser rings around it, outer
// petals open and roll their edges back.
import { PI } from "../flowers.js";
import { smooth, lerp } from "../engine.js";
import { C } from "../palettes.js";
import { petal, F } from "../flowers.js";
import { ring } from "./_layered.js";

const GA = 2.399963; // golden angle
const shp = (u) => Math.pow(Math.sin(PI * (0.08 + 0.9 * u)), 0.55);
const shpOuter = (u) => Math.pow(Math.sin(PI * (0.06 + 0.92 * u)), 0.45) * (1 + 0.15 * u);

export function rose(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const w = wilt > 0.5;
  const id = f.id * 11;
  // [n, lift, r0, a0 closed, a0 open, curl closed, curl open, L, W, cup]
  const R = [
    [3, 0.14, 0.015, 0.04, 0.05, -0.5, -0.7, 0.24, 0.28, 0.9],
    [3, 0.11, 0.030, 0.10, 0.12, -0.6, -0.55, 0.29, 0.28, 0.8],
    [4, 0.08, 0.045, 0.16, 0.24, -0.8, -0.3, 0.34, 0.30, 0.8],
    [5, 0.045, 0.060, 0.22, 0.42, -1.0, 0.0, 0.39, 0.30, 0.8],
    [5, 0.015, 0.075, 0.28, 0.66, -1.2, 0.5, 0.44, 0.32, 0.7],
    [6, -0.01, 0.090, 0.32, 0.88, -1.4, 1.0, 0.50, 0.34, 0.6],
  ];
  // calyx
  if (!w && eb < 0.9) {
    for (let i = 0; i < 5; i++) {
      petal(g, v, {
        phi: (i / 5) * 2 * PI + 0.3, a0: lerp(2.5, 2.2, eb) + 0.0, curl: 0.5, L: 0.22, W: 0.12, cup: 0.2, r0: 0.05,
        shape: (u) => Math.sin(PI * (0.05 + 0.9 * u)) * (1 - 0.5 * u), glyph,
        colourAt: () => C.leaf,
      });
    }
  }
  R.forEach((r, ri) => {
    const [n, lift, r0, a0c, a0o, cc, co, L, W, cup] = r;
    const er = smooth((bloom - (0.5 - 0.08 * ri)) / 0.8);
    const outer = ri >= 3;
    const rolled = ri >= 4;
    ring(g, v, {
      n, id, ringIdx: ri, phi0: ri * GA, lift, r0, a0: lerp(a0c, a0o, er), curl: lerp(cc, co, er),
      L: L * lerp(ri >= 3 ? 1.0 : 0.95, 1, eb), W: W * lerp(0.75, 1, eb), cup: cup * (1 - 0.25 * eb), shape: outer ? shpOuter : shp, glyph,
      ja: 0.1 + 0.06 * ri, jl: 0.08, jc: 0.2, jphi: 0.4, wilt: wilt * (0.3 + 0.1 * ri),
      colourAt: (u, vv, j, k, h) => {
        if (w) return C.wilt;
        if (ri <= 1) return C.rose3;
        if (ri === 2) return u < 0.6 ? C.rose3 : C.rose2;
        // rolled edge: bright rim near the tip, darker base
        if (rolled && u > 0.82 + 0.1 * (1 - eb) && Math.abs(vv) < 0.95) return C.rose2;
        if (rolled && u > 0.7 && Math.abs(vv) > 0.8) return C.rose2;
        if (u < 0.3) return ri === 3 ? C.rose3 : C.rose2;
        if (h < 0.1 && u > 0.5) return C.rose2;
        return C.rose;
      },
    });
  });
}
