// snapdragon: a sturdy stalk with plump two-lipped "dragon mouth" florets
// spiralling up it; pale throat patch on the lower lip, small green-tipped
// buds at the top. Opens from the bottom upward.
import { put, F } from "../flowers.js";
import { hash3, smooth, lerp } from "../engine.js";
import { C } from "../palettes.js";
import { spine, openAt } from "./_spikes.js";

const GA = 2.399963; // golden angle

export function snapdragon(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const H = lerp(0.92, 1.1, eb);
  const P = spine(f, H, wilt, 0.26);
  const dead = wilt > 0.5;
  const cMain = dead ? C.wilt : C.snapdragon, cEdge = dead ? C.wilt : C.snapdragon2;
  const cThroat = dead ? C.wilt : C.snapdragon3, cGreen = dead ? C.wilt : C.leaf;

  // stalk: thick (three parallel strands), thinning toward the tip
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = P(t), w = 0.016 * (1 - 0.55 * t);
    put(g, v, p[0], p[1], p[2], 0, 0, 0, dead ? C.wilt : C.stem, 0, 124);
    put(g, v, p[0] + w, p[1], p[2], 1, 0, 0, dead ? C.wilt : C.stem, 0, 124);
    put(g, v, p[0] - w, p[1], p[2] + w * 0.5, -1, 0, 0, dead ? C.wilt : C.stem, 0, 124);
  }
  const dens = Math.max(1, F.s * v.res);
  const NF = 15;
  for (let i = 0; i < NF; i++) {
    const q = i / (NF - 1);                       // 0 bottom .. 1 top
    const t = 0.2 + 0.78 * q;
    const c = P(t);
    const o = openAt(eb, q, 0.45);
    const ph = i * GA + hash3(f.id, i, 1) * 0.5;
    const cp = Math.cos(ph), sp = Math.sin(ph);
    const S = lerp(0.115, 0.05, q) * (0.9 + 0.2 * hash3(f.id, i, 2));
    // local floret basis: d outward, s side, y up
    const droop = wilt * 0.12;
    const at = (r, a, h) => [
      c[0] + cp * r - sp * a, c[1] + h - droop * r, c[2] + sp * r + cp * a,
    ];
    const nrm = (dr, da, dh) => [cp * dr - sp * da, dh, sp * dr + cp * da];
    const pt = (r, a, h, dr, da, dh, col, back, gl) => {
      const p = at(r, a, h), n = nrm(dr, da, dh);
      put(g, v, p[0], p[1], p[2], n[0], n[1], n[2], col, back, gl);
    };
    if (o < 0.22) {
      // bud: small pointed teardrop pointing out and up, green tip
      const bs = S * (0.55 + 0.9 * o);
      const nb = Math.max(4, Math.ceil(bs * dens * 1.6));
      for (let k = 0; k <= nb; k++) {
        const u = k / nb;
        const rad = bs * 0.3 * Math.sin(Math.PI * Math.pow(u, 0.7)) ;
        const rr = 0.012 + u * bs * 1.1, hh = u * bs * 0.5;
        const green = u > 0.62 || o < 0.05;
        const ring = rad > 0.004 ? 4 : 1;
        for (let m = 0; m < ring; m++) {
          const a = (m / ring) * Math.PI * 2;
          pt(rr, Math.cos(a) * rad, hh + Math.sin(a) * rad, Math.cos(a) * 0.3 + 0.6, Math.cos(a), Math.sin(a) + 0.4,
            green ? cGreen : cMain, 0, glyph && m === 0 ? glyph : 0);
        }
      }
      continue;
    }
    const sc = 0.35 + 0.65 * Math.min(1, o * 1.4);
    const Sx = S * sc;
    // green calyx at the base
    pt(0.012, 0, -0.008, 0, 0, -1, cGreen, 0, 0);
    pt(0.012, Sx * 0.25, -0.004, 0, 1, 0, cGreen, 0, 0);
    pt(0.012, -Sx * 0.25, -0.004, 0, -1, 0, cGreen, 0, 0);
    // tube: rings getting plumper toward the mouth
    const nt = Math.max(3, Math.ceil(Sx * dens * 1.2));
    for (let k = 1; k <= nt; k++) {
      const u = k / nt, r = 0.015 + u * Sx * 0.8, w = Sx * (0.16 + 0.2 * u);
      const h = u * Sx * 0.12;
      const nr = u < 0.4 ? 3 : 5;
      for (let m = 0; m < nr; m++) {
        const a = (m / nr) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        pt(r, ca * w, h + sa * w * 0.9, 0.2, ca, sa, cMain, 0, glyph && m === 1 && u > 0.5 ? glyph : 0);
      }
    }
    // mouth position
    const mr = 0.015 + Sx * 0.8, mh = Sx * 0.12, mw = Sx * 0.36;
    const gap = Sx * (0.05 + 0.2 * o);
    // upper lip: a hood arching over the mouth
    const na = Math.max(4, Math.ceil(mw * 2 * dens * 1.3)), nb2 = Math.max(2, Math.ceil(Sx * 0.4 * dens * 1.3));
    for (let ia = 0; ia <= na; ia++) {
      const a = (ia / na) * 2 - 1;
      const arch = Math.sqrt(Math.max(0, 1 - a * a));
      for (let ib = 0; ib <= nb2; ib++) {
        const b = ib / nb2;
        const edge = Math.abs(a) > 0.82 || b > 0.8;
        pt(mr + Sx * 0.28 * b - Sx * 0.05 * (a * a), a * mw * (1 - 0.2 * b), mh + gap * 0.6 + (0.1 + 0.28 * arch) * Sx * (1 - 0.35 * b),
          0.3, a * 0.6, 0.9, edge ? cEdge : cMain, cMain, glyph && ia === (na >> 1) && ib === 0 ? glyph : 0);
      }
    }
    // lower lip: projects forward, three lobes, pale throat patch
    for (let ia = 0; ia <= na; ia++) {
      const a = (ia / na) * 2 - 1;
      for (let ib = 0; ib <= nb2; ib++) {
        const b = ib / nb2;
        const lobe = 1 - 0.18 * Math.abs(Math.sin(a * 3 * 1.05)) * b;
        const fw = Sx * (0.08 + 0.5 * b * (0.4 + 0.6 * o)) * lobe;
        const patch = Math.abs(a) < 0.62 && b < 0.85;
        const edge = Math.abs(a) > 0.85 || b > 0.88;
        pt(mr + fw, a * mw * (1 + 0.25 * b), mh - gap * 0.4 - Sx * (0.1 + 0.12 * b * o) + Sx * 0.18 * patch * (1 - Math.abs(a) * 1.5) * (b < 0.4 ? 1 : 0.4),
          0.4, a * 0.3, 1, patch ? cThroat : edge ? cEdge : cMain, patch ? cThroat : cMain, 0);
      }
    }
    // dark throat shadow inside the mouth
    if (o > 0.5) pt(mr - Sx * 0.05, 0, mh - Sx * 0.02, 1, 0, 0, dead ? C.wilt : C.snapdragon2, 0, 111);
  }
  // pointed bud at the tip
  const tp = P(1);
  put(g, v, tp[0], tp[1] + 0.02, tp[2], 0, 1, 0, dead ? C.wilt : C.leaf, 0, 94);
  put(g, v, tp[0], tp[1] + 0.045, tp[2], 0, 1, 0, dead ? C.wilt : C.snapdragon, 0, 94);
}
