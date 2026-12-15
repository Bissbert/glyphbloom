import { KIND_NAMES, KINDS } from "./kinds.js";
import { Stage, scaleFor } from "./stage.js";
import { Garden, WRAP_TALL, WRAP_WIDE, replayGarden, storyGarden, cleanGarden, encodeGarden, gardenFromHash, GARDEN_MAX, LETTER_KINDS } from "./garden.js";
import { PALETTES, colours, mainColour } from "./palettes.js";
import { exportGif, exportVideo, exportStill, canVideo, saveOrShare } from "./export.js";
import { STYLES, tiltOf } from "./style.js";

const $ = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const gifted = gardenFromHash(location.hash);
const viewing = !!gifted;
if (viewing) document.body.classList.replace("build", "view");
// the garden being written is kept on this device, so a reload keeps it
const SAVED = "glyphbloom:garden";
const saved = viewing ? null : (() => { try { return gardenFromHash(`#g=${localStorage.getItem(SAVED) || ""}`); } catch { return null; } })();
const save = (o) => {
  try {
    if (o.text.trim()) localStorage.setItem(SAVED, encodeGarden(o));
    else localStorage.removeItem(SAVED);
  } catch { /* private mode or full */ }
};
let palette = gifted?.palette || saved?.palette || "dusk";
let density = gifted?.density || saved?.density || 11;
let kinds = gifted?.kinds || saved?.kinds || null; // null: every flower

const stage = new Stage($("stage"));
let style = gifted?.style || saved?.style || "upright";
stage.setTilt(tiltOf(style));
let garden = viewing ? replayGarden(gifted.text, kinds) : new Garden();
garden.setKinds(kinds);
let t0 = performance.now();
let last = t0;

function applyColours() {
  stage.setColours(colours(palette, "none"));
  document.querySelector('meta[name="theme-color"]').content = PALETTES[palette].bg;
  document.body.style.background = PALETTES[palette].bg;
}
// The view holds the letters per world unit the garden asks for at this
// density, so a shared garden looks the same on every screen. Slow devices
// drop canvas resolution instead of letters.
let slow = 0, warm = 0, stride = 1, tick = 0;
const relayout = () => {
  stage.density = density;
  const r = $("stage").getBoundingClientRect();
  garden.setWrap(r.height > r.width * 1.15 ? WRAP_TALL : WRAP_WIDE, viewing);
  // a layout pass: keep the eased framing as it is
  const paint = (s) => { const box = garden.box; garden.paint(s, garden.duration ?? 30, { still: true }); if (box) garden.box = box; };
  stage.holdScale(garden.scaleAt(scaleFor(density), stage.view.aspect), paint);
};
function pace(ms) {
  slow = slow * 0.92 + ms * 0.08;
  if (++warm > 40 && slow > 26) {
    warm = 0;
    if (stage.maxDpr > 1.5) {
      stage.maxDpr -= 0.5;
      relayout();
    } else if (stride < 3 && slow > 15 * stride) stride++; // then fewer frames a second
  }
}
// while typing the letters keep their size; once typing pauses they settle
let settle = 0;
let exporting = false; // the live garden rests while an export paints
const relayoutSoon = () => { clearTimeout(settle); settle = setTimeout(relayout, 450); };

function frame(now) {
  if (exporting) return requestAnimationFrame(frame);
  if (++tick % stride) return requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  let t = (now - t0) / 1000;
  const a = performance.now();
  if (viewing) {
    if (reduced.matches) t = garden.duration;
    garden.paint(stage, t, { still: reduced.matches });
  } else {
    garden.step(dt, t);
    garden.paint(stage, t, {
      still: reduced.matches,
      caption: garden.cps.length ? "" : "type in the box to plant letters",
    });
  }
  pace(performance.now() - a);
  requestAnimationFrame(frame);
}

applyColours();
relayout();
new ResizeObserver(relayout).observe($("stage"));
document.fonts?.ready.then(relayout);
requestAnimationFrame(frame);

if (viewing) {
  $("garden-said").textContent = gifted.text;
  $("replay").addEventListener("click", () => (t0 = performance.now()));
  window.addEventListener("hashchange", () => location.reload());
} else {
  setupBuilder();
}

function setupBuilder() {
  const status = (s) => ($("status").textContent = s);
  const words = $("words");
  const now = () => (performance.now() - t0) / 1000;

  const update = () => {
    let text = cleanGarden(words.value);
    if (Array.from(words.value).length > GARDEN_MAX) words.value = text;
    garden.setText(text, now());
    if (reduced.matches) {
      for (const pl of garden.plants) if (pl) pl.born = Math.min(pl.born, now() - 10);
      garden.dying = [];
    }
    $("count").textContent = Array.from(text).length;
    keep();
    relayoutSoon();
  };
  const keep = () => save({ text: cleanGarden(words.value), palette, style, density, kinds });
  words.addEventListener("input", (e) => { if (!e.isComposing) update(); });
  words.addEventListener("compositionend", update);
  $("stage").addEventListener("click", () => words.focus());
  if (saved) {
    words.value = saved.text;
    update();
  }
  if (matchMedia("(pointer: fine)").matches) words.focus();

  const box = $("palettes");
  for (const [k, o] of Object.entries(PALETTES)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(k === palette));
    const i = document.createElement("i");
    i.style.background = o.petal;
    b.append(i, o.label);
    b.addEventListener("click", () => {
      palette = k;
      box.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-checked", String(c === b)));
      applyColours();
      paintDots();
      keep();
    });
    box.append(b);
  }

  // Which flowers the letters may grow. At least one stays on.
  const fbox = $("flowers");
  const on = (k) => !kinds || kinds.includes(k);
  const dots = [];
  const paintDots = () => dots.forEach(([k, i]) => (i.style.background = mainColour(k, palette)));
  const showKinds = () => {
    fbox.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-checked", String(on(c.dataset.kind))));
    $("flower-count").textContent = kinds ? `${kinds.length} of ${LETTER_KINDS.length} flowers` : `all ${LETTER_KINDS.length} flowers`;
    $("flowers-all").hidden = !kinds;
  };
  for (const k of LETTER_KINDS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.dataset.kind = k;
    b.setAttribute("role", "checkbox");
    const i = document.createElement("i");
    dots.push([k, i]);
    b.append(i, KINDS[k].label);
    b.addEventListener("click", () => {
      const list = LETTER_KINDS.filter((x) => (x === k ? !on(x) : on(x)));
      if (!list.length) return status("keep at least one flower.");
      kinds = list.length === LETTER_KINDS.length ? null : list;
      garden.setKinds(kinds);
      showKinds();
      keep();
    });
    fbox.append(b);
  }
  $("flowers-all").addEventListener("click", () => {
    kinds = null;
    garden.setKinds(kinds);
    showKinds();
    keep();
  });
  paintDots();
  showKinds();

  const sbox = $("style");
  for (const [k, o] of Object.entries(STYLES)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(k === style));
    b.textContent = o.label;
    b.addEventListener("click", () => {
      style = k;
      stage.setTilt(tiltOf(k));
      keep();
      sbox.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-checked", String(c === b)));
    });
    sbox.append(b);
  }

  const dens = $("density");
  dens.value = density;
  dens.addEventListener("input", () => {
    density = Math.max(7, Math.min(18, Number(dens.value) || 11));
    keep();
    relayout();
  });

  const text = () => cleanGarden(words.value);
  const need = () => {
    if (text().trim()) return true;
    status("write something first.");
    words.focus();
    return false;
  };

  $("copy").addEventListener("click", async () => {
    if (!need()) return;
    const url = `${location.origin}/garden#g=${encodeGarden({ text: text(), palette, style, density, kinds })}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "a garden for you", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      status("link copied. the words travel inside it, so share it only with them.");
    } catch (e) {
      if (e.name !== "AbortError") status(url);
    }
  });

  $("gather").addEventListener("click", () => {
    if (!need()) return;
    // at most nine heads, in the garden's proportions
    const n = garden.tally();
    // the garden's mix, scaled to a bouquet of at most 12 stems
    const stems = KIND_NAMES.filter((k) => k !== "gyp");
    const heads = stems.reduce((m, k) => m + n[k], 0);
    const k = heads > 12 ? 12 / heads : 1;
    const gift = { gyp: Math.min(8, Math.max(3, n.gyp)), msg: text(), palette, style, density };
    for (const s of stems) gift[s] = n[s] ? Math.max(1, Math.round(n[s] * k)) : 0;
    try { sessionStorage.setItem("garden-gather", JSON.stringify(gift)); } catch { /* private mode */ }
    location.href = "/";
  });

  const bar = document.querySelector(".progress");
  const busy = (on) => {
    $("gif").disabled = $("video").disabled = $("story").disabled = on;
    bar.hidden = !on;
    exporting = on;
    bar.firstElementChild.style.width = "0";
  };
  const progress = (p) => (bar.firstElementChild.style.width = `${Math.round(p * 100)}%`);
  // Exports run until every flower is open, then hold the grown garden
  // swaying in the wind for as long as the "stay in bloom" slider says.
  const holdInput = $("hold"), holdOut = $("hold-out");
  const hold = () => Number(holdInput.value);
  const showHold = () => (holdOut.textContent = `${hold()} s`);
  holdInput.addEventListener("input", showHold);
  showHold();
  const clipLength = (g) => Math.min(30, g.bloomed + hold());

  const clip = () => {
    const g = replayGarden(text(), kinds);
    return { g, seconds: clipLength(g) };
  };

  $("gif").addEventListener("click", async () => {
    if (!need()) return;
    busy(true);
    status("drawing the gif…");
    const { g, seconds } = clip();
    try {
      const blob = await exportGif({
        like: stage, paint: (s, t) => g.paint(s, t), colours: colours(palette, "none"),
        fontPx: 8, width: 600, height: 480, seconds, fps: 12, onProgress: progress,
      });
      await saveOrShare(blob, "letter-garden.gif");
      status(`gif ready, ${(blob.size / 1e6).toFixed(1)} MB.`);
    } catch (e) {
      status(`could not make the gif: ${e.message}`);
    }
    busy(false);
  });

  // A full 9:16 frame of flowers for an Instagram story: a video where the
  // browser can record one, else a still picture of the grown garden.
  $("story").addEventListener("click", async () => {
    if (!need()) return;
    busy(true);
    const g = storyGarden(text(), kinds);
    const seconds = clipLength(g);
    const like = { grid: stage.grid, view: stage.view, target: 0 };
    const opts = {
      like, paint: (s, t) => g.paint(s, t), colours: colours(palette, "none"),
      fontPx: density + 2, width: 1080, height: 1920, seconds, onProgress: progress,
    };
    try {
      if (canVideo()) {
        status(`making the story, ${Math.round(seconds)} seconds long…`);
        const blob = await exportVideo(opts);
        const ext = blob.type.includes("mp4") ? "mp4" : "webm";
        await saveOrShare(blob, `letter-garden-story.${ext}`);
        status(ext === "mp4" ? "story ready." : "story ready (webm). instagram wants mp4: safari makes one.");
      } else {
        const blob = await exportStill({ ...opts, t: g.duration });
        await saveOrShare(blob, "letter-garden-story.png");
        status("story picture ready.");
      }
    } catch (e) {
      status(`could not make the story: ${e.message}`);
    }
    busy(false);
  });

  if (!canVideo()) $("video").hidden = true;
  $("video").addEventListener("click", async () => {
    if (!need()) return;
    busy(true);
    const { g, seconds } = clip();
    status(`making the video, ${Math.round(seconds)} seconds long…`);
    try {
      const blob = await exportVideo({
        like: stage, paint: (s, t) => g.paint(s, t), colours: colours(palette, "none"),
        fontPx: 15, width: 1920, height: 1080, seconds, onProgress: progress,
      });
      const ext = blob.type.includes("mp4") ? "mp4" : "webm";
      await saveOrShare(blob, `letter-garden.${ext}`);
      status(ext === "mp4" ? "video ready." : "video ready (webm). for instagram, save the gif or use safari.");
    } catch (e) {
      status(`could not record: ${e.message}`);
    }
    busy(false);
  });
}
