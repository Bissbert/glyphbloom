// Moth orchid: flat, strongly asymmetric face. Dorsal sepal on top, two
// lateral sepals below, two big round wings, and a small dark lip with a
// column above it. Faces along local +y; "up" of the face is local +z.
import { put, F, PI } from "../flowers.js";
import { smooth, lerp, clamp01, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { patch } from "./_misc.js";

const ovate = (u) => Math.pow(Math.sin(PI * (0.04 + 0.92 * u)), 0.6);
const round = (u) => Math.pow(Math.sin(PI * (0.02 + 0.9 * u)), 0.5) * (0.35 + 0.65 * Math.min(1, u * 2.2));

export function orchid(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const alpha = lerp(1.35, 0.0, eb) + wilt * 0.7; // elevation of each piece off the plane
  const ca = Math.cos(alpha), sa = Math.sin(alpha);
  const wc = (c) => (wilt > 0.5 ? C.wilt : c);
  const bud = eb < 0.3;

  // one flat piece: from (bx,bz), direction angle th (0 = +z, up), length L, half width W
  const piece = (bx, bz, th, L, W, shape, lift, colFn, cup = 0.25) => {
    const dx = Math.sin(th), dz = Math.cos(th);
    const px = dz, pz = -dx; // perpendicular in plane
    patch(g, v, {
      lu: L, lw: W * 2, glyph, dens: 1.15,
      pos: (u, w, out) => {
        const hw = W * shape(u) * (0.4 + 0.6 * eb);
        const d = u * L;
        const off = w * hw;
        out[0] = bx + dx * d * ca + px * off;
        out[2] = bz + dz * d * ca + pz * off;
        out[1] = lift + d * sa + cup * W * w * w * shape(u) * eb - wilt * 0.12 * u * u;
      },
      ref: (x, y, z, out) => { out[0] = 0; out[1] = 1; out[2] = 0; },
      col: (u, w, j, k) => (bud ? (u < 0.6 ? C.bud : wc(colFn(u, w, j, k))) : wc(colFn(u, w, j, k))),
      back: wilt > 0.5 ? C.wilt : C.orchid,
    });
  };

  const main = (u, w) => (Math.abs(w) > 0.93 || u > 0.97 ? C.orchid : C.orchid);
  const vein = (u, w, j, k) => (u < 0.35 && (k % 3 === 0) && u > 0.1 ? C.orchid2 : C.orchid);

  // lateral sepals (lower sideways)
  piece(-0.02, -0.02, -2.45, 0.46, 0.13, ovate, 0.0, vein);
  piece(0.02, -0.02, 2.45, 0.46, 0.13, ovate, 0.0, vein);
  // dorsal sepal (top)
  piece(0, 0.02, 0, 0.46, 0.14, ovate, 0.005, vein);
  // wings: two big round petals, a little above the sepals
  piece(-0.03, 0.0, -1.3, 0.5, 0.27, round, 0.02, vein, 0.3);
  piece(0.03, 0.0, 1.3, 0.5, 0.27, round, 0.02, vein, 0.3);

  // lip (labellum): darker, two small side lobes and a pointed mid-lobe, bottom centre
  const lip = (th, L, W, shape, lift) => piece(0, -0.03, th, L, W, shape, lift, (u, w, j, k) => (u < 0.25 && k % 3 === 0 ? C.orchid3 : C.orchid2), 0.4);
  const lobe = (u) => Math.pow(Math.sin(PI * (0.05 + 0.9 * u)), 0.7);
  const tongue = (u) => Math.pow(Math.sin(PI * (0.04 + 0.7 * u)), 0.8) * (1 - 0.5 * u);
  if (eb > 0.2) {
    lip(-2.0, 0.24, 0.11, lobe, 0.07);
    lip(2.0, 0.24, 0.11, lobe, 0.07);
    lip(PI, 0.34, 0.1, tongue, 0.065);
    // tiny whiskers at the lip tip
    const ex = 0, ez = -0.03 - 0.34 * ca;
    for (const s of [-1, 1]) localTip(g, v, ex, 0.065 + 0.34 * sa, ez, s * 0.05, ez - 0.07, wc(C.orchid2));
  }

  // column above the lip (small, centre colour)
  const cr = 0.045 * (0.5 + 0.5 * eb);
  const n = Math.max(3, Math.ceil(cr * 2 * PI * F.s * v.res * 1.4));
  for (let a = 0; a <= n; a++) {
    for (let b = 0; b <= 2; b++) {
      const th = (a / n) * 2 * PI, ph = (b / 2) * PI * 0.5;
      const x = Math.cos(th) * Math.cos(ph) * cr, z = Math.sin(th) * Math.cos(ph) * cr * 1.3;
      const y = Math.sin(ph) * cr * 1.4;
      put(g, v, x, 0.05 + y, 0.035 + z, x, y + 0.02, z, wc(C.orchid3), 0, 0);
    }
  }
}

function localTip(g, v, x0, y0, z0, x1, z1, col) {
  const n = 4;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    put(g, v, x0 + (x1 - x0) * t, y0, z0 + (z1 - z0) * t, 0, 1, 0, col, 0, 0);
  }
}
