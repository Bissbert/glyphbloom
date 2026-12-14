// Shared helpers for the spike flowers (lavender, snapdragon).
import { hash3, clamp01 } from "../engine.js";

// Centre line of a spike of height H: a gentle deterministic lean/bend,
// plus a drooping bend when wilting. Returns [x, y, z] for t in 0..1.
export function spine(f, H, wilt, bendAmt = 0.3) {
  const ax = (hash3(f.id, 91, 1) - 0.5) * bendAmt, az = (hash3(f.id, 91, 2) - 0.5) * bendAmt;
  const wx = Math.cos(hash3(f.id, 91, 3) * 6.283), wz = Math.sin(hash3(f.id, 91, 3) * 6.283);
  return (t) => {
    const s = t * t, w = wilt * 0.7 * s * s * H;
    return [ax * s * H + wx * w + Math.sin(t * 3.1 + hash3(f.id, 91, 4) * 6) * 0.012 * H,
            t * H * (1 - 0.25 * wilt * s),
            az * s * H + wz * w];
  };
}

// open amount of tier/floret at position p (0 bottom .. 1 top) for bloom eb:
// bottom opens first, the tip stays in bud.
export function openAt(eb, p, tipBud = 0.55) {
  return clamp01(eb * (1 + tipBud + 0.5) - p * (tipBud + 0.5) - 0.1) * (1 - 0.0 * p);
}
