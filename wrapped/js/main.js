// The player: shows one slide at a time like stories. Tap the right side to go
// forward, the left side to go back, press and hold to pause.

import { settings, slides } from "./slides.js?wall=17";
import { comment, decor, kinds, readyAfter } from "./kinds.js?wall=14";
import * as music from "./music.js";

const player = document.getElementById("player");
const startScreen = document.getElementById("start");
const startForm = document.getElementById("start-form");
const startAnswer = document.getElementById("start-answer");
const startError = document.getElementById("start-error");
const stage = document.getElementById("stage");
const barsBox = document.getElementById("bars");

const GATE_ANSWER = "andrewcini";

const HOLD_MS = 220;
// Must match the length of the .in-* animations in css/wrapped.css.
const TRANSITION_MS = 850;
// Forward transitions, used in turn when a slide does not name its own.
const TRANSITIONS = ["circle", "rise", "wipe", "zoom", "split"];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Switches for working on it, used by admin.html. None are needed to watch it.
//   ?autostart      skip the tap-to-start screen (no sound until a tap)
//   ?hold           stay on each slide until tapped
//   ?mute           no songs
//   ?transition=x   use transition x for every forward move
const params = new URLSearchParams(location.search);
const dev = {
  autostart: params.has("autostart"),
  hold: params.has("hold"),
  transition: params.get("transition"),
};
music.setMuted(params.has("mute"));

// Slides marked `branch` are only reached from a button, never by tapping on.
const firstBranch = slides.findIndex((s) => s.branch);
const lastMain = firstBranch < 0 ? slides.length - 1 : firstBranch - 1;

const bars = slides.slice(0, lastMain + 1).map(() => {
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
let current = null;
let cleanup = 0;

function durationOf(slide) {
  return (slide.duration ?? settings.duration) * 1000;
}

function songAt(i) {
  return slides[i].song ?? "none";
}

// A tap forward or back. A branch slide only steps back, to the slide it
// names in `back`.
function step(by, origin) {
  const slide = slides[index];
  // A slide that plays in steps (the opening) takes forward taps until it's done.
  if (by > 0 && current?.querySelector(".content")?.skip?.()) return;
  if (!slide.branch) {
    if (index + by <= lastMain) show(index + by, origin);
    return;
  }
  const back = slides.findIndex((s) => s.id === slide.back);
  if (by < 0) show(back < 0 ? lastMain : back, origin);
}

// origin is where the circle transition grows from, in pixels within the player.
// forced names a transition to use even when the slide is shown again.
function show(i, origin, forced) {
  const from = index;
  index = Math.max(0, Math.min(slides.length - 1, i));
  if (current && index === from && i !== from && !forced) return;
  elapsed = 0;
  const slide = slides[index];
  const render = kinds[slide.kind];
  const page = document.createElement("section");
  page.className = `slide kind-${slide.kind} theme-${slide.theme || "dark"}`;
  if (slide.id) page.id = slide.id;
  page.append(decor(slide), render ? render(slide) : missingKind(slide));
  const quip = comment(slide);
  if (quip) {
    page.append(quip);
    page.classList.add("has-quip");
  }
  const next = nextHint(slide, index);
  if (next) page.append(next);

  const direction = Math.sign(index - from);
  const old = current;
  finishTransition();
  if (old && (direction || forced) && !reducedMotion.matches) {
    const auto = dev.transition || slide.transition || TRANSITIONS[index % TRANSITIONS.length];
    const type = forced === "auto" ? auto : forced || (direction < 0 ? "back" : auto);
    const rect = player.getBoundingClientRect();
    page.style.setProperty("--x", (origin ? origin.x : rect.width / 2) + "px");
    page.style.setProperty("--y", (origin ? origin.y : rect.height * 0.6) + "px");
    page.style.setProperty("--d", "0.35s");
    page.classList.add("in-" + type);
    old.classList.add("out-" + type);
    stage.append(page);
    cleanup = setTimeout(finishTransition, TRANSITION_MS);
  } else {
    stage.replaceChildren(page);
  }
  current = page;

  bars.forEach((fill, j) => (fill.style.width = j < index || slide.branch ? "100%" : "0%"));
  history.replaceState(null, "", "#" + (slide.id || index));
  music.playFor(songAt(index));
  if (parent !== window) parent.postMessage({ event: "slide", index }, location.origin);
}

// Show a slide straight away, without a transition.
function jump(i) {
  current = null;
  show(i);
}

// Drop the slide that was leaving, so quick taps never stack pages up.
function finishTransition() {
  clearTimeout(cleanup);
  for (const child of [...stage.children]) {
    if (child === current) child.className = child.className.replace(/\bin-\S+/g, "").trim();
    else child.remove();
  }
}

// A small arrow at the bottom right once a slide is ready for the next tap.
// Slides that move on with a button of their own don't get one.
function nextHint(slide, i) {
  if (slide.branch || i >= lastMain || slide.kind === "ask" || slide.letter) return null;
  const hint = document.createElement("div");
  hint.className = "next-hint";
  hint.setAttribute("aria-hidden", "true");
  hint.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
  const ready = Math.max(readyAfter(slide), slide.comment?.say ? (slide.comment.at ?? readyAfter(slide)) + 0.6 : 0);
  hint.style.setProperty("--ready", ready + "s");
  return hint;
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
  if (!paused && !dev.hold && length > 0) {
    elapsed += dt;
    if (elapsed >= length && index < lastMain) show(index + 1);
    else elapsed = Math.min(elapsed, length);
  }
  const fill = bars[index];
  if (fill) fill.style.width = length > 0 ? (elapsed / length) * 100 + "%" : "100%";
  requestAnimationFrame(tick);
}

// Taps and holds. Buttons and links inside a slide work normally.
let downAt = 0;
let downX = 0;
let downY = 0;
let holdTimer = 0;
function release() {
  downAt = 0;
  paused = false;
  clearTimeout(holdTimer);
  player.classList.remove("paused", "held");
  music.setPaused(false);
}
player.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button, a, input, [data-play]")) return;
  downAt = performance.now();
  downX = event.clientX;
  downY = event.clientY;
  paused = true;
  player.classList.add("paused");
  holdTimer = setTimeout(() => {
    player.classList.add("held");
    music.setPaused(true);
  }, HOLD_MS);
});
player.addEventListener("pointerup", (event) => {
  if (!downAt) return;
  const held = performance.now() - downAt;
  release();
  if (held > HOLD_MS) return;
  const rect = player.getBoundingClientRect();
  const origin = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  const dx = event.clientX - downX;
  // A vertical drag is scrolling a list, not a tap.
  if (Math.abs(dx) <= 50 && Math.abs(event.clientY - downY) > 30) return;
  if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1, origin);
  else step(event.clientX - rect.left < rect.width / 3 ? -1 : 1, origin);
});
player.addEventListener("pointercancel", () => downAt && release());
player.addEventListener("contextmenu", (event) => event.preventDefault());

// A button inside a slide that moves on, like the twin's "Open it". The next
// slide grows out of the button.
document.addEventListener("wrapped:next", (event) => {
  const rect = player.getBoundingClientRect();
  const btn = event.detail.getBoundingClientRect();
  const origin = { x: btn.left - rect.left + btn.width / 2, y: btn.top - rect.top + btn.height / 2 };
  show(index + 1, origin, "circle");
});

// A button that jumps to a slide by id, like the answers to the question.
document.addEventListener("wrapped:goto", (event) => {
  const to = slides.findIndex((s) => s.id === event.detail.id);
  if (to < 0) return console.warn("No slide with id", event.detail.id);
  const rect = player.getBoundingClientRect();
  const btn = event.detail.from.getBoundingClientRect();
  const origin = { x: btn.left - rect.left + btn.width / 2, y: btn.top - rect.top + btn.height / 2 };
  show(to, origin, "circle");
});

document.addEventListener("keydown", (event) => {
  if (!startScreen.hidden || event.target.closest?.("input, [data-play]")) return;
  if (event.key === "ArrowRight" || event.key === " ") step(1);
  if (event.key === "ArrowLeft") step(-1);
});

document.addEventListener("visibilitychange", () => {
  last = performance.now();
  if (startScreen.hidden) music.setPaused(document.hidden);
});

// Open on a given slide: ?slide=coffee, or #coffee, or #3.
const wanted = new URLSearchParams(location.search).get("slide") || location.hash.slice(1);
const found = slides.findIndex((s) => s.id === wanted);
const initial = found >= 0 ? found : /^\d+$/.test(wanted) ? Number(wanted) : 0;
// A direct link to the wall shouldn't download and run a whole tour behind
// the start screen, then immediately build a second one on the first tap.
if (!dev.autostart && slides[initial]?.tour) index = initial;
else show(initial);
requestAnimationFrame(tick);

// Commands from admin.html when it shows this page in its preview.
addEventListener("message", (event) => {
  if (event.origin !== location.origin) return;
  const { cmd, index: to, transition, on } = event.data || {};
  if (cmd === "go") {
    if (!transition) return jump(to);
    // To see a transition into the slide already showing, step off it first.
    if (to === index) jump(to > 0 ? to - 1 : to + 1);
    setTimeout(() => show(to, null, transition), to === index ? 500 : 0);
  }
  if (cmd === "next") step(1);
  if (cmd === "prev") step(-1);
  if (cmd === "replay") jump(index);
  if (cmd === "hold") dev.hold = on;
  if (cmd === "transition") dev.transition = transition || null;
});

if (dev.autostart) {
  startScreen.hidden = true;
  paused = false;
  music.start();
}

// Phones only allow sound after a tap/submit, so nothing starts until she
// passes the gate. The start screen opens like an iris from the submit button.
function openStart(originEl) {
  if (startScreen.classList.contains("opening")) return;
  const rect = originEl?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : innerHeight / 2;
  startAnswer?.blur();
  startScreen.style.setProperty("--x", x + "px");
  startScreen.style.setProperty("--y", y + "px");
  startScreen.classList.add("opening");
  music.start();
  current = null;
  show(index);
  paused = false;
  setTimeout(() => (startScreen.hidden = true), reducedMotion.matches ? 0 : 900);
}

startAnswer?.addEventListener("input", () => {
  startError.textContent = "";
});

startForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (startScreen.classList.contains("opening")) return;
  const guess = startAnswer.value.trim().toLowerCase();
  if (guess === GATE_ANSWER) {
    startError.textContent = "";
    openStart(event.submitter || startForm.querySelector("button[type=submit]"));
    return;
  }
  startError.textContent = guess ? "Not Rawan! Get out of here!!!" : "Answer the question first!";
  startAnswer.classList.remove("shake");
  void startAnswer.offsetWidth;
  startAnswer.classList.add("shake");
  startAnswer.focus();
});
