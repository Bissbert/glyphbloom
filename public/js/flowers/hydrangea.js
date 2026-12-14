// Hydrangea: a big dome of many small four-petal florets (little crosses).
import { put, F, PI } from "../flowers.js";
import { smooth, lerp, clamp01, hash3 } from "../engine.js";
import { C } from "../palettes.js";

const N = 72;
const GA = PI * (3 - Math.sqrt(5));
const POS = [];
for (let i = 0; i < N; i++) {
  // fibonacci cap: polar angle 0..~100 deg
  const t = (i + 0.5) / N;
  const cosT = 1 - t * 1.17;
  const th = Math.acos(cosT);
  const ph = i * GA;
  POS.push([Math.sin(th) * Math.cos(ph), cosT, Math.sin(th) * Math.sin(ph), th]);
}

export function hydrangea(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const R = lerp(0.3, 0.5, eb);
  const cy = 0.02 + 0.5 * 0.0;
  const wc = (c) => (wilt > 0.5 ? C.wilt : c);
  for (let i = 0; i < N; i++) {
    const [ux, uy, uz, th] = POS[i];
    const h1 = hash3(f.id, i, 1), h2 = hash3(f.id, i, 2), h3 = hash3(f.id, i, 3);
    // florets open in a wave from the rim to the crown, with jitter
    const start = 0.7 * (th / 1.8) * 0 + h1 * 0.55;
    const gr = clamp01((eb * 1.35 - start) / 0.5);
    const rr = R * (1 + 0.04 * (h2 - 0.5));
    const px = ux * rr, py = uy * rr + cy, pz = uz * rr;
    if (gr < 0.3) {
      // green bud
      put(g, v, px, py, pz, ux, uy, uz, wc(C.bud), 0, 0);
      if (gr > 0.05) put(g, v, px + ux * 0.02, py + uy * 0.02, pz + uz * 0.02, ux, uy, uz, wc(C.bud), 0, 0);
      continue;
    }
    // tangent frame
    let rx = 0, ry = 1, rz = 0;
    if (Math.abs(uy) > 0.9) { rx = 1; ry = 0; }
    let t1x = ry * uz - rz * uy, t1y = rz * ux - rx * uz, t1z = rx * uy - ry * ux;
    let l = Math.hypot(t1x, t1y, t1z) || 1; t1x /= l; t1y /= l; t1z /= l;
    const t2x = uy * t1z - uz * t1y, t2y = uz * t1x - ux * t1z, t2z = ux * t1y - uy * t1x;
    const psi = h3 * PI * 0.5;
    const size = lerp(0.3, 1, (gr - 0.3) / 0.7) * (1 - 0.35 * wilt);
    const arm = 0.072 * size;           // petal length from the centre
    const wid = 0.021 * size;           // petal half width
    const col = wilt > 0.5 ? C.wilt : h2 < 0.48 ? C.hydrangea2 : C.hydrangea;
    const colB = wilt > 0.5 ? C.wilt : (h2 < 0.48 ? C.hydrangea : C.hydrangea2);
    const nu = Math.max(2, Math.ceil(arm * F.s * v.res * 1.6));
    const nw = Math.max(1, Math.ceil(wid * 2 * F.s * v.res * 1.4));
    for (let kk = 0; kk < 4; kk++) {
      const a = psi + (kk * PI) / 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const dx = t1x * ca + t2x * sa, dy = t1y * ca + t2y * sa, dz = t1z * ca + t2z * sa;
      // perpendicular in the tangent plane
      const qx = -t1x * sa + t2x * ca, qy = -t1y * sa + t2y * ca, qz = -t1z * sa + t2z * ca;
      for (let j = 1; j <= nu; j++) {
        const u = j / nu;
        const hw = wid * Math.pow(Math.sin(PI * (0.1 + 0.8 * u)), 0.6);
        const lift = 0.012 * (1 - u) * size;
        for (let k = 0; k <= nw; k++) {
          const w = nw ? (k / nw) * 2 - 1 : 0;
          const d = u * arm, o = w * hw;
          const c = u > 0.8 && Math.abs(w) < 0.5 ? colB : col;
          put(g, v, px + dx * d + qx * o + ux * lift, py + dy * d + qy * o + uy * lift, pz + dz * d + qz * o + uz * lift,
            ux + dx * 0.25 * u, uy + dy * 0.25 * u, uz + dz * 0.25 * u, c, c, glyph);
        }
      }
    }
    // tiny centre
    put(g, v, px + ux * 0.015, py + uy * 0.015, pz + uz * 0.015, ux, uy, uz, wc(C.hydrangea3), 0, 0);
  }
}
