import { Stage, scaleFor } from "./stage.js";
import { buildBouquet, paintBouquet } from "./bouquet.js";
import { DEFAULTS, sanitise, encode, decode, fromHash } from "./config.js";
import { PALETTES, PAPERS, colours, mainColour } from "./palettes.js";
import { KINDS, GROUPS, MAX_STEMS } from "./kinds.js";
import { STYLES } from "./style.js";
import { loadNoteFont } from "./lettering.js";
import { exportGif, exportVideo, exportStill, canVideo, saveOrShare } from "./export.js";

const $ = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// the bouquet being built is kept on this device, so a reload keeps it
const SAVED = "glyphbloom:bouquet";
const store = {
  load() { try { return decode(localStorage.getItem(SAVED) || ""); } catch { return null; } },
  save(c) { try { localStorage.setItem(SAVED, encode(c)); } catch { /* private mode or full */ } },
  clear() { try { localStorage.removeItem(SAVED); } catch { /* ignore */ } },
};
const gifted = fromHash(location.hash);
const fresh = () => sanitise({ ...DEFAULTS, seed: 1 + Math.floor(Math.random() * 99999) });
// "gather into a bouquet" in the garden hands its flowers over via sessionStorage;
// they start a fresh bouquet, not the one kept on this device
const gathered = gifted ? null : (() => {
  try {
    const g = JSON.parse(sessionStorage.getItem("garden-gather") || "null");
    sessionStorage.removeItem("garden-gather");
    return g && typeof g === "object" ? sanitise({ ...fresh(), ...g }) : null;
  } catch { return null; }
})();
let cfg = gifted || gathered || store.load() || fresh();
const viewing = !!gifted;
if (viewing) document.body.classList.replace("build", "view");

const stage = new Stage($("stage"));
let scene = buildBouquet(cfg);
let t0 = performance.now();

function applyColours() {
  stage.setColours(colours(cfg.palette, cfg.paper, cfg.tints));
  document.querySelector('meta[name="theme-color"]').content = PALETTES[cfg.palette].bg;
  document.body.style.background = PALETTES[cfg.palette].bg;
}

// The view holds the chosen density (letters per bouquet) on every screen.
// Slow devices drop canvas resolution instead, which keeps the same letters.
let slow = 0, warm = 0, stride = 1, tick = 0;
// Exports are portrait frames, so their note looks as it does on a phone.
const PHONE_NOTE = { share: 15 / 390, name: 1.3, top: 0.06 };
const STORY_NOTE = { ...PHONE_NOTE, top: 0.13 };

function relayout() {
  stage.density = cfg.density;
  // the note is set large and a little down from the top, in the builder
  // preview as in the shared view
  const phone = stage.canvas.getBoundingClientRect().width < 600;
  stage.textPx = phone ? 15 : 17;
  stage.nameScale = 1.3;
  stage.textTop = phone ? 0.06 : 0.045;
  stage.holdScale(scaleFor(cfg.density), (s) => paintBouquet(s, scene, 0, true));
}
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

function restart() {
  t0 = performance.now();
}

function frame(now) {
  if (++tick % stride) return requestAnimationFrame(frame);
  const still = reduced.matches;
  const t = still ? 30 : (now - t0) / 1000;
  const a = performance.now();
  paintBouquet(stage, scene, t, still);
  // a longer note or a new name takes rows: find the font size again
  if (Math.abs(stage.view.scale / stage.target - 1) > 0.03 && stage.fontPx > 2.6 && stage.fontPx < 63) relayout();
  pace(performance.now() - a);
  requestAnimationFrame(frame);
}

applyColours();
relayout();
new ResizeObserver(relayout).observe($("stage"));
document.fonts?.ready.then(relayout);
loadNoteFont().then(relayout);
requestAnimationFrame(frame);
$("note-text").textContent = [cfg.to && `For ${cfg.to}.`, cfg.msg, cfg.from && `From ${cfg.from}.`].filter(Boolean).join(" ");

$("replay").addEventListener("click", restart);
window.addEventListener("hashchange", () => location.reload());

if (!viewing) setupBuilder();

function setupBuilder() {
  const status = (s) => ($("status").textContent = s);
  const sync = () => {
    $("preview").href = `/#b=${encode(cfg)}`;
    store.save(cfg);
    history.replaceState(null, "", "/");
  };

  for (const id of ["to", "msg", "from"]) {
    const el = $(id);
    el.value = cfg[id];
    el.addEventListener("input", () => {
      cfg = sanitise({ ...cfg, [id]: el.value });
      scene.cfg = cfg;
      $("note-text").textContent = "";
      sync();
    });
  }

  // flower editor: a count and a colour for every kind, grouped
  const isStem = (k) => KINDS[k].place === "head" || KINDS[k].place === "spike";
  const stems = () => Object.keys(KINDS).filter(isStem).reduce((n, k) => n + cfg[k], 0);
  const rows = {};
  const refresh = () => {
    const mono = cfg.palette === "phosphor";
    for (const [k, r] of Object.entries(rows)) {
      r.out.value = cfg[k];
      r.colour.value = mainColour(k, cfg.palette, cfg.tints);
      r.colour.disabled = mono;
      r.reset.hidden = !cfg.tints[k] || mono;
      r.row.classList.toggle("on", cfg[k] > 0);
    }
    for (const d of $("kinds").querySelectorAll("details")) {
      const n = [...d.querySelectorAll(".kind")].reduce((m, r) => m + cfg[r.dataset.key], 0);
      d.querySelector("summary small").textContent = n ? String(n) : "";
    }
    const n = stems();
    $("stems").textContent = `${n} of ${MAX_STEMS} stems` + (mono ? " · phosphor is one colour" : "");
    $("mix").textContent = Object.keys(rows).filter((k) => cfg[k] > 0).map((k) => `${cfg[k]} ${KINDS[k].label}`).join(" · ");
  };
  const setTint = (k, hex) => {
    const tints = { ...cfg.tints };
    if (hex) tints[k] = hex;
    else delete tints[k];
    cfg = sanitise({ ...cfg, tints });
    scene.cfg = cfg;
    applyColours();
    refresh();
    sync();
  };
  for (const group of GROUPS) {
    const d = document.createElement("details");
    d.className = "group";
    const sum = document.createElement("summary");
    sum.append(group, document.createElement("small"));
    d.append(sum);
    for (const [k, o] of Object.entries(KINDS)) {
      if (o.group !== group) continue;
      const row = document.createElement("div");
      row.className = "kind";
      row.dataset.key = k;
      row.innerHTML = `<label class="swatch" title="colour of the ${o.label}"><input type="color" aria-label="colour of the ${o.label}"></label>`
        + `<span class="name">${o.label}</span>`
        + `<button type="button" class="reset" aria-label="default colour for ${o.label}" title="default colour">↺</button>`
        + `<button type="button" data-d="-1" aria-label="fewer ${o.label}">−</button><output>0</output>`
        + `<button type="button" data-d="1" aria-label="more ${o.label}">+</button>`;
      const colour = row.querySelector("input");
      const reset = row.querySelector(".reset");
      rows[k] = { row, colour, reset, out: row.querySelector("output") };
      colour.addEventListener("input", () => setTint(k, colour.value));
      reset.addEventListener("click", () => setTint(k, null));
      for (const b of row.querySelectorAll("[data-d]")) {
        b.addEventListener("click", () => {
          const step = Number(b.dataset.d);
          if (step > 0 && isStem(k) && stems() >= MAX_STEMS) {
            status(`a bouquet holds up to ${MAX_STEMS} stems`);
            return;
          }
          cfg = sanitise({ ...cfg, [k]: cfg[k] + step });
          scene = buildBouquet(cfg);
          restart();
          refresh();
          sync();
        });
      }
      d.append(row);
    }
    d.open = [...d.querySelectorAll(".kind")].some((r) => cfg[r.dataset.key] > 0);
    $("kinds").append(d);
  }
  refresh();

  // two steps, so one stray click does not lose the bouquet
  let sure = 0;
  $("restart").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!sure) {
      b.textContent = "sure? click again";
      sure = setTimeout(() => { sure = 0; b.textContent = "start over"; }, 4000);
      return;
    }
    store.clear();
    location.reload();
  });

  $("shuffle").addEventListener("click", () => {
    cfg = sanitise({ ...cfg, seed: 1 + Math.floor(Math.random() * 99999) });
    scene = buildBouquet(cfg);
    restart();
    sync();
  });

  const chips = (el, options, key, swatch) => {
    el.replaceChildren();
    for (const [k, o] of Object.entries(options)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(cfg[key] === k));
      if (swatch) {
        const i = document.createElement("i");
        i.style.background = swatch(o);
        b.append(i);
      }
      b.append(o.label);
      b.addEventListener("click", () => {
        cfg = sanitise({ ...cfg, [key]: k });
        el.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-checked", String(c === b)));
        scene = buildBouquet(cfg);
        applyColours();
        refresh();
        sync();
      });
      el.append(b);
    }
  };
  chips($("palettes"), PALETTES, "palette", (p) => p.petal);
  chips($("papers"), PAPERS, "paper", (p) => p.wrap || "transparent");
  chips($("glyphs"), {
    classic: { label: ".:+#@" }, fine: { label: "fine" }, blocks: { label: "░▒▓" },
    dots: { label: "·*o" }, name: { label: "their name" },
  }, "glyphs");
  chips($("style"), STYLES, "style");

  const dens = $("density");
  dens.value = cfg.density;
  dens.addEventListener("input", () => {
    cfg = sanitise({ ...cfg, density: Number(dens.value) });
    relayout();
    sync();
  });
  const spin = $("spin");
  spin.setAttribute("aria-pressed", String(cfg.spin));
  spin.addEventListener("click", () => {
    cfg = sanitise({ ...cfg, spin: !cfg.spin });
    spin.setAttribute("aria-pressed", String(cfg.spin));
    scene.cfg = cfg;
    sync();
  });

  $("copy").addEventListener("click", async () => {
    const url = `${location.origin}/#b=${encode(cfg)}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "flowers for you", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      status("link copied. it carries your note, so share it only with them.");
    } catch (e) {
      if (e.name !== "AbortError") status(url);
    }
  });

  const bar = document.querySelector(".progress");
  const busy = (on) => {
    $("gif").disabled = $("video").disabled = $("story").disabled = on;
    bar.hidden = !on;
    bar.firstElementChild.style.width = "0";
  };
  const progress = (p) => (bar.firstElementChild.style.width = `${Math.round(p * 100)}%`);
  let cached = null;
  const fileBase = () => `flowers${cfg.to ? "-for-" + cfg.to.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : ""}`;

  $("gif").addEventListener("click", async () => {
    busy(true);
    status("drawing the gif…");
    cached = buildBouquet(cfg);
    try {
      const blob = await exportGif({
        like: stage, note: PHONE_NOTE, paint: (s, t) => paintBouquet(s, cached, t), colours: colours(cfg.palette, cfg.paper, cfg.tints),
        fontPx: 8, width: 480, height: 600, seconds: 9, fps: 12, onProgress: progress,
      });
      await saveOrShare(blob, `${fileBase()}.gif`);
      status(`gif ready, ${(blob.size / 1e6).toFixed(1)} MB.`);
    } catch (e) {
      status(`could not make the gif: ${e.message}`);
    }
    busy(false);
  });

  // a full 9:16 frame for an Instagram story, the note clear of the story's top bar:
  // a video where the browser can record one, else a still of the open bouquet
  $("story").addEventListener("click", async () => {
    busy(true);
    cached = buildBouquet(cfg);
    const opts = {
      like: stage, note: STORY_NOTE, paint: (s, t) => paintBouquet(s, cached, t), colours: colours(cfg.palette, cfg.paper, cfg.tints),
      fontPx: 15, width: 1080, height: 1920, seconds: 10, onProgress: progress,
    };
    try {
      if (canVideo()) {
        status("making the story…");
        const blob = await exportVideo(opts);
        const ext = blob.type.includes("mp4") ? "mp4" : "webm";
        await saveOrShare(blob, `${fileBase()}-story.${ext}`);
        status(ext === "mp4" ? "story ready." : "story ready (webm). instagram wants mp4: safari makes one.");
      } else {
        const blob = await exportStill({ ...opts, t: 10 });
        await saveOrShare(blob, `${fileBase()}-story.png`);
        status("story picture ready.");
      }
    } catch (e) {
      status(`could not make the story: ${e.message}`);
    }
    busy(false);
  });

  if (!canVideo()) $("video").hidden = true;
  $("video").addEventListener("click", async () => {
    busy(true);
    status("making the video…");
    cached = buildBouquet(cfg);
    try {
      const blob = await exportVideo({
        like: stage, note: PHONE_NOTE, paint: (s, t) => paintBouquet(s, cached, t), colours: colours(cfg.palette, cfg.paper, cfg.tints),
        fontPx: 15, width: 1080, height: 1350, seconds: 10, onProgress: progress,
      });
      const ext = blob.type.includes("mp4") ? "mp4" : "webm";
      await saveOrShare(blob, `${fileBase()}.${ext}`);
      status(ext === "mp4" ? "video ready." : "video ready (webm). for instagram, save the gif or use safari.");
    } catch (e) {
      status(`could not record: ${e.message}`);
    }
    busy(false);
  });


  sync();
}
