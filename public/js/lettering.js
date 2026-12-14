// The note is set in Departure Mono, a pixel font (fonts/, SIL OFL 1.1), at
// sizes that keep its pixels whole.
import { MONO } from "./engine.js";

const FAMILY = '"Departure Mono"';
export const NOTE_FONT = `${FAMILY}, ${MONO}`;
const GRID = 11; // the font is drawn on an 11 px grid

// Rounds a size in device px to whole font pixels, so edges stay sharp.
export const snapPx = (px) => Math.max(GRID, Math.round(px / GRID) * GRID);

// Resolves once the font can be drawn on a canvas: a canvas does not wait for
// a web font, and a face no element uses yet is never fetched.
let ready = null;
export function loadNoteFont() {
  if (!ready) {
    ready = document.fonts?.load
      ? document.fonts.load(`${GRID}px ${FAMILY}`, "for — ä").catch(() => null)
      : Promise.resolve();
  }
  return ready;
}
