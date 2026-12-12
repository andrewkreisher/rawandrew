// Side-by-side / single-phone review page for comparing the new Living Wall
// variant against the current Camera roll wall slide.

import { slides } from "./slides.js";
import { decor, kinds, readyAfter } from "./kinds.js";

const base = slides.find((s) => s.id === "us") || slides.find((s) => s.kind === "wall") || {
  kind: "wall",
  theme: "dark",
  kicker: "Camera roll",
  title: "12 months of us",
  sub: "TODO: and counting.",
  photos: 12,
};

// For the legacy 1-per-month Polaroid timeline comparison, pick the first photo
// of each month if the slide has multiple dated photos per month.
function firstPerMonth(photos) {
  if (!Array.isArray(photos) || photos.length <= 12) return photos;
  const seen = new Set();
  const out = [];
  for (const p of photos) {
    const key = typeof p === "string" ? p : String(p.date || "").slice(0, 7);
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    out.push(p);
  }
  return out;
}

const variants = {
  living: {
    ...base,
    kicker: base.kicker || "Our year",
    timeline: false,
    tour: true,
  },
  current: {
    ...base,
    kicker: "Camera roll",
    photos: firstPerMonth(base.photos),
    timeline: true,
    tour: false,
  },
};

const main = document.getElementById("compare-main");
const tabs = [...document.querySelectorAll("[data-variant]")];
const panes = {
  living: document.querySelector('[data-pane="living"]'),
  current: document.querySelector('[data-pane="current"]'),
};
const players = {
  living: document.getElementById("player-living"),
  current: document.getElementById("player-current"),
};
const stages = {
  living: document.getElementById("stage-living"),
  current: document.getElementById("stage-current"),
};
const layoutBtn = document.getElementById("layout-toggle");
const replayBtn = document.getElementById("replay");

const wide = matchMedia("(min-width: 860px)");
const params = new URLSearchParams(location.search);
let active = params.get("variant") === "current" ? "current" : "living";
let sideBySide = params.has("side") ? params.get("side") !== "0" : wide.matches;

const mountedAt = { living: 0, current: 0 };

function mount(key) {
  const slide = variants[key];
  const page = document.createElement("section");
  page.className = `slide kind-${slide.kind} theme-${slide.theme || "dark"}`;
  page.append(decor(slide), kinds[slide.kind](slide));

  const hint = document.createElement("div");
  hint.className = "tap-hint";
  hint.setAttribute("aria-hidden", "true");
  hint.innerHTML = "Replay <span>↻</span>";
  hint.style.setProperty("--ready", readyAfter(slide) + "s");
  page.append(hint);

  mountedAt[key] = performance.now();
  players[key].classList.remove("held");
  stages[key].replaceChildren(page);
}

function syncView() {
  const both = sideBySide && wide.matches;
  main.classList.toggle("side-by-side", both);
  layoutBtn.classList.toggle("is-on", both);
  layoutBtn.textContent = both ? "Single view" : "Side-by-side";

  for (const tab of tabs) {
    const selected = !both && tab.dataset.variant === active;
    tab.setAttribute("aria-selected", String(selected));
  }

  panes.living.hidden = !both && active !== "living";
  panes.current.hidden = !both && active !== "current";

  if (both) {
    mount("living");
    mount("current");
  } else {
    stages[active === "living" ? "current" : "living"].replaceChildren();
    mount(active);
  }
}

function setVariant(key) {
  active = key;
  if (sideBySide && wide.matches) sideBySide = false;
  const url = new URL(location.href);
  url.searchParams.set("variant", key);
  history.replaceState(null, "", url);
  syncView();
}

for (const tab of tabs) {
  tab.addEventListener("click", () => setVariant(tab.dataset.variant));
}

layoutBtn.addEventListener("click", () => {
  sideBySide = !sideBySide;
  syncView();
});

replayBtn.addEventListener("click", () => {
  if (sideBySide && wide.matches) {
    mount("living");
    mount("current");
  } else {
    mount(active);
  }
});

// Press and hold inside a phone frame to pause; quick tap on the hint replays.
for (const [key, box] of Object.entries(players)) {
  let downAt = 0;
  let timer = 0;
  const release = () => {
    downAt = 0;
    clearTimeout(timer);
    box.classList.remove("held");
  };
  box.addEventListener("pointerdown", () => {
    downAt = performance.now();
    timer = setTimeout(() => box.classList.add("held"), 180);
  });
  box.addEventListener("pointerup", () => {
    if (!downAt) return;
    const held = performance.now() - downAt;
    release();
    const readyMs = readyAfter(variants[key]) * 1000;
    if (held <= 180 && performance.now() - mountedAt[key] >= readyMs) mount(key);
  });
  box.addEventListener("pointercancel", release);
  box.addEventListener("contextmenu", (e) => e.preventDefault());
}

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === "1") setVariant("living");
  else if (event.key === "2") setVariant("current");
  else if (event.key === "r" || event.key === "R") replayBtn.click();
  else if (event.key === " ") {
    event.preventDefault();
    const visible = sideBySide && wide.matches ? ["living", "current"] : [active];
    const shouldHold = !players[visible[0]].classList.contains("held");
    for (const k of visible) players[k].classList.toggle("held", shouldHold);
  }
});

wide.addEventListener("change", syncView);
syncView();
