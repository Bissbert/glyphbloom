// Calla lily: one smooth spathe rolled into a trumpet, one side wrapping over
// the other, lip flared and rolled back to a pointed tip, yellow spadix inside.
import { put, F, PI } from "../flowers.js";
import { smooth, lerp, clamp01 } from "../engine.js";
import { C } from "../palettes.js";
import { patch } from "./_misc.js";

export function calla(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const H = lerp(0.62, 0.95, eb);            // spathe height
  const Rm = lerp(0.04, 0.13, eb);           // trumpet radius
  const turns0 = lerp(1.35, 1.12, eb);       // wrap at the base (>1 = overlap)
  const turns1 = lerp(1.2, 0.5, eb);         // wrap near the lip (open side)
  const open = eb;
  const bend = wilt * 0.7;                    // wilting: head nods forwards
  const tc = -PI / 2;                         // seam sits at the back (-z)
  const wc = (c) => (wilt > 0.5 ? C.wilt : c);

  // spadix: straight yellow club, standing up inside the trumpet
  {
    const sl = H * lerp(0.4, 0.5, eb), s0 = H * 0.12, sr = lerp(0.014, 0.034, eb);
    const nj = Math.max(5, Math.ceil(sl * (F.s * v.res)));
    for (let j = 0; j <= nj; j++) {
      const t = j / nj;
      const y = s0 + sl * t;
      const r = sr * (t > 0.9 ? Math.sqrt(1 - ((t - 0.9) / 0.1) ** 2 * 0.8) : 1);
      const na = Math.max(3, Math.ceil(2 * PI * r * (F.s * v.res) * 0.9));
      for (let k = 0; k < na; k++) {
        const a = (k / na) * 2 * PI + j * 0.9;
        const cx = Math.cos(a), cz = Math.sin(a);
        put(g, v, cx * r, y, -0.015 + cz * r, cx, 0.1, cz, wc(C.calla3), 0, j % 2 ? 46 : 111);
      }
    }
  }

  const ang = (u, s) => {
    const T = lerp(turns0, turns1, smooth(clamp01(u * 1.15))) * 2 * PI;
    return tc + (s - 0.5) * T;
  };
  const prof = (u) => {
    // radius profile of the trumpet: narrow stalk, belly, then flaring lip
    const b = 0.16 + 0.84 * Math.pow(Math.sin(PI * 0.5 * Math.min(1, u / 0.62)), 1.2);
    const fl = Math.max(0, u - 0.62) / 0.38;
    return Rm * b * (1 + open * 1.0 * fl * fl);
  };
  const heightAt = (u) => H * (u - 0.1 * open * Math.pow(Math.max(0, u - 0.7) / 0.3, 2));

  patch(g, v, {
    lu: H, lw: Rm * 4.5 + 0.1, dens: 1.25,
    glyph,
    pos: (u, w, out) => {
      const s = (w + 1) / 2;
      const a = ang(u, s);
      const wrap = Math.abs(2 * s - 1);            // 0 at the back, 1 at the open edges
      // spiral: the later part of the wrap lies outside the earlier part
      let r = prof(u) * (1 + 0.14 * s * clamp01((turns0 - 1) * 4) * (1 - 0.7 * u));
      // tip: the back of the lip rolls out and back to a point
      const tip = Math.pow(clamp01((u - 0.72) / 0.28), 1.6);
      const back = 1 - wrap;
      r += open * 0.05 * tip * back;
      let y = heightAt(u) * (1 - open * 0.34 * Math.pow(wrap, 1.3) * clamp01((u - 0.45) / 0.55));
      // edges of the lip curl outwards
      r += open * 0.06 * tip * Math.pow(wrap, 3);
      y += open * 0.05 * tip * Math.pow(wrap, 3) * 0;
      // stalk part: gentle S
      let px = Math.cos(a) * r, pz = Math.sin(a) * r;
      // tip leans back and out
      pz -= open * 0.22 * tip * tip * back;
      y -= open * 0.07 * tip * tip * back;
      // nodding when wilting
      const nod = bend * u * u;
      out[0] = px;
      out[1] = y * Math.cos(nod) - pz * Math.sin(nod) * 0.6;
      out[2] = pz + nod * 0.6 * H * u;
    },
    ref: (x0, y0, z0, out) => {
      out[0] = x0; out[1] = 0; out[2] = z0 + 0.0001;
    },
    col: (u, w, j, k) => {
      if (wilt > 0.5) return C.wilt;
      if (eb < 0.25 && u < 0.5) return C.bud;
      if (u < 0.12) return C.calla2;
      const s = (w + 1) / 2;
      const a = ang(u, s);
      if (Math.abs(2 * s - 1) > 0.94 && u > 0.2) return C.calla2;    // edge shadow
      if (u > 0.9 && Math.abs(2 * s - 1) < 0.4) return C.calla2;
      return C.calla;
    },
    back: wilt > 0.5 ? C.wilt : C.calla,
  });
}
