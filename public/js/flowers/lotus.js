// lotus: pointed boat-shaped petals in three rings opening like a bowl, seed pod in the middle.
import { put, petal, F, PI } from "../flowers.js";
import { smooth, lerp, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { dome } from "./_discs.js";

const shape = (u) => Math.pow(Math.sin(PI * (0.04 + 0.62 * Math.pow(u, 0.9))), 1.0) * (1 - 0.2 * u);

export function lotus(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const wl = wilt > 0.5;
  // ring: count, phase, open angle, curl, length, width
  const rings = [
    [7, 0.0, 1.15, -0.6, 0.46, 0.36],
    [6, 0.4, 0.78, -0.5, 0.44, 0.36],
    [5, 0.15, 0.42, -0.35, 0.38, 0.36],
  ];
  rings.forEach(([n, ph, a0, curl, L, W], ri) => {
    for (let i = 0; i < n; i++) {
      const h = hash3(f.id, ri * 10 + i, 3);
      petal(g, v, {
        phi: ((i + ph) / n) * 2 * PI + (h - 0.5) * 0.1,
        a0: lerp(0.07, a0, eb) + wilt * 0.7,
        curl: lerp(0.0, curl, eb) + wilt * 1.2,
        L: L * (0.55 + 0.45 * eb) * (0.95 + 0.1 * h), W, cup: 0.7, r0: 0.05, shape, glyph,
        back: wl ? C.wilt : undefined,
        colourAt: (u, vv) => {
          if (wl) return C.wilt;
          if (eb < 0.25 && u < 0.5) return C.bud;
          if (u > 0.68 || (u > 0.5 && Math.abs(vv) > 0.75)) return C.lotus2;
          return C.lotus;
        },
      });
    }
  });
  // flat-topped seed pod
  const k = lerp(0.6, 1, eb);
  const R = 0.11 * k, top = 0.2 * k;
  const nr = Math.max(3, Math.ceil(R * F.s * v.res * 1.5));
  for (let i = 0; i <= nr; i++) {
    const r01 = i / nr, rr = r01 * R;
    const na = Math.max(1, Math.ceil(2 * PI * rr * F.s * v.res * 1.5));
    for (let kk = 0; kk < na; kk++) {
      const a = (kk / na) * 2 * PI + i * 0.7;
      const dot = (i + kk) % 3 === 0 && r01 > 0.15 && r01 < 0.85;
      put(g, v, rr * Math.cos(a), top, rr * Math.sin(a), 0, 1, 0, wl ? C.wilt : dot ? C.lotus2 : C.lotus3, 0, dot ? 111 : 0);
    }
  }
  // pod sides (cone) so it reads from the side
  const ny = Math.max(3, Math.ceil(top * F.s * v.res * 1.5));
  for (let j = 0; j <= ny; j++) {
    const t = j / ny, rr = R * (0.5 + 0.5 * t);
    const na = Math.max(6, Math.ceil(2 * PI * rr * F.s * v.res * 1.5));
    for (let kk = 0; kk < na; kk++) {
      const a = (kk / na) * 2 * PI + j * 0.5;
      put(g, v, rr * Math.cos(a), top * t, rr * Math.sin(a), Math.cos(a), 0.3, Math.sin(a), wl ? C.wilt : C.lotus3, 0, 0);
    }
  }
}
