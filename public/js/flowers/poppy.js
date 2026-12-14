// poppy: two outer and two inner big, crinkled, cupped petals forming a
// bowl; dark blotch at each petal base, a seed pod ringed by dark stamens.
// The bud nods (hangs) before opening.
import { put, localLine } from "../flowers.js";
import { smooth, lerp, hash3 } from "../engine.js";
import { C } from "../palettes.js";
import { petal2, tube, ss } from "./_tropical.js";

const PI = Math.PI;
const shape = (u) => Math.pow(Math.sin(PI * (0.04 + 0.92 * Math.pow(u, 0.85))), 0.42) * (0.3 + 0.7 * ss(0, 0.45, u));

export function poppy(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const wl = wilt > 0.5;
  const budCol = eb < 0.3;
  // the bud hangs and lifts as it opens
  const nod = (1 - smooth(bloom / 0.55)) * 2.3 + wilt * 0.5;
  const cn = Math.cos(nod), sn = Math.sin(nod);
  for (let i = 0; i < 4; i++) {
    const outer = i % 2 === 0;
    const id = f.id * 17 + i;
    const wph = hash3(f.id, i, 7) * 6.3;
    petal2(g, v, {
      phi: (i / 4) * 2 * PI + (outer ? 0 : 0.0),
      a0: lerp(outer ? 0.1 : 0.04, outer ? 1.05 : 0.9, eb) + wilt * 0.7,
      curl: lerp(0.15, outer ? 0.5 : 0.35, eb) + wilt * 1.2,
      L: lerp(0.4, outer ? 0.5 : 0.46, eb), W: lerp(0.8, outer ? 1.0 : 0.95, eb),
      cup: lerp(0.5, 0.75, eb), r0: 0.03, y0: outer ? 0 : 0.01, nod,
      twist: 0, asym: 0, tilt: 0, dens: 0.62,
      shape, glyph,
      ruffle: (u, vv) => (0.015 + eb * 0.03) * ss(0.2, 0.9, u) *
        (Math.sin(vv * 7 + wph + u * 5) + 0.6 * Math.sin(vv * 13 + wph * 2 - u * 9)),
      colourAt: (u, vv, j, k) => {
        if (wl) return C.wilt;
        if (budCol) return u < 0.15 ? C.bud : C.poppy;
        const av = Math.abs(vv);
        const reach = 0.5 * (1 - 0.5 * av * av) + 0.04 * Math.sin(vv * 6);
        if (u < reach * 0.8) return C.poppy2;
        if (u < reach && hash3(id, j, k) < 0.55) return C.poppy2;
        return C.poppy;
      },
      back: wl ? C.wilt : C.poppy,
    });
  }
  // two sepals on the bud
  if (eb < 0.35) {
    for (let i = 0; i < 2; i++) {
      petal2(g, v, {
        phi: i * PI + PI / 2, a0: 0.08 + 0.4 * eb, curl: 0, L: 0.32, W: 0.5, cup: 0.4, r0: 0.03, nod,
        shape: (u) => Math.pow(Math.sin(PI * (0.1 + 0.85 * u)), 0.5), glyph: 0,
        colourAt: () => (wl ? C.wilt : C.bud), back: C.bud,
      });
    }
  }
  // centre: seed pod, flat stigma lid, ring of dark stamens
  if (eb > 0.25) {
    const e = smooth((eb - 0.25) / 0.5);
    const col = wl ? C.wilt : C.poppy3;
    const rot = (x, y) => [x * cn - y * sn, x * sn + y * cn];
    const pod = (r, y, nx, ny, nz, c) => {
      const [px, py] = rot(r.x, y); const [qx, qy] = rot(nx, ny);
      put(g, v, px, py, r.z, qx, qy, nz, c, 0, 0);
    };
    // pod body: little urn
    const rows = 6;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const y = 0.01 + 0.1 * e * t;
      const rr = (0.045 + 0.02 * Math.sin(PI * t)) * (j === rows ? 0.5 : 1);
      const na = Math.max(6, Math.ceil(2 * PI * rr * 60));
      for (let k = 0; k < na; k++) {
        const a = (k / na) * 2 * PI;
        pod({ x: rr * Math.cos(a), z: rr * Math.sin(a) }, y, Math.cos(a), 0.3, Math.sin(a), col);
      }
    }
    // stigma rays on top of the pod
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 2 * PI;
      pod({ x: 0.04 * Math.cos(a) * e, z: 0.04 * Math.sin(a) * e }, 0.115 * e + 0.01, 0, 1, 0, wl ? C.wilt : C.pistil);
    }
    // ring of dark stamens
    const ns = 22;
    for (let k = 0; k < ns; k++) {
      const a = (k / ns) * 2 * PI + hash3(f.id, k, 3) * 0.2;
      const rr = (0.1 + 0.07 * hash3(f.id, k, 4)) * e;
      const y = 0.05 + 0.06 * hash3(f.id, k, 5);
      const [px, py] = rot(rr * Math.cos(a), y);
      put(g, v, px, py, rr * Math.sin(a), Math.cos(a), 1, Math.sin(a), k % 4 ? col : (wl ? C.wilt : C.stamen), 0, k % 3 ? 46 : 0);
    }
  }
}
