// anemone: shallow cup of rounded petals around a big dark knob and stamen halo.
import { put, localLine, petal, F, PI } from "../flowers.js";
import { smooth, lerp, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { dome } from "./_discs.js";

const shape = (u) => Math.pow(Math.sin(PI * (0.1 + 0.8 * u)), 0.4) * (1 - 0.15 * u);

export function anemone(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const wl = wilt > 0.5;
  const n = 6;
  for (let i = 0; i < n; i++) {
    const outer = i % 2 === 0;
    petal(g, v, {
      phi: (i / n) * 2 * PI + (outer ? 0 : 0.06),
      a0: lerp(0.06, outer ? 1.05 : 0.95, eb) + wilt * 0.6,
      curl: lerp(0.0, outer ? 0.55 : 0.45, eb) + wilt * 0.9,
      L: 0.42, W: 0.5, cup: 0.45, r0: 0.13, shape, glyph,
      colourAt: (u, vv) => {
        if (wl) return C.wilt;
        if (eb < 0.25 && u < 0.7) return C.bud;
        if (u < 0.22) return C.anemone2;
        return C.anemone;
      },
    });
  }
  // dark knob and stamen halo
  const k = lerp(0.55, 1, eb);
  const R = 0.12 * k;
  dome(g, v, R, 0.0, 0.09 * k, 2.0, (r01) => (wl ? C.wilt : C.anemone3), (r01, a, i, kk) => ((i + kk) % 2 ? 64 : 111));
  const ns = Math.ceil(34 * eb);
  for (let i = 0; i < ns; i++) {
    const h1 = hash3(f.id, i, 7), h2 = hash3(f.id, i, 8);
    const a = (i / 34) * 2 * PI + h1 * 0.2;
    const r1 = R * 0.9, r2 = 0.2 + 0.06 * h2;
    const y1 = 0.03, y2 = 0.045 + 0.04 * h1;
    localLine(g, v, r1 * Math.cos(a), y1, r1 * Math.sin(a), r2 * Math.cos(a), y2, r2 * Math.sin(a), wl ? C.wilt : C.anemone3);
    put(g, v, r2 * Math.cos(a), y2 + 0.01, r2 * Math.sin(a), 0, 1, 0, wl ? C.wilt : C.anemone3, 0, 111);
  }
}
