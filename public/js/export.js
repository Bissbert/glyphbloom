// Exports an animation as a GIF (frame by frame) or a video (real time).
import { Stage } from "./stage.js";
import { GifWriter } from "./gif.js";

const tick = () => new Promise((r) => setTimeout(r, 0));

// paint(stage, t) draws one frame. colours: {bg, list}.
export async function exportGif({ paint, colours, fontPx, width, height, seconds, fps = 12, onProgress }) {
  const canvas = document.createElement("canvas");
  const stage = new Stage(canvas, { width, height });
  stage.setColours(colours);
  stage.resize(fontPx);
  const palette = [stage.layout.bg, ...stage.shades.rgb.slice(1).flat()].map((c) =>
    typeof c === "string" ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : c);
  const gif = new GifWriter(width, height, palette);
  const frames = Math.round(seconds * fps);
  const delay = Math.round(100 / fps);
  for (let i = 0; i < frames; i++) {
    paint(stage, i / fps);
    gif.addFrame(stage.ctx.getImageData(0, 0, width, height).data, i === frames - 1 ? 300 : delay);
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

export async function exportVideo({ paint, colours, fontPx, width, height, seconds, onProgress }) {
  const type = videoType();
  if (!type) throw new Error("This browser cannot record video. Try the GIF instead.");
  const canvas = document.createElement("canvas");
  canvas.className = "offstage";
  document.body.append(canvas);
  const stage = new Stage(canvas, { width, height });
  stage.setColours(colours);
  stage.resize(fontPx);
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
