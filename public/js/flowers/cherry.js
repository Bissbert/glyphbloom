// cherry blossom: a small woody twig with clusters of five-petal blossoms
// (notched pale-pink petals, darker centre with stamens) and a few round buds.
import { put, localLine } from "../flowers.js";
import { hash3, smooth, lerp } from "../engine.js";
import { C } from "../palettes.js";

const TAU = Math.PI * 2;

export function cherry(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const dead = wilt > 0.5;
  const twig = dead ? C.wilt : C.stem;
  const sag = wilt * 0.12;
  // main twig and two side twigs: [x0,y0,z0, x1,y1,z1]
  const rx = hash3(f.id, 1, 1) - 0.5, rz = hash3(f.id, 1, 2) - 0.5;
  const tw = [
    [0, 0, 0, 0.1 * rx, 0.22, 0.1 * rz],
    [0.1 * rx, 0.22, 0.1 * rz, 0.2 * rx + 0.05, 0.42, 0.18 * rz],
    [0.2 * rx + 0.05, 0.42, 0.18 * rz, 0.14 + 0.1 * rx, 0.6 - sag, 0.05 + 0.1 * rz],
    [0.1 * rx, 0.22, 0.1 * rz, -0.17, 0.35 - sag, 0.08],
    [-0.17, 0.35 - sag, 0.08, -0.26, 0.45 - sag * 1.5, 0.0],
    [0.2 * rx + 0.05, 0.42, 0.18 * rz, 0.2, 0.48 - sag, -0.12 + 0.1 * rz],
    [0.1 * rx, 0.22, 0.1 * rz, 0.06, 0.34 - sag, -0.15],
  ];
  for (const s of tw) localLine(g, v, s[0], s[1], s[2], s[3], s[4], s[5], twig);
  // blossom sites: [x,y,z, nx,ny,nz, size]
  const sites = [
    [0.14 + 0.1 * rx, 0.6 - sag, 0.05 + 0.1 * rz, 0.3, 0.8, 0.2, 1],
    [-0.26, 0.45 - sag * 1.5, 0.0, -0.4, 0.6, 0.3, 0.95],
    [0.2, 0.48 - sag, -0.12 + 0.1 * rz, 0.5, 0.5, -0.3, 0.95],
    [0.06, 0.34 - sag, -0.15, 0.1, 0.4, -0.9, 0.9],
    [-0.17, 0.35 - sag, 0.08, -0.3, 0.3, 0.8, 0.9],
    [0.2 * rx + 0.05, 0.42, 0.18 * rz, 0.3, 0.3, 0.9, 0.85],
    [0.0, 0.14, 0.1, -0.2, 0.2, 0.95, 0.8],
    [-0.1, 0.52 - sag, 0.15, -0.2, 0.7, 0.7, 0.8],
    [0.05, 0.5 - sag, -0.1, 0.1, 0.8, -0.5, 0.75],
    [0.26, 0.3 - sag, 0.0, 0.8, 0.3, 0.3, 0.75],
  ];
  const nb = sites.length;
  for (let k = 0; k < nb; k++) {
    const s = sites[k];
    // normalised normal, two perpendicular axes in the blossom plane
    let nx = s[3] + (hash3(f.id, k, 3) - 0.5) * 0.4, ny = s[4], nz = s[5];
    let l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    let ux = ny, uy = -nx, uz = 0; // u perpendicular to n
    l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
    const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux; // w = n x u
    const o = Math.min(1, Math.max(0, eb * 1.7 - hash3(f.id, k, 4) * 0.7));
    const R = 0.075 * s[6];
    const bx = s[0], by = s[1], bz = s[2];
    if (o < 0.25) {
      // round bud: calyx green below, pink above
      const br = 0.022 + 0.014 * (o / 0.25);
      const bc = [bx + nx * br, by + ny * br, bz + nz * br];
      for (let m = 0; m < 6; m++) {
        const a = (m / 6) * TAU, h = (m & 1) ? 0.7 : 0.1;
        const px = Math.cos(a) * br, py = Math.sin(a) * br;
        const x = bc[0] + ux * px + wx * py + nx * br * h, y = bc[1] + uy * px + wy * py + ny * br * h, z = bc[2] + uz * px + wz * py + nz * br * h;
        put(g, v, x, y, z, ux * px + wx * py + nx * h, uy * px + wy * py + ny * h, uz * px + wz * py + nz * h,
          dead ? C.wilt : m < 2 ? C.cherry3 : C.cherry, 0, glyph && m === 3 ? glyph : 111);
      }
      put(g, v, bx + nx * br * 1.9, by + ny * br * 1.9, bz + nz * br * 1.9, nx, ny, nz, dead ? C.wilt : C.cherry2, 0, 0);
      continue;
    }
    // five notched petals lying in the plane, cupped slightly towards n
    const cup = 0.35 * (1 - 0.5 * o) + wilt * 0.5;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * TAU + hash3(f.id, k, 10) * TAU;
      const ca = Math.cos(a), sa = Math.sin(a);
      const dx = ux * ca + wx * sa, dy = uy * ca + wy * sa, dz = uz * ca + wz * sa;   // radial
      const ex = -ux * sa + wx * ca, ey = -uy * sa + wy * ca, ez = -uz * sa + wz * ca; // tangential
      for (const rr of [0.4, 0.7, 1.0]) {
        const r = R * rr * (0.35 + 0.65 * o);
        const half = R * 0.42 * Math.sin(Math.min(1, rr * 1.05 + 0.1) * 1.55);
        const cnt = rr < 0.5 ? 1 : rr < 0.8 ? 2 : 3;
        for (let q = 0; q < cnt; q++) {
          const tq = cnt === 1 ? 0 : (q / (cnt - 1)) * 2 - 1;
          const notch = rr > 0.9 && Math.abs(tq) < 0.2 ? 0.8 : 1;
          const rad = r * notch, off = tq * half * (0.35 + 0.65 * o);
          const lift = cup * rad * rad * 3 / (R + 0.001) * 0.2;
          const x = bx + dx * rad + ex * off + nx * lift, y = by + dy * rad + ey * off + ny * lift, z = bz + dz * rad + ez * off + nz * lift;
          const col = dead ? C.wilt : rr > 0.9 ? C.cherry2 : C.cherry;
          const gl = glyph && (q + p) % 2 === 0 ? glyph : (rr > 0.9 ? 111 : 79);
          put(g, v, x, y, z, nx + dx * cup, ny + dy * cup, nz + dz * cup, col, C.cherry, gl);
        }
      }
    }
    // centre and stamens
    put(g, v, bx + nx * 0.006, by + ny * 0.006, bz + nz * 0.006, nx, ny, nz, dead ? C.wilt : C.cherry3, 0, 64);
    if (o > 0.5) for (let m = 0; m < 5; m++) {
      const a = (m / 5) * TAU + 0.6, rs = R * 0.3;
      put(g, v, bx + (ux * Math.cos(a) + wx * Math.sin(a)) * rs + nx * 0.014, by + (uy * Math.cos(a) + wy * Math.sin(a)) * rs + ny * 0.014,
        bz + (uz * Math.cos(a) + wz * Math.sin(a)) * rs + nz * 0.014, nx, ny, nz, dead ? C.wilt : C.cherry3, 0, 46);
    }
  }
}
