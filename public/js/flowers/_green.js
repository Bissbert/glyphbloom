// Shared helpers for foliage sprigs (eucalyptus, fern).
import { hash3 } from "../engine.js";

// Arching spine in the local frame, starting at the origin and growing along +y.
// Returns n+1 samples {x,y,z, tx,ty,tz, sx,sy,sz} where t is the unit tangent and
// s a unit side vector (perpendicular to t, in the plane of the bend's normal).
// arch: total bend angle at the tip (radians), coil: extra curl packed into the
// tip (fiddlehead), wilt: extra droop.
export function spine(f, len, arch, coil, wilt, n, seed = 0) {
  const az = hash3(f.id, seed, 77) * 2 * Math.PI;
  const dx = Math.cos(az), dz = Math.sin(az);
  const pts = [];
  let x = 0, y = 0, r = 0;
  const ds = len / n;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const th = (arch + wilt * 0.9) * u * u + coil * Math.pow(u, 3);
    const st = Math.sin(th), ct = Math.cos(th);
    if (i > 0) { r += st * ds; y += ct * ds; }
    // side vector: perpendicular to tangent within the bend plane's normal (dz,-dx)
    pts.push({ x: dx * r, y, z: dz * r, tx: dx * st, ty: ct, tz: dz * st,
      sx: -dz, sy: 0, sz: dx, bx: dx * ct, by: -st, bz: dz * ct, u });
  }
  return pts;
}
