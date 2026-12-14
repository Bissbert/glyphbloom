// Shared helpers for disc-centred flowers: cut-out petals and domed discs.
import { put, F, PI } from "../flowers.js";

// Like petal() in flowers.js, but o.cut(u, vv) -> true skips a sample
// (used for notched or toothed petal tips).
export function petalCut(g, v, o) {
  const { phi, a0, curl, L, W, cup, r0, shape, glyph } = o;
  const cp = Math.cos(phi), sp = Math.sin(phi);
  const nu = Math.max(6, Math.ceil(L * F.s * v.res * 1.7));
  const nv = Math.max(3, Math.ceil(W * L * F.s * v.res * 3.4));
  let r = r0, y = 0;
  const du = 1 / nu;
  for (let j = 0; j <= nu; j++) {
    g.tag = j;
    const u = j * du;
    const al = a0 + curl * u * u;
    const sa = Math.sin(al), ca = Math.cos(al);
    if (j > 0) { r += sa * du * L; y += ca * du * L; }
    const w = W * L * shape(u);
    const Nr = -ca, Ny = sa;
    for (let k = 0; k <= nv; k++) {
      const vv = (k / nv) * 2 - 1;
      if (o.cut && o.cut(u, vv)) continue;
      const off = vv * w;
      const lift = cup * vv * vv * w;
      const pr = r + Nr * lift, py = y + Ny * lift;
      const lx = pr * cp - off * sp, lz = pr * sp + off * cp;
      const slope = 2 * cup * vv;
      const nx = Nr * cp + slope * sp, nz = Nr * sp - slope * cp;
      put(g, v, lx, py, lz, nx, Ny, nz, o.colourAt(u, vv, j, k), o.back || o.colourAt(u, vv, j, k), glyph, sa * cp, ca, sa * sp);
    }
  }
}

// Domed disc of radius R at height y0, dome height h. Concentric rings;
// colourAt(r01, a, i, k) -> colour, glyphAt optional (r01, a, i, k) -> code.
export function dome(g, v, R, y0, h, dens, colourAt, glyphAt) {
  const nr = Math.max(3, Math.ceil(R * F.s * v.res * dens));
  for (let i = 0; i <= nr; i++) {
    const r01 = i / nr, rr = r01 * R;
    const na = Math.max(1, Math.ceil(2 * PI * rr * F.s * v.res * dens));
    for (let k = 0; k < na; k++) {
      const a = (k / na) * 2 * PI + i * 0.7;
      const sl = 2 * h * r01 / R;
      put(g, v, rr * Math.cos(a), y0 + h * (1 - r01 * r01), rr * Math.sin(a), sl * Math.cos(a), 1, sl * Math.sin(a),
        colourAt(r01, a, i, k), 0, glyphAt ? glyphAt(r01, a, i, k) : 0);
    }
  }
}
