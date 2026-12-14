// Letter styles: upright grid, letters that lean, or letters that turn
// with the surface.
export const STYLES = {
  upright: { label: "upright", tilt: false },
  lean: { label: "lean", tilt: "lean" },
  turn: { label: "turn", tilt: "turn" },
};
export const tiltOf = (style) => (STYLES[style] || STYLES.upright).tilt;
