// A canvas that renders a scene into a character grid, sized to its box.
import { Grid, View, measureCell, drawGrid, buildShades, MONO } from "./engine.js";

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
    this.density = 0; // density the user chose, when fontPx was coarsened for speed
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
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      w = Math.max(1, Math.round(r.width * dpr));
      h = Math.max(1, Math.round(r.height * dpr));
    }
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    const cell = measureCell(fontPx * dpr, MONO);
    const cols = Math.max(10, Math.floor(w / cell.cellW));
    const rows = Math.max(10, Math.floor(h / cell.cellH));
    this.grid.resize(cols, rows);
    Object.assign(this.layout, cell, {
      offX: (w - cols * cell.cellW) / 2,
      offY: (h - rows * cell.cellH) / 2,
    });
    this.view.aspect = cell.cellH / cell.cellW;
  }

  // Fits a world-space box into a band of rows [top, bottom).
  fit(x0, x1, y0, y1, rowTop, rowBottom) {
    const { cols } = this.grid;
    const v = this.view;
    const rows = Math.max(4, rowBottom - rowTop);
    const sY = rows / (y1 - y0);
    const sX = (cols - 2) / ((x1 - x0) * v.aspect);
    v.scale = Math.min(sY, sX);
    v.cx = cols / 2 - ((x0 + x1) / 2) * v.scale * v.aspect;
    v.cy = rowTop + rows / 2 + ((y0 + y1) / 2) * v.scale;
  }

  // spell: letters follow each curve in order instead of by brightness
  draw(ramp, spell = false) {
    drawGrid(this.ctx, this.grid, this.layout, this.shades, ramp, spell);
  }
}
