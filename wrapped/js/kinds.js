// One function per slide kind. Each takes the slide's object from slides.js
// and returns the element to show. To add a kind, add a function here and
// style it in css/wrapped.css under .kind-<name>.

import { crossword, krillion } from "./games.js";

export const kinds = {
  crossword,
  krillion,

  title(s) {
    return wrap(
      el("p", "kicker", s.kicker),
      words("h1", "big", s.title),
      el("p", "sub", s.sub),
    );
  },

  stat(s) {
    return wrap(
      el("p", "kicker", s.kicker),
      countUp(el("div", "number", ""), s.number),
      el("p", "unit", s.unit),
      el("p", "label", s.label),
      el("p", "note", s.note),
    );
  },

  compare(s) {
    const side = (part) =>
      el("div", "side", countUp(el("div", "number", ""), part.number), el("p", "label", part.label));
    const left = side(s.left);
    const right = side(s.right);
    const a = Number(s.left.number) || 0;
    const b = Number(s.right.number) || 0;
    const fills = [el("i", "fill"), el("i", "fill")];
    setTimeout(() => {
      fills[0].style.flexGrow = a + b ? a / (a + b) : 0.5;
      fills[1].style.flexGrow = a + b ? b / (a + b) : 0.5;
      if (a !== b) (a > b ? left : right).classList.add("win");
    }, COUNT_DELAY);
    return wrap(
      el("p", "kicker", s.kicker),
      words("h2", "title", s.title),
      el("div", "sides", left, el("div", "vs", "vs"), right),
      el("div", "meter", ...fills),
      el("p", "note", s.note),
    );
  },

  list(s) {
    const items = s.items.map((item, i) => {
      const row = el(
        "li",
        "row",
        el("span", "rank", String(i + 1)),
        el("div", "", el("p", "name", item.name), el("p", "detail", item.detail)),
      );
      row.style.setProperty("--i", i);
      return row;
    });
    return wrap(el("p", "kicker", s.kicker), words("h2", "title", s.title), el("ol", "rows", ...items));
  },

  top5(s) {
    const { node: opener, wait } = intro(s.message);
    const items = s.items.slice(0, 5).map(asItem);
    const rows = items.map((item, i) => {
      const blank = () => el("div", "art blank", (item.name || "?").trim().charAt(0).toUpperCase());
      const art = item.img ? el("img", "art") : blank();
      if (item.img) {
        art.src = item.img;
        art.alt = "";
        art.onerror = () => art.replaceWith(blank());
      }
      const count =
        item.number == null ? null : el("p", "count", el("b", "", String(item.number)), el("span", "", s.unit));
      const row = el(
        "li",
        i === 0 ? "pick first" : "pick",
        el("span", "rank", String(i + 1)),
        art,
        el("div", "words", el("p", "name", item.name), el("p", "detail", item.detail)),
        count,
      );
      const order = s.countdown ? items.length - 1 - i : i;
      row.style.animationDelay = `calc(var(--d, 0s) + var(--wait, 0s) + ${TOP5_START + order * TOP5_GAP}s)`;
      return row;
    });
    const content = wrap(el("p", "kicker", s.kicker), words("h2", "title", s.title), el("ol", "picks", ...rows));
    content.style.setProperty("--wait", wait + "s");
    return fragment(opener, content);
  },

  metric(s) {
    const { node: opener, wait } = intro(s.message);
    const items = s.items.map(asItem);
    const rows = items.map((item, i) => {
      const row = el(
        "li",
        "entry",
        el("span", "rank", String(i + 1)),
        el("div", "words", el("p", "name", item.name), el("p", "detail", item.detail)),
      );
      row.style.setProperty("--i", Math.min(i, 8));
      return row;
    });
    const total = s.number ?? items.length;
    const content = wrap(
      el("p", "kicker", s.kicker),
      el("div", "headline", countUp(el("div", "number", ""), total, wait * 1000), el("p", "unit", s.unit)),
      el("ol", "scroller", ...rows),
    );
    content.style.setProperty("--wait", wait + "s");
    return fragment(opener, content);
  },

  twin(s) {
    const { node: opener, wait } = intro(s.message);
    const pair = el("div", "pair", el("i", "you"), el("i", "them"));
    pair.setAttribute("aria-hidden", "true");
    const facts = (s.facts || []).map((fact) => el("div", "fact", el("dt", "", fact.label), el("dd", "", fact.value)));
    const content = wrap(
      el("p", "kicker", s.kicker),
      pair,
      words("h2", "who", `A ${s.age}-year-old in ${s.place}`),
      facts.length ? el("dl", "facts", ...facts) : null,
      el("p", "note", s.note),
    );
    content.style.setProperty("--wait", wait + "s");
    return fragment(opener, content);
  },

  text(s) {
    return wrap(el("p", "kicker", s.kicker), words("p", "quote", s.text, 110), el("p", "note", s.note));
  },

  photo(s) {
    const img = el("img", "pic");
    img.src = s.src;
    img.alt = s.caption || "";
    img.onerror = () => img.replaceWith(el("div", "pic missing", "Missing photo:\n" + s.src));
    return wrap(el("figure", "frame", img, el("figcaption", "caption", s.caption)));
  },

  wall(s) {
    const photos = wallPhotos(s.photos);
    if (s.tour) return wallTour(s, photos);

    const total = photos.length;
    const parts = document.createDocumentFragment();

    // With `timeline: true` the photos first arrive one by one along a line,
    // then fly into the wall. `wait` is when the wall starts, in seconds.
    let wait = 0;
    if (s.timeline) {
      const built = timeline(photos, s.kicker);
      wait = built.wait;
      parts.append(built.node);
    }

    const shapes = ["tall", "square", "wide", "tall", "square"];
    const columns = [];
    let n = 0;
    for (let c = 0; c < 4; c++) {
      const strip = el("div", "strip");
      // Each column holds its photos twice, so it can scroll forever without a seam.
      for (let copy = 0; copy < 2; copy++) {
        for (let r = 0; r < 9; r++) {
          const k = (c * 9 + r * 4) % total;
          const tile = wallTile(photos[k], k, shapes[(c + r) % shapes.length]);
          tile.style.setProperty("--fx", (Math.random() - 0.5) * 900 + "px");
          tile.style.setProperty("--fy", (Math.random() - 0.5) * 1200 + "px");
          tile.style.setProperty("--fr", (Math.random() - 0.5) * 120 + "deg");
          tile.style.setProperty("--i", n++);
          strip.append(tile);
        }
      }
      columns.push(el("div", "col", strip));
    }
    const wall = el("div", "wall", ...columns);
    wall.setAttribute("aria-hidden", "true");
    const scrim = el("div", "scrim");
    const content = wrap(el("p", "kicker", s.kicker), words("h2", "big", s.title), el("p", "sub", s.sub));
    wall.style.setProperty("--wait", wait + "s");
    scrim.style.setProperty("--wait", wait + "s");
    content.style.setProperty("--wait", (wait && wait + 0.8) + "s");
    parts.append(wall, scrim, content);
    return parts;
  },

  ask(s) {
    const reply = el("p", "reply", "");
    const choose = (text, burst) => (event) => {
      if (burst) hearts(event.currentTarget);
      buttons.remove();
      reply.textContent = text;
      reply.classList.add("shown");
    };
    const yes = el("button", "btn primary", s.yes);
    const no = el("button", "btn", s.no);
    yes.onclick = choose(s.afterYes, true);
    no.onclick = choose(s.afterNo, false);
    const buttons = el("div", "buttons", yes, no);
    return wrap(el("p", "kicker", s.kicker), words("h1", "big", s.title), buttons, reply);
  },
};

// The moving shapes behind a slide. Each kind has a default; a slide can pick
// another with `motif` (see the list at the top of slides.js).
const MOTIFS = {
  title: "burst",
  stat: "rings",
  compare: "stripes",
  list: "blobs",
  top5: "blobs",
  metric: "rings",
  twin: "blobs",
  text: "marquee",
  photo: "blobs",
  ask: "burst",
  wall: "none",
  crossword: "stripes",
  krillion: "none",
};

export function decor(slide) {
  const motif = slide.motif || MOTIFS[slide.kind] || "blobs";
  const box = el("div", "decor decor-" + motif);
  box.setAttribute("aria-hidden", "true");
  if (motif === "marquee") {
    const phrase = (slide.kicker || slide.caption || "Our Wrapped") + " ✦ ";
    for (let r = 0; r < 2; r++) {
      box.append(el("div", "lane", el("span", "", phrase.repeat(6)), el("span", "", phrase.repeat(6))));
    }
  } else if (motif !== "none") {
    const count = { burst: 2, rings: 4, stripes: 2, blobs: 3 }[motif] || 3;
    for (let i = 0; i < count; i++) box.append(el("i"));
  }
  return box;
}

const COUNT_DELAY = 700;
// When the first top-5 pick flies in, and the seconds between picks.
const TOP5_START = 0.9;
const TOP5_GAP = 0.55;

// A line shown on its own before the rest of a slide arrives. `wait` is
// when the rest starts, in seconds.
function intro(message) {
  const wait = introWait(message);
  if (!message) return { node: null, wait };
  const node = el("div", "opener", words("p", "quote", message, 110));
  node.style.setProperty("--leave", wait - 0.5 + "s");
  return { node, wait };
}

function introWait(message) {
  if (!message) return 0;
  return Math.min(4.5, 1.6 + String(message).split(/\s+/).length * 0.18);
}

function asItem(item) {
  return typeof item === "string" ? { name: item } : item;
}

function fragment(...nodes) {
  const box = document.createDocumentFragment();
  for (const node of nodes) if (node) box.append(node);
  return box;
}

function wrap(...children) {
  return el("div", "content", ...children);
}

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children) {
    if (child == null || child === "") continue;
    node.append(child);
  }
  return node;
}

// Text whose words rise one by one from behind a mask. `gap` is the
// milliseconds between words.
function words(tag, className, text, gap = 70) {
  if (!text) return null;
  const node = el(tag, className + " split");
  node.setAttribute("aria-label", text);
  String(text)
    .split(/\s+/)
    .forEach((word, i) => {
      if (i) node.append(" ");
      const inner = el("span", "", word);
      inner.style.animationDelay = `calc(var(--d, 0s) + var(--wait, 0s) + var(--s, 0) * 0.12s + ${i * gap}ms)`;
      const mask = el("span", "w", inner);
      mask.setAttribute("aria-hidden", "true");
      node.append(mask);
    });
  return node;
}

// Seconds until a slide has finished arriving, so the player knows when to
// show the hint to tap on.
export function readyAfter(slide) {
  if (slide.kind === "wall" && slide.tour) return tourTiming(wallPhotos(slide.photos).length).ready;
  if (slide.kind === "wall" && slide.timeline) return timing(wallPhotos(slide.photos).length).wait + 2;
  if (slide.kind === "top5") return introWait(slide.message) + TOP5_START + (Math.min(5, slide.items.length) - 1) * TOP5_GAP + 1;
  if (slide.kind === "metric") return introWait(slide.message) + 2.6;
  if (slide.kind === "twin") return introWait(slide.message) + 3;
  return 2.5;
}

// The Living Wall tour's clock: glide tile-to-tile, then pull back into the wall.
function tourTiming(n) {
  const lead = 0.45;
  const step = 1.0;
  const rest = 0.48;
  const tourSpan = Math.max(0.01, (n - 1) * step);
  const holdLast = 0.65;
  const pullback = 1.9;
  const pullbackStart = lead + tourSpan + holdLast;
  const pullbackEnd = pullbackStart + pullback;
  const contentAt = pullbackStart + pullback * 0.45;
  return { lead, step, rest, tourSpan, holdLast, pullback, totalCam: tourSpan + holdLast + pullback, pullbackStart, pullbackEnd, contentAt, ready: pullbackEnd + 1.2 };
}

// The timeline's clock: the camera glides to each stop, then rests on it.
function timing(n) {
  const lead = 0.6;
  const step = 1.15;
  const rest = 0.6;
  const pan = Math.max(0.01, (n - 1) * step);
  return { lead, step, rest, pan, wait: lead + pan + 1.1 };
}

const SEASONS = ["#16264a", "#3b2560", "#1f6b4f", "#2f8a55", "#4f9a2e", "#c98a0c", "#e0631a", "#d9474f", "#b8452f", "#8a3324", "#5b3a2e", "#121c38"];
const ENTRANCES = ["drop", "flip", "spin"];
let timelines = 0;

// A wavy line the camera travels along, January to December. Each stop gets
// its photo as a Polaroid with a camera flash, a giant month name sweeps by
// behind, and with twelve photos the background turns through the seasons.
function timeline(photos, kicker) {
  const n = photos.length;
  const { lead, step, rest, pan, wait } = timing(n);
  const gap = 210;
  const rise = 56;
  const name = "tl" + ++timelines;
  const x = (i) => (i + 0.5) * gap;
  const y = (i) => (i % 2 ? rise : -rise);

  // Keyframes for the glide-and-rest camera, the line drawing itself, and the seasons.
  const pct = (t) => ((t / pan) * 100).toFixed(3) + "%";
  const frames = { pan: [], draw: [], sky: [] };
  photos.forEach((_, i) => {
    const times = i < n - 1 ? [i * step, i * step + rest] : [i * step];
    for (const t of times) {
      const at = n > 1 ? pct(t) : "100%";
      frames.pan.push(`${at} { translate: ${-x(i)}px ${-y(i) * 0.6}px; animation-timing-function: cubic-bezier(.65,0,.25,1); }`);
      frames.draw.push(`${at} { stroke-dashoffset: ${n > 1 ? 1 - i / (n - 1) : 0}; animation-timing-function: cubic-bezier(.65,0,.25,1); }`);
      if (n === 12) frames.sky.push(`${at} { background-color: ${SEASONS[i]}; animation-timing-function: ease-in-out; }`);
    }
  });
  const style = el(
    "style",
    "",
    `@keyframes ${name}-pan { ${frames.pan.join(" ")} }
     @keyframes ${name}-draw { ${frames.draw.join(" ")} }
     @keyframes ${name}-sky { ${frames.sky.join(" ")} }`,
  );

  let d = `M ${x(0)} ${y(0) + 120}`;
  for (let i = 1; i < n; i++) {
    d += ` C ${x(i - 1) + gap / 2} ${y(i - 1) + 120}, ${x(i) - gap / 2} ${y(i) + 120}, ${x(i)} ${y(i) + 120}`;
  }
  const svg = `<svg class="path" width="${n * gap}" height="240" viewBox="0 0 ${n * gap} 240" aria-hidden="true">
    <path class="ghost" d="${d}"/><path class="ink" d="${d}" pathLength="1"/></svg>`;

  const stops = photos.map((photo, i) => {
    const stop = el(
      "div",
      `stop ${i % 2 ? "down" : "up"} enter-${ENTRANCES[i % ENTRANCES.length]}`,
      el("div", "card", wallTile(photo, i, "still")),
      el("span", "dot"),
      el("span", "when", el("b", "", String(i + 1).padStart(2, "0")), " ", photo.label),
    );
    stop.style.cssText = `--i:${i};left:${i * gap}px;top:${y(i)}px`;
    return stop;
  });
  const track = el("div", "track");
  track.innerHTML = svg;
  track.append(...stops);

  const words = el(
    "div",
    "months",
    ...photos.map((photo, i) => {
      const word = el("span", "", photo.label);
      word.style.setProperty("--i", i);
      return word;
    }),
  );
  const node = el("div", "timeline", style, words, track, el("div", "flash"), el("p", "kicker", kicker));
  node.setAttribute("aria-hidden", "true");
  node.style.cssText =
    `--n:${n};--gap:${gap}px;--step:${step}s;--lead:${lead}s;--pan:${pan}s;--wait:${wait}s;` +
    `--tl-pan:${name}-pan;--tl-draw:${name}-draw;--tl-sky:${n === 12 ? name + "-sky" : "none"}`;
  return { node, wait };
}

let tours = 0;

// Living Wall: one continuous 3D camera shot. Starts zoomed onto month 1 inside
// the tilted grid, glides tile-to-tile as each photo illuminates (no flash),
// then pulls back to reveal the full infinite drifting photo wall.
function wallTour(s, photos) {
  const n = photos.length;
  const clk = tourTiming(n);
  const name = "tw" + ++tours;

  const COLS = 6; // columns 1..4 hold the serpentine hero path; 0 and 5 are flanks
  const COL_W = 150;
  const GAP = 12;
  const EVEN_SHIFT = -76;
  const WALL_W = COLS * COL_W + (COLS - 1) * GAP;
  const SHAPES = ["tall", "square", "wide", "tall", "square"];
  const HEIGHTS = { tall: 188, square: 150, wide: 112 };

  const heroRows = Math.ceil(n / 4);
  const startRow = 4;
  const rowsPerCopy = Math.max(11, startRow + heroRows + 4);

  // Map (col, row) -> hero month index 0..n-1 in a smooth serpentine path.
  const heroAt = new Map();
  const heroSlots = [];
  for (let i = 0; i < n; i++) {
    const band = Math.floor(i / 4);
    const pos = i % 4;
    const col = band % 2 === 0 ? 1 + pos : 4 - pos;
    const row = startRow + band;
    heroAt.set(`${col},${row}`, i);
    heroSlots.push({ i, col, row, band });
  }

  // Precompute deterministic layout for each column (copy 0 and copy 1 match identically).
  const colPlan = [];
  const heroCenters = new Array(n);
  for (let c = 0; c < COLS; c++) {
    const colCx = c * (COL_W + GAP) + COL_W / 2 - WALL_W / 2;
    let y = c % 2 === 1 ? EVEN_SHIFT : 0;
    const rows = [];
    for (let r = 0; r < rowsPerCopy; r++) {
      const heroIdx = heroAt.has(`${c},${r}`) ? heroAt.get(`${c},${r}`) : -1;
      const shape = heroIdx >= 0 ? "tall" : SHAPES[(c * 3 + r) % SHAPES.length];
      const h = HEIGHTS[shape];
      const cy = y + h / 2;
      const photoIdx = heroIdx >= 0 ? heroIdx : (c * 7 + r * 5 + 3) % n;
      if (heroIdx >= 0) heroCenters[heroIdx] = { x: colCx, y: cy, band: Math.floor(heroIdx / 4) };
      rows.push({ r, heroIdx, shape, h, cy, photoIdx });
      y += h + GAP;
    }
    colPlan.push({ c, colCx, rows });
  }

  // Center the wall vertically around the hero cluster.
  const midY = heroCenters.reduce((sum, pt) => sum + pt.y, 0) / Math.max(1, heroCenters.length);
  for (const pt of heroCenters) pt.y -= midY;

  // Build camera & seasonal aura keyframes over [0 .. clk.totalCam].
  const pct = (t) => ((t / clk.totalCam) * 100).toFixed(3) + "%";
  const camFrames = [];
  const auraFrames = [];
  const camTransform = (pt) => {
    const rz = pt.band % 2 === 0 ? -4.5 : -1.5;
    return `perspective(1100px) scale(1.85) rotateX(10deg) rotateZ(${rz}deg) translate3d(${(-pt.x).toFixed(1)}px, ${(-(pt.y + 10)).toFixed(1)}px, 0px)`;
  };

  for (let i = 0; i < n; i++) {
    const pt = heroCenters[i];
    const color = SEASONS[i % SEASONS.length];
    const arrive = i * clk.step;
    const depart = i < n - 1 ? arrive + clk.rest : arrive + clk.holdLast;
    const tf = camTransform(pt);
    camFrames.push(`${pct(arrive)} { transform: ${tf}; animation-timing-function: linear; }`);
    camFrames.push(`${pct(depart)} { transform: ${tf}; animation-timing-function: cubic-bezier(0.65, 0, 0.25, 1); }`);
    auraFrames.push(`${pct(arrive)} { background-color: ${color}; opacity: 0.72; animation-timing-function: ease-in-out; }`);
    auraFrames.push(`${pct(depart)} { background-color: ${color}; opacity: 0.72; animation-timing-function: ease-in-out; }`);
  }
  camFrames.push(`100% { transform: perspective(1100px) scale(1) rotateX(24deg) rotateZ(-16deg) translate3d(0px, 0px, 0px); }`);
  auraFrames.push(`100% { background-color: #121212; opacity: 0.2; }`);

  const style = el(
    "style",
    "",
    `@keyframes ${name}-cam { ${camFrames.join(" ")} }
     @keyframes ${name}-aura { ${auraFrames.join(" ")} }`,
  );

  // Build the 6 columns (each with two identical copies for seamless infinite scroll).
  const columns = colPlan.map(({ c, rows }) => {
    const strip = el("div", "strip tour-strip");
    for (let copy = 0; copy < 2; copy++) {
      for (const cell of rows) {
        const tile = wallTile(photos[cell.photoIdx], cell.photoIdx, cell.shape);
        tile.style.height = cell.h + "px";
        const isHero = copy === 0 && cell.heroIdx >= 0;
        if (isHero) {
          const i = cell.heroIdx;
          const arrive = i === 0 ? 0.12 : clk.lead + i * clk.step - 0.18;
          const leave = i < n - 1 ? clk.lead + i * clk.step + clk.rest + 0.08 : clk.pullbackStart + 0.15;
          tile.classList.add("tour-hero");
          tile.style.setProperty("--arrive", arrive.toFixed(2) + "s");
          tile.style.setProperty("--leave", leave.toFixed(2) + "s");
          tile.style.setProperty("--glow", SEASONS[i % SEASONS.length]);
        } else {
          // Soft radial bloom outward from the center during the pullback.
          const dist = Math.hypot(c - 2.5, (copy === 0 ? cell.cy - midY : cell.cy) / 220);
          const bloom = clk.pullbackStart + 0.08 + Math.min(0.65, dist * 0.12);
          tile.classList.add("tour-filler");
          tile.style.setProperty("--bloom", bloom.toFixed(2) + "s");
        }
        strip.append(tile);
      }
    }
    const colEl = el("div", "col tour-col", strip);
    if (c % 2 === 1) colEl.classList.add("tour-even");
    return colEl;
  });

  const wall = el("div", "tour-wall", ...columns);
  wall.style.left = -WALL_W / 2 + "px";
  wall.style.top = -midY.toFixed(1) + "px";

  const rig = el("div", "tour-rig", wall);
  const aura = el("div", "tour-aura");
  const stage = el("div", "tour-stage", aura, rig);
  stage.setAttribute("aria-hidden", "true");
  stage.style.cssText =
    `--lead:${clk.lead}s;--cam-dur:${clk.totalCam.toFixed(2)}s;--drift-at:${clk.pullbackEnd.toFixed(2)}s;` +
    `--tw-cam:${name}-cam;--tw-aura:${name}-aura;`;

  // Minimal tour HUD: top kicker + 12-pip progress + bottom month caption.
  const pips = el(
    "div",
    "tour-pips",
    ...photos.map((_, i) => {
      const pip = el("i");
      const onAt = i === 0 ? 0.15 : clk.lead + i * clk.step - 0.12;
      pip.style.setProperty("--on", onAt.toFixed(2) + "s");
      return pip;
    }),
  );
  const topBar = el("div", "tour-top", s.kicker ? el("p", "kicker tour-kicker", s.kicker) : null, pips);

  const labels = el(
    "div",
    "tour-labels",
    ...photos.map((photo, i) => {
      const startAt = i === 0 ? 0.12 : clk.lead + i * clk.step - 0.18;
      const isLast = i === n - 1;
      const item = el(
        "div",
        isLast ? "tour-label is-last" : "tour-label",
        el("span", "tour-num", `${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`),
        el("span", "tour-month", photo.label),
      );
      item.style.setProperty("--at", startAt.toFixed(2) + "s");
      item.style.setProperty("--span", (i === 0 ? clk.lead + clk.step - 0.3 : clk.step).toFixed(2) + "s");
      return item;
    }),
  );

  const hud = el("div", "tour-hud", topBar, labels);
  hud.setAttribute("aria-hidden", "true");
  hud.style.setProperty("--hud-out", (clk.pullbackStart + 0.05).toFixed(2) + "s");

  const scrim = el("div", "scrim tour-scrim");
  scrim.style.setProperty("--wait", clk.pullbackStart.toFixed(2) + "s");

  const content = wrap(el("p", "kicker", s.kicker), words("h2", "big", s.title), el("p", "sub", s.sub));
  content.style.setProperty("--wait", clk.contentAt.toFixed(2) + "s");

  return fragment(style, stage, hud, scrim, content);
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// The wall's photos as { src, label }. photos is a number of stand-ins, or a
// list of files or { src, label } objects. Twelve photos are labelled by month.
function wallPhotos(photos) {
  const list = Array.isArray(photos) ? photos : Array.from({ length: Number(photos) || 12 }, () => ({}));
  return list.map((photo, i) => {
    const item = typeof photo === "string" ? { src: photo } : { ...photo };
    item.label ??= list.length === 12 ? MONTHS[i] : "Photo " + (i + 1);
    return item;
  });
}

// One photo on the wall, or a coloured stand-in until the photo exists.
function wallTile({ src, label }, k, shape) {
  const tile = el("div", "tile " + shape);
  const placeholder = () => {
    tile.replaceChildren(el("span", "", label));
    tile.classList.add("empty", "tone-" + (k % 6));
  };
  if (!src) {
    placeholder();
    return tile;
  }
  const img = el("img");
  img.src = src;
  img.alt = "";
  img.onerror = placeholder;
  tile.append(img);
  return tile;
}

function countUp(node, target, wait = 0) {
  if (typeof target !== "number") {
    node.textContent = target ?? "";
    return node;
  }
  const start = performance.now() + COUNT_DELAY + wait;
  const length = 1400;
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / length));
    const eased = 1 - Math.pow(1 - t, 4);
    node.textContent = Math.round(target * eased).toLocaleString();
    if (t < 1) requestAnimationFrame(step);
    else node.classList.add("landed");
  };
  node.textContent = "0";
  requestAnimationFrame(step);
  return node;
}

function hearts(from) {
  const slide = from.closest(".slide");
  const box = slide.getBoundingClientRect();
  const btn = from.getBoundingClientRect();
  const burst = el("div", "hearts");
  burst.style.left = btn.left - box.left + btn.width / 2 + "px";
  burst.style.top = btn.top - box.top + btn.height / 2 + "px";
  const glyphs = ["♥", "♥", "♥", "✦", "●"];
  for (let i = 0; i < 36; i++) {
    const angle = Math.random() * Math.PI * 2;
    const reach = 120 + Math.random() * 220;
    const bit = el("span", "", glyphs[i % glyphs.length]);
    bit.style.setProperty("--dx", Math.cos(angle) * reach + "px");
    bit.style.setProperty("--dy", Math.sin(angle) * reach - 120 + "px");
    bit.style.setProperty("--r", Math.random() * 720 - 360 + "deg");
    bit.style.setProperty("--size", 0.9 + Math.random() * 1.6 + "rem");
    bit.style.animationDelay = Math.random() * 120 + "ms";
    burst.append(bit);
  }
  slide.append(burst);
  setTimeout(() => burst.remove(), 2200);
}
