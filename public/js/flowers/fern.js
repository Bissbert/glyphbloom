// Fern frond: a rachis with paired narrow pinnae, uncurling from a fiddlehead.
import { put, localLine, F } from "../flowers.js";
import { smooth, lerp, clamp01, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { spine } from "./_green.js";

export function fern(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const w = wilt > 0.5;
  const N = 24;
  const len = 0.95;
  const arch = 0.7 + 0.5 * hash3(f.id, 2, 1);
  const coil = lerp(7.5, 0.5, eb);
  const sp = spine(f, len * lerp(0.6, 1, eb), arch * lerp(0.4, 1, eb), coil, wilt, N, 2);
  for (let i = 1; i <= N; i++) {
    localLine(g, v, sp[i - 1].x, sp[i - 1].y, sp[i - 1].z, sp[i].x, sp[i].y, sp[i].z, w ? C.wilt : C.fern3);
  }
  const pairs = 10;
  for (let p = 0; p < pairs; p++) {
    const t = 0.07 + 0.92 * p / (pairs - 1);
    const i = Math.min(N, Math.round(t * N));
    const q = sp[i];
    // pinnae unfurl: base first, tip last; tip stays tiny while coiled
    const grow = smooth(clamp01((eb * 1.3 - t * 0.9 + 0.1) / 0.3)) * lerp(0.35, 1, eb);
    if (grow <= 0.02) continue;
    const L = 0.36 * Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * (1 - t) ** 0.8 * 0.95)), 0.7) * (1 - 0.55 * t) * grow + 0.012;
    for (let side = -1; side <= 1; side += 2) {
      const h = hash3(f.id, p, 20 + side);
      // pinna direction: sideways in the frond plane, swept toward the tip, drooping with wilt
      const sweep = 1.15 - 0.3 * t + (h - 0.5) * 0.15;
      const cs = Math.cos(sweep), sn = Math.sin(sweep);
      const dp = 0.25 + wilt * 0.8;
      let dx = q.sx * side * sn + q.tx * cs, dy = q.sy * side * sn + q.ty * cs - dp * 0.5,
        dz = q.sz * side * sn + q.tz * cs;
      const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
      // blade width direction ~ frond-plane normal (q.b)
      const nu = Math.max(4, Math.ceil(L * F.s * v.res * 1.7));
      const Wd = 0.1 * L;
      g.tag = p * 2 + (side > 0 ? 1 : 0);
      for (let j = 0; j <= nu; j++) {
        const u = j / nu;
        const sag = -dp * 0.35 * u * u * L;
        const cx = q.x + dx * L * u, cy = q.y + dy * L * u + sag, cz = q.z + dz * L * u;
        const ww = Wd * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * Math.sqrt(u))), 0.9) * (1 - u * 0.5);
        const nk = Math.floor(ww * F.s * v.res * 1.5);
        for (let k = -nk; k <= nk; k++) {
          const o = nk ? (k / nk) * ww : 0;
          const col = w ? C.wilt : (k === 0 && j < nu * 0.8) ? C.fern2 : C.fern;
          put(g, v, cx + q.bx * o, cy + q.by * o, cz + q.bz * o, q.bx, q.by, q.bz, col, C.fern2, glyph,
            dx, dy, dz);
        }
      }
    }
  }
}
