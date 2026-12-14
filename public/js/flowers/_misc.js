// Helper shared by calla, orchid and hydrangea: a parametric surface patch.
import { put, F } from "../flowers.js";

const P0 = [0, 0, 0], P1 = [0, 0, 0], P2 = [0, 0, 0];

// o.pos(u, w, out): fills out=[x,y,z] (local) for u in 0..1, w in -1..1.
// o.lu, o.lw: approximate local size along u and across w (sets density).
// o.col(u, w, j, k): colour. o.ref(x, y, z, out): optional reference
// direction used to orient the normal (towards the viewer-facing side).
// o.flip: reverse the normal.
export function patch(g, v, o) {
  const nu = Math.max(4, Math.ceil(o.lu * F.s * v.res * (o.dens || 1.7)));
  const nv = Math.max(2, Math.ceil(o.lw * F.s * v.res * (o.dens || 1.7)));
  const e = 0.01;
  const ref = [0, 0, 0];
  for (let j = 0; j <= nu; j++) {
    const u = j / nu;
    g.tag = j;
    for (let k = 0; k <= nv; k++) {
      const w = (k / nv) * 2 - 1;
      o.pos(u, w, P0);
      o.pos(Math.min(1, u + e) - (u + e > 1 ? e : 0) + (u + e > 1 ? 0 : 0), w, P1);
      o.pos(u, Math.min(1, w + 2 * e) - (w + 2 * e > 1 ? 2 * e : 0), P2);
      let tx = P1[0] - P0[0], ty = P1[1] - P0[1], tz = P1[2] - P0[2];
      let sx = P2[0] - P0[0], sy = P2[1] - P0[1], sz = P2[2] - P0[2];
      if (u + e > 1) { tx = -tx; ty = -ty; tz = -tz; }
      if (w + 2 * e > 1) { sx = -sx; sy = -sy; sz = -sz; }
      let nx = ty * sz - tz * sy, ny = tz * sx - tx * sz, nz = tx * sy - ty * sx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      let sign = o.flip ? -1 : 1;
      if (o.ref) {
        o.ref(P0[0], P0[1], P0[2], ref);
        sign = nx * ref[0] + ny * ref[1] + nz * ref[2] < 0 ? -1 : 1;
      }
      const c = o.col(u, w, j, k);
      put(g, v, P0[0], P0[1], P0[2], nx * sign, ny * sign, nz * sign, c, o.back || c, o.glyph || 0, tx, ty, tz);
    }
  }
}
