// sunflower: big dark domed seed disc, two rows of narrow pointed petals.
import { put, petal, F, PI } from "../flowers.js";
import { smooth, lerp, hash3 } from "../engine.js";
import { C } from "../palettes.js";

const shape = (u) => Math.pow(Math.sin(PI * (0.12 + 0.6 * u)), 0.9) * (1 - 0.88 * Math.pow(u, 3)) ;
const GA = 2.399963;

export function sunflower(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const wl = wilt > 0.5;
  const R = 0.25 * lerp(0.8, 1, eb);
  // petals: back row (inner colour, longer) then front row, offset
  const rows = [[24, 0.30, C.sunflower2, 0.0, 0.0], [22, 0.28, C.sunflower, 0.5, 0.05]];
  rows.forEach(([n, L, col, off, da], ri) => {
    for (let i = 0; i < n; i++) {
      const h = hash3(f.id, ri * 40 + i, 5);
      petal(g, v, {
        phi: ((i + off) / n) * 2 * PI,
        a0: lerp(0.06, 1.42 - da - h * 0.1, eb) + wilt * 0.6,
        curl: lerp(0.05, 0.3, eb) + wilt * 1.4,
        L: L * lerp(0.7, 1, eb) * (0.92 + 0.16 * h), W: 0.2, cup: 0.5, r0: R * 0.85, shape, glyph,
        colourAt: (u, vv) => (wl ? C.wilt : eb < 0.2 ? C.leaf : u < 0.3 && ri === 0 ? C.sunflower3 : col),
      });
    }
  });
  // seed disc: phyllotaxis dots on a shallow dome
  const dens = 1.9;
  const N = Math.max(40, Math.ceil(PI * R * R * F.s * F.s * v.res * v.res * dens * 1.6));
  const hgt = 0.07;
  for (let i = 0; i < N; i++) {
    const r01 = Math.sqrt((i + 0.5) / N), a = i * GA, rr = r01 * R;
    const sl = 2 * hgt * r01 / R;
    const ring = (i % 13 === 0) || (i % 21 === 0);
    put(g, v, rr * Math.cos(a), 0.02 + hgt * (1 - r01 * r01 * 0.9), rr * Math.sin(a), sl * Math.cos(a), 1, sl * Math.sin(a),
      wl ? C.wilt : r01 > 0.88 ? C.sunflower2 : ring ? C.sunflower2 : C.sunflower3, 0,
      ring ? 111 : (i % 2 ? 35 : 64));
  }
}
