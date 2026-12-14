// Silver-dollar eucalyptus: a thin arching stem with round coin leaves in opposite pairs.
import { put, localLine } from "../flowers.js";
import { smooth, lerp, clamp01, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { spine } from "./_green.js";

export function eucalyptus(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const w = wilt > 0.5;
  const N = 14;
  const len = 0.85;
  const sp = spine(f, len, 0.9 + 0.5 * hash3(f.id, 1, 1), 0, wilt, N, 1);
  // stem grows with bloom
  const vis = lerp(0.35, 1, eb);
  for (let i = 1; i <= N; i++) {
    const a = sp[i - 1], b = sp[i];
    if (a.u > vis) break;
    localLine(g, v, a.x, a.y, a.z, b.x, b.y, b.z, w ? C.wilt : C.eucalyptus3);
  }
  const pairs = 5;
  for (let p = 0; p < pairs; p++) {
    const t = 0.12 + 0.86 * (p / (pairs - 1));
    // appear base to tip
    const grow = smooth(clamp01((eb * 1.25 - t * 1.0) / 0.25));
    if (grow <= 0) continue;
    const i = Math.min(N, Math.round(t * N));
    const q = sp[i];
    const R = (0.19 - 0.11 * t) * grow;
    for (let side = -1; side <= 1; side += 2) {
      const h1 = hash3(f.id, p, 5 + side), h2 = hash3(f.id, p, 9 + side);
      // petiole direction: sideways and a bit forward, alternating pair rotation
      const rot = p * 0.9 + (h1 - 0.5) * 0.5;
      const cr = Math.cos(rot), sr = Math.sin(rot);
      // side axes: q.s (out of bend plane) and q.b (in plane)
      const ox = (q.sx * cr + q.bx * sr) * side, oy = (q.sy * cr + q.by * sr) * side, oz = (q.sz * cr + q.bz * sr) * side;
      const pl = R * 1.25 + 0.05;
      const dwn = wilt * 0.5;
      const cx = q.x + (ox * 0.9 + q.tx * 0.35) * pl, cy = q.y + (oy * 0.9 + q.ty * 0.35) * pl - dwn * pl,
        cz = q.z + (oz * 0.9 + q.tz * 0.35) * pl;
      localLine(g, v, q.x, q.y, q.z, cx, cy, cz, w ? C.wilt : C.eucalyptus3);
      // disc normal: varies, tilted away from the stem direction
      let nx = ox * (0.3 + h2) + q.tx * (h1 - 0.5) * 1.5 + q.bx * (h2 - 0.5) * 1.6,
        ny = oy * (0.3 + h2) + q.ty * (h1 - 0.5) * 1.5 + q.by * (h2 - 0.5) * 1.6 + 0.2,
        nz = oz * (0.3 + h2) + q.tz * (h1 - 0.5) * 1.5 + q.bz * (h2 - 0.5) * 1.6;
      // let some leaves face the viewer (+z) so they read as circles
      if (h1 > 0.45) { nx *= 0.4; ny *= 0.4; nz = nz * 0.4 + 1; }
      let nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      // disc basis
      let ux = ny, uy = -nx, uz = 0;
      let ul = Math.hypot(ux, uy, uz);
      if (ul < 0.05) { ux = 0; uy = nz; uz = -ny; ul = Math.hypot(ux, uy, uz) || 1; }
      ux /= ul; uy /= ul; uz /= ul;
      const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux;
      const rows = Math.max(2, Math.ceil(R * F_S() * v.res * 1.8));
      g.tag = p * 2 + (side > 0 ? 1 : 0);
      for (let a = 0; a <= rows; a++) {
        const rr = (a / rows) * R;
        const na = a === 0 ? 1 : Math.max(5, Math.ceil(6.28 * rr * F_S() * v.res * 1.8));
        for (let k = 0; k < na; k++) {
          const ang = (k / na) * 6.2832 + h1 * 6;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const edge = a >= rows - 0 && rows > 1;
          const col = w ? C.wilt : (edge || rr > R * 0.88) ? C.eucalyptus2 : C.eucalyptus;
          const dome = 0.25 * (1 - (rr / R) ** 2) * R;
          put(g, v, cx + (ux * ca + wx * sa) * rr + nx * dome, cy + (uy * ca + wy * sa) * rr + ny * dome,
            cz + (uz * ca + wz * sa) * rr + nz * dome, nx, ny, nz, col, C.eucalyptus2, glyph);
        }
      }
    }
  }
  // terminal leaf bud
  if (eb > 0.1) {
    const q = sp[Math.round(Math.min(1, vis) * N)];
    put(g, v, q.x, q.y, q.z, 0, 1, 0, w ? C.wilt : C.eucalyptus, 0, glyph);
  }
}
import { F } from "../flowers.js";
function F_S() { return F.s; }
