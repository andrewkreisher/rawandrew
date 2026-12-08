// The player: shows one slide at a time like stories. Tap the right side to go
// forward, the left side to go back, press and hold to pause.

import { settings, slides } from "./slides.js";
import { kinds } from "./kinds.js";
import * as music from "./music.js";

const player = document.getElementById("player");
const startScreen = document.getElementById("start");
const stage = document.getElementById("stage");
const barsBox = document.getElementById("bars");

const HOLD_MS = 220;

const bars = slides.map(() => {
  const bar = document.createElement("div");
  bar.className = "bar";
  bar.append(document.createElement("i"));
  barsBox.append(bar);
  return bar.firstChild;
});

let index = 0;
let elapsed = 0;
let paused = true;
let last = performance.now();

function durationOf(slide) {
  return (slide.duration ?? settings.duration) * 1000;
}

// The song of the nearest slide at or before i that names one.
function songAt(i) {
  for (let j = i; j >= 0; j--) if (slides[j].song !== undefined) return slides[j].song;
  return "none";
}

function show(i) {
  index = Math.max(0, Math.min(slides.length - 1, i));
  elapsed = 0;
  const slide = slides[index];
  const render = kinds[slide.kind];
  const page = document.createElement("section");
  page.className = `slide kind-${slide.kind} theme-${slide.theme || "dark"}`;
  page.append(render ? render(slide) : missingKind(slide));
  stage.replaceChildren(page);
  bars.forEach((fill, j) => (fill.style.width = j < index ? "100%" : "0%"));
  history.replaceState(null, "", "#" + (slide.id || index));
  music.playFor(songAt(index));
}

function missingKind(slide) {
  const box = document.createElement("div");
  box.className = "content";
  box.textContent = `No kind called "${slide.kind}" in js/kinds.js`;
  return box;
}

function tick(now) {
  const dt = now - last;
  last = now;
  const length = durationOf(slides[index]);
  if (!paused && length > 0) {
    elapsed += dt;
    if (elapsed >= length && index < slides.length - 1) show(index + 1);
    else elapsed = Math.min(elapsed, length);
  }
  const fill = bars[index];
  fill.style.width = length > 0 ? (elapsed / length) * 100 + "%" : "100%";
  requestAnimationFrame(tick);
}

// Taps and holds. Buttons and links inside a slide work normally.
let downAt = 0;
let downX = 0;
let holdTimer = 0;
function release() {
  downAt = 0;
  paused = false;
  clearTimeout(holdTimer);
  player.classList.remove("paused");
  music.setPaused(false);
}
player.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button, a, input")) return;
  downAt = performance.now();
  downX = event.clientX;
  paused = true;
  player.classList.add("paused");
  holdTimer = setTimeout(() => music.setPaused(true), HOLD_MS);
});
player.addEventListener("pointerup", (event) => {
  if (!downAt) return;
  const held = performance.now() - downAt;
  release();
  if (held > HOLD_MS) return;
  const dx = event.clientX - downX;
  if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
  else show(index + (event.clientX < window.innerWidth / 3 ? -1 : 1));
});
player.addEventListener("pointercancel", () => downAt && release());
player.addEventListener("contextmenu", (event) => event.preventDefault());

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight" || event.key === " ") show(index + 1);
  if (event.key === "ArrowLeft") show(index - 1);
});

document.addEventListener("visibilitychange", () => {
  last = performance.now();
  if (startScreen.hidden) music.setPaused(document.hidden);
});

// Open on a given slide: ?slide=coffee, or #coffee, or #3.
const wanted = new URLSearchParams(location.search).get("slide") || location.hash.slice(1);
const found = slides.findIndex((s) => s.id === wanted);
show(found >= 0 ? found : /^\d+$/.test(wanted) ? Number(wanted) : 0);
requestAnimationFrame(tick);

// Phones only allow sound after a tap, so nothing starts until this one.
startScreen.addEventListener("click", () => {
  startScreen.hidden = true;
  paused = false;
  music.start();
  show(index);
});
