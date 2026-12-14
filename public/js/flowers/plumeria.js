// plumeria (frangipani): five thick, rounded, waxy petals in a pinwheel,
// each overlapping the next, with a yellow throat and a narrow base tube.
import { put } from "../flowers.js";
import { smooth, lerp, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { petal2, tube, ss } from "./_tropical.js";

const PI = Math.PI;
// obovate paddle: narrow at the base, widest past the middle, rounded tip
const shape = (u) => {
  const tip = Math.pow(Math.sin(PI * (0.03 + 0.94 * Math.pow(u, 0.75))), 0.5);
  return tip * (0.25 + 0.75 * ss(0, 0.5, u));
};

export function plumeria(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const wl = wilt > 0.5;
  const budCol = eb < 0.25;
  const L = lerp(0.42, 0.56, eb);
  // base tube
  tube(g, v, -0.1, 0.02, 0.032, (t) => (wl ? C.wilt : budCol ? C.bud : t > 0.6 ? C.plumeria2 : C.plumeria), 0, 0.045);
  for (let i = 0; i < 5; i++) {
    const id = f.id * 13 + i;
    petal2(g, v, {
      phi: (i / 5) * 2 * PI,
      a0: lerp(0.06, 1.15, eb) + wilt * 0.8,
      curl: lerp(0.0, 0.35, eb) + wilt * 1.2,
      L, W: lerp(0.5, 0.4, eb), cup: lerp(0.2, 0.35, eb), r0: 0.03, y0: 0.01,
      // pinwheel: the petal sweeps sideways, wide on its leading edge and
      // rolled so that edge sits above the next petal
      twist: lerp(0.5, 0.3, eb), asym: lerp(0.25, 0.45, eb), tilt: lerp(-0.6, -0.5, eb),
      shape, glyph,
      colourAt: (u, vv, j, k) => {
        if (wl) return C.wilt;
        if (budCol) return u < 0.45 ? C.bud : C.plumeria;
        // yellow throat that fades out along the petal, strongest at the
        // petal's centre line; the faded zone is dithered
        const av = Math.abs(vv);
        const reach = 0.62 * (1 - 0.5 * av);
        if (u < reach * 0.5) return C.plumeria2;
        if (u < reach && hash3(id, j, k) < 1 - (u - reach * 0.5) / (reach * 0.5)) return C.plumeria2;
        return C.plumeria;
      },
      back: wl ? C.wilt : C.plumeria,
    });
  }
  // little centre in the throat
  if (eb > 0.3) {
    const e = smooth((eb - 0.3) / 0.5);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 2 * PI + 0.3;
      put(g, v, Math.cos(a) * 0.035 * e, 0.035, Math.sin(a) * 0.035 * e, 0, 1, 0, wl ? C.wilt : C.plumeria3, 0, 0);
    }
    put(g, v, 0, 0.04, 0, 0, 1, 0, wl ? C.wilt : C.plumeria3, 0, 0);
  }
}
