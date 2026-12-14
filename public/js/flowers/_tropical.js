// Shared helpers for hibiscus, plumeria and poppy: a petal with ruffles,
// pinwheel twist, one-sided width and roll, plus a tilt ("nod") of the whole
// head about its base.
import { put } from "../flowers.js";
import { F } from "../flowers.js";
import { smooth } from "../engine.js";

const PI = Math.PI;
export const ss = (a, b, x) => smooth((x - a) / (b - a));

// o: phi, a0, curl, L, W, cup, r0, shape, colourAt, back, glyph,
//    twist (sideways drift of the tip), asym (-1..1: one side wider),
//    tilt (roll: one edge rises), ruffle(u, vv) -> displacement along the
//    inner normal (in units), nod (head tilt angle about z).
export function petal2(g, v, o) {
  const { phi, a0, curl, L, W, cup, r0, shape, glyph } = o;
  const twist = o.twist || 0, asym = o.asym || 0, tilt = o.tilt || 0;
  const ruffle = o.ruffle, nod = o.nod || 0;
  const cn = Math.cos(nod), sn = Math.sin(nod);
  const cp = Math.cos(phi), sp = Math.sin(phi);
  const d = o.dens || 1;
  const nu = Math.max(6, Math.ceil(L * F.s * v.res * 1.7 * d));
  const nv = Math.max(3, Math.ceil(W * L * F.s * v.res * 3.4 * d));
  let r = r0, y = o.y0 || 0;
  const du = 1 / nu;
  const eu = 0.02, ev = 0.04;
  for (let j = 0; j <= nu; j++) {
    g.tag = j;
    const u = j * du;
    const al = a0 + curl * u * u;
    const sa = Math.sin(al), ca = Math.cos(al);
    if (j > 0) { r += sa * du * L; y += ca * du * L; }
    const w = W * L * shape(u);
    const Nr = -ca, Ny = sa;
    const sh = twist * u * u * L;
    for (let k = 0; k <= nv; k++) {
      const vv = (k / nv) * 2 - 1;
      const off = vv * w * (vv > 0 ? 1 + asym : 1 - asym);
      const lift = cup * vv * vv * w;
      let rf = 0, gl = 0, gu = 0;
      if (ruffle) {
        rf = ruffle(u, vv);
        gl = (ruffle(u, vv + ev) - ruffle(u, vv - ev)) / (2 * ev * w + 1e-6);
        gu = (ruffle(u + eu, vv) - ruffle(u - eu, vv)) / (2 * eu * L);
      }
      const pr = r + Nr * (lift + rf), py = y + Ny * (lift + rf) + tilt * off;
      const lat = off + sh;
      let lx = pr * cp - lat * sp, lz = pr * sp + lat * cp;
      const slope = 2 * cup * vv * (vv > 0 ? 1 + asym : 1 - asym) - gl;
      const nr = Nr - gu * sa, ny = Ny - gu * ca;
      let nx = nr * cp + slope * sp, nz = nr * sp - slope * cp, ny2 = ny - tilt * 0.5;
      let tx = sa * cp, ty = ca, tz = sa * sp;
      let yy = py;
      if (nod) {
        const rot = (x, yv) => [x * cn - yv * sn, x * sn + yv * cn];
        [lx, yy] = rot(lx, py);
        [nx, ny2] = rot(nx, ny2);
        [tx, ty] = rot(tx, ty);
      }
      const col = o.colourAt(u, vv, j, k);
      put(g, v, lx, yy, lz, nx, ny2, nz, col, o.back || col, glyph, tx, ty, tz);
    }
  }
}

// Tube / cylinder along y from y0 to y1, radius r (r1 optional taper).
export function tube(g, v, y0, y1, r, colourAt, glyph = 0, r1 = r, nod = 0) {
  const n = Math.max(3, Math.ceil(Math.abs(y1 - y0) * F.s * v.res * 1.6));
  const na = Math.max(5, Math.ceil(2 * PI * r * F.s * v.res * 1.6));
  const cn = Math.cos(nod), sn = Math.sin(nod);
  for (let j = 0; j <= n; j++) {
    const t = j / n, y = y0 + (y1 - y0) * t, rr = r + (r1 - r) * t;
    for (let k = 0; k < na; k++) {
      const a = (k / na) * 2 * PI;
      const x = rr * Math.cos(a), z = rr * Math.sin(a);
      put(g, v, x * cn - y * sn, x * sn + y * cn, z, Math.cos(a) * cn, Math.cos(a) * sn, Math.sin(a),
        colourAt(t, k / na), 0, glyph);
    }
  }
}
