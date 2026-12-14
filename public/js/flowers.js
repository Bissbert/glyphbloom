// Flower models. Each head is drawn in a local frame whose y axis points
// out of the flower; frame() places that frame in the world.
import { splat, lineGlyph, hash3, smooth, lerp } from "./engine.js";
import { C } from "./palettes.js";

const PI = Math.PI;
export { PI };

// Current local frame: origin o, axes b (x), a (y), c (z), uniform scale s.
export const F = { ox: 0, oy: 0, oz: 0, bx: 1, by: 0, bz: 0, ax: 0, ay: 1, az: 0, cx: 0, cy: 0, cz: 1, s: 1 };

export function frame(ox, oy, oz, dx, dy, dz, roll, s) {
  let l = Math.hypot(dx, dy, dz) || 1;
  const ax = dx / l, ay = dy / l, az = dz / l;
  // reference vector not parallel to the axis
  let rx = 0, ry = 0, rz = 1;
  if (Math.abs(az) > 0.9) { rx = 1; rz = 0; }
  // b = normalize(ref x a)
  let bx = ry * az - rz * ay, by = rz * ax - rx * az, bz = rx * ay - ry * ax;
  l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l;
  // c = a x b
  let cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
  const cr = Math.cos(roll), sr = Math.sin(roll);
  F.bx = bx * cr + cx * sr; F.by = by * cr + cy * sr; F.bz = bz * cr + cz * sr;
  F.cx = cx * cr - bx * sr; F.cy = cy * cr - by * sr; F.cz = cz * cr - bz * sr;
  F.ax = ax; F.ay = ay; F.az = az;
  F.ox = ox; F.oy = oy; F.oz = oz; F.s = s;
}

// Splat a point given in local coordinates.
// t: optional local tangent (the letter's up axis in free-glyph mode).
export function put(g, v, lx, ly, lz, nx, ny, nz, colour, back, glyph, tx = 0, ty = 0, tz = 0) {
  const s = F.s;
  splat(g, v,
    F.ox + (lx * F.bx + ly * F.ax + lz * F.cx) * s,
    F.oy + (lx * F.by + ly * F.ay + lz * F.cy) * s,
    F.oz + (lx * F.bz + ly * F.az + lz * F.cz) * s,
    nx * F.bx + ny * F.ax + nz * F.cx,
    nx * F.by + ny * F.ay + nz * F.cy,
    nx * F.bz + ny * F.az + nz * F.cz,
    colour, back, glyph, 1,
    tx * F.bx + ty * F.ax + tz * F.cx,
    tx * F.by + ty * F.ay + tz * F.cy,
    tx * F.bz + ty * F.az + tz * F.cz);
}

// Local line from p0 to p1 using direction glyphs (or a fixed glyph).
export function localLine(g, v, x0, y0, z0, x1, y1, z1, colour, glyph) {
  const s = F.s;
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
  const len = Math.hypot(dx, dy, dz) * s;
  const n = Math.max(2, Math.ceil(len * v.res * 1.6));
  const wx = dx * F.bx + dy * F.ax + dz * F.cx;
  const wy = dx * F.by + dy * F.ay + dz * F.cy;
  const wz = dx * F.bz + dy * F.az + dz * F.cz;
  const gl = glyph || lineGlyph(v, wx, wy, wz);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    put(g, v, x0 + dx * t, y0 + dy * t, z0 + dz * t, 0, 0, 0, colour, 0, gl, dx, dy, dz);
  }
}

// World-space line, used for stems.
export function worldLine(g, v, pts, colour) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0, z0] = pts[i - 1], [x1, y1, z1] = pts[i];
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) * v.res * 1.6));
    const gl = lineGlyph(v, dx, dy, dz);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      splat(g, v, x0 + dx * t, y0 + dy * t, z0 + dz * t, 0, 0, 0, colour, 0, gl, 1, dx, dy, dz);
    }
  }
}

// One petal (tepal) built along a curling centre line.
// opts: phi, a0 (opening), curl, L, W, cup, base radius, colours.
export function petal(g, v, o) {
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
    // N: towards the inner face, in the (radial, axial) plane
    const Nr = -ca, Ny = sa;
    for (let k = 0; k <= nv; k++) {
      const vv = (k / nv) * 2 - 1;
      const off = vv * w;
      const lift = cup * vv * vv * w;
      const pr = r + Nr * lift, py = y + Ny * lift;
      const lx = pr * cp - off * sp, lz = pr * sp + off * cp;
      const slope = 2 * cup * vv;
      const nx = Nr * cp + slope * sp, nz = Nr * sp - slope * cp;
      const col = o.colourAt(u, vv, j, k);
      // tangent along the centre line, towards the tip
      put(g, v, lx, py, lz, nx, Ny, nz, col, o.back || col, glyph, sa * cp, ca, sa * sp);
    }
  }
}

const lilyShape = (u) => Math.pow(Math.sin(PI * (0.06 + 0.94 * u)), 0.75) * (1 - 0.28 * u);
const tulipShape = (u) => Math.pow(Math.sin(PI * (0.12 + 0.8 * u)), 0.55);
const daisyShape = (u) => Math.pow(Math.sin(PI * (0.08 + 0.9 * u)), 0.5);

// bloom 0..1, wilt 0..1, glyph: optional fixed char code for petals.
export function lily(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const L = 0.55 + 0.45 * eb;
  const budCol = eb < 0.28;
  for (let i = 0; i < 6; i++) {
    const outer = i % 2 === 0;
    const id = f.id * 7 + i;
    petal(g, v, {
      phi: (i * PI) / 3,
      a0: lerp(0.07, outer ? 0.5 : 0.42, eb) + wilt * 0.9,
      curl: lerp(0.05, outer ? 1.9 : 1.7, eb) + wilt * 0.6,
      L, W: (outer ? 0.13 : 0.16) * lerp(0.7, 1, eb), cup: 0.5, r0: 0.03,
      shape: lilyShape, glyph,
      colourAt: (u, vv, j, k) => {
        if (wilt > 0.5) return C.wilt;
        if (budCol) return u < 0.5 ? C.bud : C.petal;
        if (u < 0.2) return C.throat;
        if (Math.abs(vv) > 0.9 && u > 0.3 && u < 0.85) return C.edge;
        if (f.spots && u > 0.18 && u < 0.6 && Math.abs(vv) < 0.55 && hash3(id, j, k) < 0.16) return C.spot;
        return C.petal;
      },
    });
  }
  if (eb > 0.45 && wilt < 0.5) {
    const ls = 0.72 * L * smooth((eb - 0.45) / 0.4);
    for (let i = 0; i < 6; i++) {
      const ph = (i * PI) / 3 + PI / 6;
      const cp = Math.cos(ph), sp = Math.sin(ph);
      let px = 0, py = 0, pz = 0;
      const steps = 5;
      for (let k = 1; k <= steps; k++) {
        const u = k / steps;
        const be = 0.3 + 0.55 * u;
        const nx = cp * ls * u * Math.sin(be), ny = ls * u * Math.cos(be), nz = sp * ls * u * Math.sin(be);
        localLine(g, v, px, py, pz, nx, ny, nz, C.stamen);
        px = nx; py = ny; pz = nz;
      }
      put(g, v, px, py, pz, 0, 0, 0, C.anther, 0, 0);
      put(g, v, px * 1.05, py + 0.02, pz * 1.05, 0, 1, 1, C.anther, 0, 0);
    }
    localLine(g, v, 0, 0, 0, 0.02, ls * 1.05, 0.02, C.pistil);
    put(g, v, 0.02, ls * 1.08, 0.02, 0, 1, 0.5, C.pistil, 0, 0);
  }
}

export function tulip(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const L = 0.42 + 0.12 * eb;
  for (let i = 0; i < 6; i++) {
    const outer = i % 2 === 0;
    petal(g, v, {
      phi: (i * PI) / 3 + (outer ? 0 : 0.05),
      a0: lerp(0.03, outer ? 0.36 : 0.26, eb) + wilt * 0.8,
      curl: lerp(-0.25, outer ? 0.05 : -0.1, eb) + wilt * 0.8,
      L: L * (outer ? 1 : 0.96), W: 0.62, cup: 0.55, r0: 0.02,
      shape: tulipShape, glyph,
      colourAt: (u, vv) => {
        if (wilt > 0.5) return C.wilt;
        if (eb < 0.2 && u < 0.4) return C.bud;
        if (u > 0.7 && Math.abs(vv) > 0.5) return C.tulipEdge;
        return C.tulip;
      },
    });
  }
}

export function daisy(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const n = 14;
  for (let i = 0; i < n; i++) {
    petal(g, v, {
      phi: (i / n) * 2 * PI + (i % 2) * 0.08,
      a0: lerp(0.15, 1.42 - (i % 2) * 0.08, eb) + wilt * 0.5,
      curl: 0.15 + wilt * 1.2,
      L: 0.34, W: 0.15, cup: 0.25, r0: 0.07,
      shape: daisyShape, glyph,
      colourAt: () => (wilt > 0.5 ? C.wilt : eb < 0.2 ? C.bud : C.daisy),
    });
  }
  // dome centre
  const R = 0.1;
  const nr = Math.max(3, Math.ceil(R * F.s * v.res * 1.8));
  for (let i = 0; i <= nr; i++) {
    const rr = (i / nr) * R;
    const na = Math.max(4, Math.ceil(2 * PI * rr * F.s * v.res * 1.8));
    for (let k = 0; k < na; k++) {
      const a = (k / na) * 2 * PI;
      const h = 0.045 * (1 - (rr / R) ** 2);
      const sl = 0.09 * (rr / R) / R;
      put(g, v, rr * Math.cos(a), 0.02 + h, rr * Math.sin(a), sl * Math.cos(a), 1, sl * Math.sin(a),
        wilt > 0.5 ? C.wilt : C.disk, 0, glyph);
    }
  }
}

// Baby's breath: a small branching sprig with many tiny florets.
const GYP = [42, 42, 43, 111, 46]; // * * + o .
export function gyp(g, v, f, bloom, wilt = 0, glyph = 0) {
  const eb = smooth(bloom);
  const branches = 5;
  for (let b = 0; b < branches; b++) {
    const ph = (b / branches) * 2 * PI + hash3(f.id, b, 1) * 0.8;
    const out = 0.12 + 0.12 * hash3(f.id, b, 2);
    const up = 0.18 + 0.18 * hash3(f.id, b, 3);
    const ex = Math.cos(ph) * out, ez = Math.sin(ph) * out;
    localLine(g, v, 0, 0, 0, ex, up, ez, C.stem);
    const nf = 4;
    for (let k = 0; k < nf; k++) {
      const h1 = hash3(f.id, b, 10 + k), h2 = hash3(f.id, b, 20 + k), h3 = hash3(f.id, b, 30 + k);
      if (h1 > eb + 0.15) continue;
      const fx = ex + (h1 - 0.5) * 0.16, fy = up + (h2 - 0.3) * 0.12, fz = ez + (h3 - 0.5) * 0.16;
      put(g, v, fx, fy, fz, 0, 0, 0, wilt > 0.5 ? C.wilt : eb < 0.3 ? C.bud : C.gyp, 0,
        glyph && h2 < 0.6 ? glyph : GYP[(h1 * GYP.length) | 0]);
    }
  }
}

// Leaf blade from (px,py,pz) along a horizontal direction (dx,dz) rising by up.
export function leaf(g, v, px, py, pz, dx, dz, up, len, width, droop = 0.6, glyph = 0) {
  const l = Math.hypot(dx, dz) || 1;
  dx /= l; dz /= l;
  // side vector, horizontal and perpendicular
  const sx = -dz, sz = dx;
  const nu = Math.max(6, Math.ceil(len * v.res * 1.8));
  const nv = Math.max(2, Math.ceil(width * v.res * 3));
  for (let j = 0; j <= nu; j++) {
    const u = j / nu;
    const w = width * Math.pow(Math.sin(PI * (0.05 + 0.95 * u)), 0.8);
    const h = len * (u * up - droop * u * u * 0.5);
    const cx = px + dx * len * u, cy = py + h, cz = pz + dz * len * u;
    const slope = up - droop * u; // dy/du per len
    for (let k = 0; k <= nv; k++) {
      const vv = (k / nv) * 2 - 1;
      const fold = Math.abs(vv) * w * 0.35;
      // normal: up-ish, tilted by slope and the fold
      const nx = -dx * slope + sx * vv * 0.6, ny = 1, nz = -dz * slope + sz * vv * 0.6;
      splat(g, v, cx + sx * vv * w, cy + fold, cz + sz * vv * w, nx, ny, nz,
        Math.abs(vv) < 0.15 ? C.leafDark : C.leaf, C.leafDark, glyph);
    }
  }
}

export const BASE_HEADS = { lily, tulip, daisy, gyp };

// Quadratic Bezier, returns sampled points [x,y,z].
export function bezier(p0, p1, p2, upto = 1, n = 12) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * upto;
    const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    pts.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1], a * p0[2] + b * p1[2] + c * p2[2]]);
  }
  return pts;
}
