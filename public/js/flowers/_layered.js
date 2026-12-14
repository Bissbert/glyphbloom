// Helper for many-layered flowers (rose, peony, ranunculus): one ring of
// petals placed around the axis, optionally lifted along the axis.
import { petal, F, PI } from "../flowers.js";
import { hash3, lerp } from "../engine.js";

// o: n, id, ringIdx, phi0, lift, r0, a0, curl, L, W, cup, shape, glyph,
//    ja/jl/jc/jphi (hash jitter amounts), wilt,
//    colourAt(u, vv, j, k, h, i), back(u, vv, j, k, h, i) optional.
export function ring(g, v, o) {
  const sx = F.ox, sy = F.oy, sz = F.oz;
  const lift = (o.lift || 0) * F.s;
  F.ox = sx + F.ax * lift; F.oy = sy + F.ay * lift; F.oz = sz + F.az * lift;
  const wilt = o.wilt || 0;
  for (let i = 0; i < o.n; i++) {
    const h = hash3(o.id, o.ringIdx, i), h2 = hash3(o.id + 5, o.ringIdx, i);
    const phi = o.phi0 + (i / o.n) * 2 * PI + (h - 0.5) * (o.jphi || 0);
    const L = o.L * (1 + (h2 - 0.5) * (o.jl || 0));
    petal(g, v, {
      phi,
      a0: o.a0 + (h2 - 0.5) * (o.ja || 0) + wilt * 0.6,
      curl: o.curl + (h - 0.5) * (o.jc || 0) + wilt * 0.5,
      L, W: o.W, cup: o.cup, r0: o.r0, shape: o.shape, glyph: o.glyph,
      colourAt: (u, vv, j, k) => o.colourAt(u, vv, j, k, h, i),
      back: undefined,
    });
  }
  F.ox = sx; F.oy = sy; F.oz = sz;
}

export { lerp };
