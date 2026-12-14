// hibiscus: five broad ruffled petals opening into a wide funnel, a dark eye
// at each petal base and the long staminal column sticking far out.
import { put, localLine } from "../flowers.js";
import { smooth, lerp, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { petal2, ss } from "./_tropical.js";

const PI = Math.PI;
const shape = (u) => {
  const tip = Math.pow(Math.sin(PI * (0.04 + 0.93 * Math.pow(u, 0.8))), 0.55);
  return tip * (0.2 + 0.8 * ss(0, 0.55, u));
};

export function hibiscus(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const wl = wilt > 0.5;
  const budCol = eb < 0.25;
  const L = lerp(0.4, 0.5, eb);
  for (let i = 0; i < 5; i++) {
    const ph = (i / 5) * 2 * PI;
    const id = f.id * 11 + i;
    const wph = hash3(f.id, i, 5) * 6.3;
    petal2(g, v, {
      phi: ph, a0: lerp(0.07, 1.2, eb) + wilt * 0.7,
      curl: lerp(0.0, 0.5, eb) + wilt * 1.4,
      L, W: lerp(0.5, 0.52, eb), cup: lerp(0.4, 0.3, eb), r0: 0.02,
      twist: lerp(0.35, 0.05, eb), asym: 0.12, tilt: lerp(0.5, 0.1, eb),
      shape, glyph, dens: 0.8,
      ruffle: (u, vv) => eb * 0.03 * ss(0.35, 1, u) * Math.sin(vv * 4.2 + wph + u * 2) * (1 - wilt * 0.5),
      colourAt: (u, vv) => {
        if (wl) return C.wilt;
        if (budCol) return u < 0.4 ? C.bud : C.hibiscus;
        const av = Math.abs(vv);
        // star-shaped eye with ragged rim, darker veins fanning out
        const eye = 0.42 * (1 - 0.6 * av * av) + 0.08 * Math.sin(vv * 9);
        if (u < eye * 0.7) return C.hibiscus2;
        if (u < eye && hash3(id, (u * 40) | 0, (vv * 9) | 0) < 0.6) return C.hibiscus2;
        if (u < 0.7 && av < 0.12 && u > 0.2) return C.hibiscus2;
        if (u > 0.9 && av > 0.7) return C.hibiscus;
        return C.hibiscus;
      },
      back: wl ? C.wilt : C.hibiscus,
    });
  }
  if (eb > 0.3) {
    const e = smooth((eb - 0.3) / 0.6);
    const len = 0.8 * e;
    const lean = 0.3 * e;
    const colC = wl ? C.wilt : C.hibiscus3;
    const pt = (t) => [lean * t * t * 0.9, len * t, lean * t * 0.4];
    let p0 = pt(0);
    const seg = 8;
    for (let k = 1; k <= seg; k++) {
      const p1 = pt(k / seg);
      localLine(g, v, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], colC);
      localLine(g, v, p0[0] + 0.012, p0[1], p0[2], p1[0] + 0.012, p1[1], p1[2], colC);
      localLine(g, v, p0[0], p0[1], p0[2] + 0.012, p1[0], p1[1], p1[2] + 0.012, colC);
      p0 = p1;
    }
    // anthers along the upper column
    for (let k = 0; k < 14; k++) {
      const t = 0.5 + 0.35 * (k / 14);
      const a = k * 2.4;
      const [x, y, z] = pt(t);
      const d = 0.04 + 0.015 * (k % 3);
      put(g, v, x + Math.cos(a) * d, y, z + Math.sin(a) * d, Math.cos(a), 0.3, Math.sin(a),
        wl ? C.wilt : C.anther, 0, 0);
    }
    // five stigma dots at the tip
    const [tx, ty, tz] = pt(1);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 2 * PI;
      const d = 0.035;
      put(g, v, tx + Math.cos(a) * d, ty + 0.02, tz + Math.sin(a) * d, Math.cos(a), 1, Math.sin(a),
        wl ? C.wilt : C.hibiscus2, 0, 0);
    }
    put(g, v, tx, ty + 0.03, tz, 0, 1, 0, wl ? C.wilt : C.hibiscus2, 0, 0);
  }
}
