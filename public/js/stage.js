// A canvas that renders a scene into a character grid, sized to its box.
import { Grid, View, measureCell, drawGrid, buildShades, MONO, LEVELS } from "./engine.js";
import { NOTE_FONT, snapPx } from "./lettering.js";

// Letters per world unit at density d: the same on every screen, so a bouquet
// made on a laptop looks the same on a phone, only smaller or larger.
export const scaleFor = (d) => 264 / d;
const TEXT_PX = 12; // notes and names stay this size (css px) to stay readable

export class Stage {
  // canvas: element; fixed: optional {width, height} in device pixels (export)
  constructor(canvas, fixed = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.fixed = fixed;
    this.grid = new Grid();
    this.view = new View();
    this.layout = { bg: "#000" };
    this.fontPx = 11;
    this.density = 0; // density the user chose
    this.target = 0; // letters per world unit the view is held at (0 = free)
    this.maxDpr = 2.5; // lowered on slow devices instead of coarsening the letters
    this.dpr = 1;
    this.texts = []; // text lines drawn over the grid: {str, x, y, colour, big} in device px
    // note text: size in css px, names drawn `nameScale` larger, and an extra
    // gap above the note as a share of the height (the share view on phones)
    this.textPx = TEXT_PX;
    this.nameScale = 1;
    this.textTop = 0;
  }

  // Free-glyph mode: letters become cards that turn and scale in 3D.
  setFree(on, resK = 0.42) {
    this.grid.free = !!on;
    this.view.resK = on ? resK || 0.42 : 1;
  }

  // Tilt mode: the usual grid, but each letter turns with the surface.
  // mode: false | "lean" (letters lean a little) | "turn" (letters lie in the surface)
  setTilt(mode) {
    this.grid.tilt = mode === true ? "lean" : mode || false;
  }

  setColours({ bg, list }) {
    this.layout.bg = bg;
    this.shades = buildShades(list, bg);
  }

  // Lays out the grid for the current size and density (font px in css px).
  resize(fontPx = this.fontPx) {
    this.fontPx = fontPx;
    let w, h, dpr;
    if (this.fixed) {
      ({ width: w, height: h } = this.fixed);
      dpr = this.fixed.scale || 1;
    } else {
      const r = this.canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
      w = Math.max(1, Math.round(r.width * dpr));
      h = Math.max(1, Math.round(r.height * dpr));
    }
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.dpr = dpr;
    this.textCell = measureCell(snapPx(this.textPx * dpr), NOTE_FONT);
    this.nameCell = measureCell(snapPx(this.textPx * this.nameScale * dpr), NOTE_FONT);
    const cell = measureCell(fontPx * dpr, MONO);
    const cols = Math.max(10, Math.floor(w / cell.cellW));
    const rows = Math.max(10, Math.floor(h / cell.cellH));
    this.grid.resize(cols, rows);
    if (this.weight) cell.font = `${this.weight} ${cell.font}`;
    Object.assign(this.layout, cell, {
      weight: this.weight,
      offX: (w - cols * cell.cellW) / 2,
      offY: (h - rows * cell.cellH) / 2,
    });
    this.view.aspect = cell.cellH / cell.cellW;
  }

  // Fits a world-space box into a band of rows [top, bottom).
  // cover: fill the band and let the box spill past its edges instead.
  fit(x0, x1, y0, y1, rowTop, rowBottom, cover = false) {
    const { cols } = this.grid;
    const v = this.view;
    const rows = Math.max(4, rowBottom - rowTop);
    const sY = rows / (y1 - y0);
    const sX = (cols - 2) / ((x1 - x0) * v.aspect);
    v.scale = cover ? Math.max(sY, sX) : Math.min(sY, sX);
    v.cx = cols / 2 - ((x0 + x1) / 2) * v.scale * v.aspect;
    v.cy = rowTop + rows / 2 + ((y0 + y1) / 2) * v.scale;
  }

  // spell: letters follow each curve in order instead of by brightness
  draw(ramp, spell = false) {
    drawGrid(this.ctx, this.grid, this.layout, this.shades, ramp, spell);
    if (!this.texts.length) return;
    const ctx = this.ctx;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    for (const t of this.texts) {
      ctx.font = t.big ? this.nameCell.font : this.textCell.font;
      ctx.fillStyle = this.shades.css[t.colour][LEVELS - 1];
      // whole pixels: a centred line can land on half a pixel
      ctx.fillText(t.str, Math.round(t.x - ctx.measureText(t.str).width / 2), Math.round(t.y));
    }
    ctx.textAlign = "start";
  }

  // Picks the font size that holds the view at `target` letters per world
  // unit. paint(stage) lays out one frame (which calls fit()).
  holdScale(target, paint, guess = this.fontPx) {
    this.target = target;
    let px = guess;
    for (let i = 0; i < 4; i++) {
      this.resize(px);
      paint(this);
      if (!(this.view.scale > 0)) break;
      const next = Math.max(2.5, Math.min(64, px * this.view.scale / target));
      if (Math.abs(next - px) < 0.02) break;
      px = next;
    }
    this.resize(px);
    return px;
  }
}
