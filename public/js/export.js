// Exports an animation as a GIF (frame by frame) or a video (real time).
import { Stage } from "./stage.js";
import { GifWriter } from "./gif.js";
import { LEVELS } from "./engine.js";
import { loadNoteFont } from "./lettering.js";

const tick = () => new Promise((r) => setTimeout(r, 0));

// Sets the export stage up like the one on screen: same style, and a font
// size that gives the flowers as many letters across as the preview at the
// chosen density (ignoring any slow-device coarsening of the live view).
// Returns the font size used.
// note: the note's look for this frame, its size as a share of the width
function match(stage, like, paint, fallback, note) {
  if (note) {
    stage.textPx = (note.share * stage.fixed.width) / (stage.fixed.scale || 1);
    stage.nameScale = note.name;
    stage.textTop = note.top;
  }
  stage.setFree(like?.grid.free, like?.view.resK);
  stage.setTilt(like?.grid.tilt);
  let px = fallback;
  if (like && like.target > 0) return stage.holdScale(like.target, (s) => paint(s, 0), px);
  stage.resize(px);
  return px;
}

// A gif holds 256 colours, and there are more flower colours than that times
// their shades. Sample frames to find the colours the scene uses; if those
// still need too many, keep fewer shades of each.
function gifPalette(stage, paint, frames, fps) {
  const used = new Set();
  for (const k of [0.15, 0.35, 0.55, 0.75, 1]) {
    paint(stage, (Math.round((frames - 1) * k)) / fps);
    for (const c of stage.grid.colour) used.add(c);
    for (const t of stage.texts || []) used.add(t.colour);
  }
  used.delete(0);
  const rgb = stage.shades.rgb;
  const roles = [...used].filter((r) => rgb[r]).sort((a, b) => a - b);
  const room = Math.floor(255 / Math.max(1, roles.length));
  const levels = Array.from({ length: LEVELS }, (_, l) => l);
  const keep = room >= LEVELS ? levels : levels.filter((l) => l === LEVELS - 1 || l % Math.ceil(LEVELS / room) === 0);
  const bg = stage.layout.bg;
  const pal = [typeof bg === "string" ? [parseInt(bg.slice(1, 3), 16), parseInt(bg.slice(3, 5), 16), parseInt(bg.slice(5, 7), 16)] : bg];
  for (const r of roles) for (const l of keep) if (pal.length < 256) pal.push(rgb[r][l]);
  return pal;
}

// paint(stage, t) draws one frame. colours: {bg, list}.
// like: the live stage to copy density and style from.
export async function exportGif({ paint, colours, fontPx, width, height, seconds, fps = 12, like, note, onProgress }) {
  await loadNoteFont();
  const canvas = document.createElement("canvas");
  let stage = new Stage(canvas, { width, height });
  stage.setColours(colours);
  const px = match(stage, like, paint, fontPx, note);
  // letters under 6px turn to mush in a gif: grow the frame instead (up to 1.6x)
  if (px < 6) {
    const k = Math.min(1.6, 6 / px);
    width = Math.round(width * k / 2) * 2;
    height = Math.round(height * k / 2) * 2;
    stage = new Stage(canvas, { width, height });
    stage.setColours(colours);
    match(stage, like, paint, px * k, note);
  }
  const frames = Math.round(seconds * fps);
  const gif = new GifWriter(width, height, gifPalette(stage, paint, frames, fps));
  const delay = Math.round(100 / fps);
  const read = reader(stage.canvas, width, height);
  for (let i = 0; i < frames; i++) {
    paint(stage, i / fps);
    gif.addFrame(read().data, i === frames - 1 ? 300 : delay);
    onProgress?.((i + 1) / frames);
    if (i % 2 === 1) await tick();
  }
  return gif.finish();
}

export function videoType() {
  if (typeof MediaRecorder === "undefined") return null;
  const types = ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || null;
}

// Video keeps one colour sample per 2x2 pixels, so thin coloured strokes on a
// dark ground come out greyer and dimmer than on screen. When the browser does
// that conversion itself (see Yuv420 for ours), video exports draw with
// stronger colours to make up part of the loss.
function hexToHsl(h) {
  const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const hue = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, s, l];
}
function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("");
}
export const VIDEO_WEIGHT = "bold";
export function vivid({ bg, list }, sat = 1.45, light = 1.06) {
  const lift = (c) => {
    if (!c || !/^#[0-9a-f]{6}$/i.test(c)) return c;
    const [h, s, l] = hexToHsl(c);
    return hslToHex(h, Math.min(1, s * sat), Math.min(0.92, l * light));
  };
  return { bg, list: list.map(lift) };
}

// H.264 profiles to try, highest first; 1080x1920 needs level 4 or more.
const AVC = ["avc1.640034", "avc1.640033", "avc1.640028", "avc1.4d0034", "avc1.4d0028", "avc1.42003e", "avc1.420034"];
async function avcConfig(width, height, fps) {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
  for (const codec of AVC) {
    const c = { codec, width, height, bitrate: 20_000_000, framerate: fps, avc: { format: "avc" } };
    try {
      if ((await VideoEncoder.isConfigSupported(c)).supported) return c;
    } catch { /* try the next */ }
  }
  return null;
}

export const canVideo = () => typeof VideoEncoder !== "undefined" || !!videoType();

// H.264 keeps one colour sample per 2x2 pixels. Left to the browser, that
// sample is the block's average, and a one-pixel letter stroke next to three
// background pixels loses most of its colour. Here each block takes its colour
// from the pixels that differ from the background, so letters keep the colour
// they have on screen; the background beside them picks up a faint tint of it.
// BT.709, limited range, tagged as sRGB so players show it as the canvas.
// Reading the on-screen canvas back every frame stalls the GPU path after about
// a hundred frames (seconds per frame), so frames are copied into a canvas kept
// in main memory and read from there.
function reader(src, w, h) {
  const copy = document.createElement("canvas");
  copy.width = w;
  copy.height = h;
  const ctx = copy.getContext("2d", { alpha: false, willReadFrequently: true });
  return () => {
    ctx.drawImage(src, 0, 0);
    return ctx.getImageData(0, 0, w, h);
  };
}

class Yuv420 {
  static works() {
    try {
      new VideoFrame(new Uint8Array(6), { format: "I420", codedWidth: 2, codedHeight: 2, timestamp: 0 }).close();
      return true;
    } catch {
      return false;
    }
  }
  static tryFor(stage, w, h) {
    try {
      const y = new Yuv420(stage, w, h);
      y.frame({ timestamp: 0 }).close();
      return y;
    } catch (e) {
      console.warn("own chroma unavailable", e);
      return null;
    }
  }
  constructor(stage, w, h) {
    this.read = reader(stage.canvas, w, h);
    this.w = w;
    this.h = h;
    this.buf = new Uint8Array(w * h * 1.5);
    const m = /^#([0-9a-f]{6})$/i.exec(stage.layout.bg || "");
    const n = m ? parseInt(m[1], 16) : 0;
    this.bg = [n >> 16, (n >> 8) & 255, n & 255];
    this.bg32 = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  }
  frame(at) {
    const { w, h, buf } = this, [br, bgg, bb] = this.bg;
    const img = this.read();
    const px = img.data, px32 = new Uint32Array(px.buffer, px.byteOffset, w * h);
    const cw = w >> 1, uOff = w * h, vOff = uOff + cw * (h >> 1);
    // most blocks are plain background: their samples are worked out once
    const bg32 = this.bg32;
    const by = 0.2126 * br + 0.7152 * bgg + 0.0722 * bb;
    const bY = (16.5 + by * 0.8588) | 0, bU = 128.5 + (bb - by) * 0.47338, bV = 128.5 + (br - by) * 0.55776;
    // one pass per 2x2 block: four luma samples, one weighted colour sample
    for (let cy = 0; cy < h >> 1; cy++) {
      const r0 = cy * 2 * w, r1 = r0 + w;
      for (let cx = 0; cx < cw; cx++) {
        const p0 = r0 + cx * 2, p2 = r1 + cx * 2, o = cy * cw + cx;
        if (px32[p0] === bg32 && px32[p0 + 1] === bg32 && px32[p2] === bg32 && px32[p2 + 1] === bg32) {
          buf[p0] = buf[p0 + 1] = buf[p2] = buf[p2 + 1] = bY;
          buf[uOff + o] = bU;
          buf[vOff + o] = bV;
          continue;
        }
        let sw = 0, su = 0, sv = 0, au = 0, av = 0;
        for (let k = 0; k < 4; k++) {
          const p = (k < 2 ? p0 : p2) + (k & 1), j = p * 4;
          const r = px[j], g = px[j + 1], b = px[j + 2];
          const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          buf[p] = (16.5 + y * 0.8588) | 0;
          const u = b - y, v = r - y;
          const dr = r - br, dg = g - bgg, db = b - bb, wt = dr * dr + dg * dg + db * db;
          sw += wt; su += wt * u; sv += wt * v; au += u; av += v;
        }
        const u = sw > 0 ? su / sw : au * 0.25, v = sw > 0 ? sv / sw : av * 0.25;
        // (b - y) / 1.8556 and (r - y) / 1.5748, scaled to 224 steps
        buf[uOff + o] = 128.5 + u * 0.47338;
        buf[vOff + o] = 128.5 + v * 0.55776;
      }
    }
    return new VideoFrame(buf, {
      format: "I420", codedWidth: w, codedHeight: h, ...at,
      colorSpace: { primaries: "bt709", transfer: "iec61966-2-1", matrix: "bt709", fullRange: false },
    });
  }
}

// Paints every frame at a fixed step and encodes it, so a slow device gives a
// slower export but never a choppy video. Always mp4.
async function encodeMp4(cfg, canvas, stage, paint, seconds, fps, onProgress, ownChroma = true) {
  const { Muxer, ArrayBufferTarget } = await import("./vendor/mp4-muxer.mjs");
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: "avc", width: cfg.width, height: cfg.height, frameRate: fps },
    fastStart: "in-memory",
  });
  let failed = null;
  const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => (failed = e) });
  enc.configure(cfg);
  const yuv = ownChroma ? Yuv420.tryFor(stage, cfg.width, cfg.height) : null;
  const n = Math.max(1, Math.round(seconds * fps)), us = 1e6 / fps;
  for (let i = 0; i < n; i++) {
    if (failed) throw failed;
    paint(stage, i / fps);
    const at = { timestamp: Math.round(i * us), duration: Math.round(us) };
    const f = yuv ? yuv.frame(at) : new VideoFrame(canvas, at);
    enc.encode(f, { keyFrame: i % (fps * 2) === 0 });
    f.close();
    onProgress?.((i + 1) / n);
    while (enc.encodeQueueSize > 3) await tick();
    if (i % 2) await tick();
  }
  await enc.flush();
  enc.close();
  if (failed) throw failed;
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: "video/mp4" });
}

export async function exportVideo({ paint, colours, fontPx, width, height, seconds, like, note, onProgress, fps = 30, tune = {} }) {
  await loadNoteFont();
  const cfg = await avcConfig(width, height, fps);
  if (cfg) {
    const canvas = document.createElement("canvas");
    const stage = new Stage(canvas, { width, height });
    // where frames cannot be built from our own colour planes, heavier and
    // brighter letters make up for some of the loss instead
    const { own = Yuv420.works(), weight = own ? null : VIDEO_WEIGHT, lift = !own } = tune;
    stage.weight = weight;
    stage.setColours(lift ? vivid(colours) : colours);
    match(stage, like, paint, fontPx, note);
    try {
      return await encodeMp4(cfg, canvas, stage, paint, seconds, fps, onProgress, own);
    } catch (e) {
      console.warn("encoder failed, recording instead", e);
    }
  }
  return recordVideo({ paint, colours, fontPx, width, height, seconds, like, note, onProgress });
}

async function recordVideo({ paint, colours, fontPx, width, height, seconds, like, note, onProgress }) {
  const type = videoType();
  if (!type) throw new Error("This browser cannot record video. Try the GIF instead.");
  const canvas = document.createElement("canvas");
  canvas.className = "offstage";
  document.body.append(canvas);
  const stage = new Stage(canvas, { width, height });
  stage.weight = VIDEO_WEIGHT;
  stage.setColours(vivid(colours));
  match(stage, like, paint, fontPx, note);
  paint(stage, 0);
  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
  const parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  rec.start(500);
  const t0 = performance.now();
  await new Promise((resolve) => {
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      paint(stage, Math.min(t, seconds));
      onProgress?.(Math.min(1, t / seconds));
      if (t >= seconds) return resolve();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((t) => t.stop());
  canvas.remove();
  return new Blob(parts, { type: type.split(";")[0] });
}

// One frame at time t, as a PNG.
export async function exportStill({ paint, colours, fontPx, width, height, t, like, note }) {
  await loadNoteFont();
  const canvas = document.createElement("canvas");
  const stage = new Stage(canvas, { width, height });
  stage.setColours(colours);
  match(stage, like, paint, fontPx, note);
  paint(stage, t);
  return new Promise((r, x) => canvas.toBlob((b) => (b ? r(b) : x(new Error("no picture"))), "image/png"));
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Uses the share sheet on phones when it can take files, else downloads.
export async function saveOrShare(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  download(blob, name);
}
