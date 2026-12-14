// cosmos: eight broad, flat, toothed petals around a small yellow disc.
import { PI } from "../flowers.js";
import { smooth, lerp } from "../engine.js";
import { C } from "../palettes.js";
import { petalCut, dome } from "./_discs.js";

const shape = (u) => Math.pow(Math.sin(PI * (0.02 + 0.7 * Math.pow(u, 0.8))), 0.7) * 0.95 + 0.05 * u;
// three teeth at vv = 0, +-2/3; notches between
const tipLen = (vv) => 1 - 0.2 * (0.5 - 0.5 * Math.cos(3 * PI * vv));

export function cosmos(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const n = 8;
  const wl = wilt > 0.5;
  for (let i = 0; i < n; i++) {
    petalCut(g, v, {
      phi: (i / n) * 2 * PI + 0.2,
      a0: lerp(0.08, 1.5, eb) + wilt * 0.5 - (i % 2) * 0.03 * eb,
      curl: lerp(0.05, -0.08, eb) + wilt * 1.2,
      L: 0.4, W: 0.26, cup: 0.12, r0: 0.08,
      shape, glyph,
      cut: (u, vv) => u > tipLen(vv),
      colourAt: (u, vv) => {
        if (wl) return C.wilt;
        if (eb < 0.25 && u < 0.6) return C.bud;
        if (u < 0.2) return C.cosmos2;
        if (u > 0.8 && Math.abs(vv) < 0.1) return C.cosmos2;
        return C.cosmos;
      },
    });
  }
  const R = 0.1 * lerp(0.7, 1, eb);
  dome(g, v, R, 0.01, 0.05, 1.8, (r01, a, i, k) => (wl ? C.wilt : r01 > 0.7 ? C.cosmos3 : C.cosmos3),
    (r01, a, i, k) => ((i + k) % 3 === 0 ? 111 : 0));
}
