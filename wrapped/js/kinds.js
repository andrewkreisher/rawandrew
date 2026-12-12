// One function per slide kind. Each takes the slide's object from slides.js
// and returns the element to show. To add a kind, add a function here and
// style it in css/wrapped.css under .kind-<name>.

import { crossword, krillion } from "./games.js?wall=12";
import { animateWall } from "./wall.js";

export const kinds = {
  crossword,
  krillion,

  title(s) {
    return wrap(
      words("h1", "big", s.title),
      el("p", "sub", s.sub),
    );
  },

  opening(s) {
    const lines = (s.lines || []).map((text, i) => {
      const line = el("div", "line", words("p", "", text, 90));
      if (i) line.style.setProperty("--wait", "0.6s");
      return line;
    });

    // The name across, the word down through its first letter, like a crossword.
    const name = String(s.name || "").toUpperCase();
    const word = String(s.word || "").toUpperCase();
    const shared = name.indexOf(word.charAt(0));
    const col = shared >= 0 ? shared : Math.floor(name.length / 2);
    const down = shared >= 0 ? word.slice(1) : word;
    const rows = 1 + down.length;
    const letter = (ch, x, y, cls, n) => {
      const b = el("b", cls, ch);
      b.style.cssText = `--x:${x};--y:${y};--n:${n}`;
      return b;
    };
    const cross = el(
      "div",
      "cross",
      ...[...name].map((ch, i) => letter(ch, i, 0, i === col && shared >= 0 ? "n w" : "n", i)),
      ...[...down].map((ch, k) => letter(ch, col, k + 1, "v", k + 1)),
    );
    cross.style.cssText = `--cols:${name.length};--rows:${rows}`;
    cross.setAttribute("aria-label", `${s.name} ${s.word}`);

    const flood = el("div", "flood theme-green", el("div", "decor decor-burst", el("i"), el("i")));
    const box = el(
      "div",
      "content opening",
      flood,
      ...lines,
      cross,
      s.sub ? el("p", "sub", s.sub) : null,
    );

    // Each step and how long it stays before the next, in seconds. A tap
    // moves on to the next step early (see main.js).
    const steps = [
      ...lines.map((line, i) => ({
        start() {
          lines[i - 1]?.classList.replace("on", "off");
          line.classList.add("on");
        },
        hold: 2.5 + String(s.lines[i]).split(/\s+/).length * 0.25,
      })),
      {
        start() {
          lines.at(-1)?.classList.replace("on", "off");
          cross.classList.add("show");
        },
        hold: 2.2,
      },
      { start: () => cross.classList.add("drop"), hold: 2.2 },
      {
        start() {
          const at = (cross.querySelector(".w") || cross).getBoundingClientRect();
          const self = box.getBoundingClientRect();
          flood.style.setProperty("--x", at.left - self.left + at.width / 2 + "px");
          flood.style.setProperty("--y", at.top - self.top + at.height / 2 + "px");
          box.classList.add("spotify");
        },
        hold: 1.6,
      },
      { start: () => box.classList.add("done") },
    ];
    let at = -1;
    let timer = 0;
    const next = () => {
      if (at >= steps.length - 1) return false;
      clearTimeout(timer);
      const step = steps[++at];
      step.start();
      if (step.hold) timer = setTimeout(next, step.hold * 1000);
      return true;
    };
    box.skip = next;
    requestAnimationFrame(next);
    return box;
  },

  stat(s) {
    if (s.tally) return tallyStat(s);
    return wrap(
      countUp(el("div", "number", ""), s.number),
      el("p", "unit", s.unit),
      el("p", "label", s.label),
      el("p", "note", s.note),
    );
  },

  compare(s) {
    const { node: opener, wait } = s.beats ? beats(s.beats) : intro(s.message);
    const side = (part) =>
      el("div", "side", countUp(el("div", "number", ""), part.number, wait * 1000), el("p", "label", part.label));
    const left = side(s.left);
    const right = side(s.right);
    const a = Number(s.left.number) || 0;
    const b = Number(s.right.number) || 0;
    const fills = [el("i", "fill"), el("i", "fill")];
    setTimeout(() => {
      fills[0].style.flexGrow = a + b ? a / (a + b) : 0.5;
      fills[1].style.flexGrow = a + b ? b / (a + b) : 0.5;
      if (a !== b) (a > b ? left : right).classList.add("win");
    }, COUNT_DELAY + wait * 1000);
    const content = wrap(
      words("h2", "title", s.title),
      el("div", "sides", left, el("div", "vs", "vs"), right),
      el("div", "meter", ...fills),
      s.note ? el("p", "note", s.note) : null,
    );
    content.style.setProperty("--wait", wait + "s");
    return fragment(opener, content);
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
    return wrap(words("h2", "title", s.title), el("ol", "rows", ...items));
  },

  top5(s) {
    const { node: opener, wait } = intro(s.message);
    const content = wrap(words("h2", "title", s.title), rankedPicks(s));
    content.style.setProperty("--wait", wait + "s");
    return fragment(opener, content);
  },

  // A metric, then a top 5: the total counts up on its own, leaves, and the
  // places fly in. Same items as top5.
  feast(s) {
    const { node: opener, wait } = intro(s.message);
    const items = s.items || [];
    const total = s.number ?? items.reduce((sum, item) => sum + (Number(asItem(item).number) || 0), 0);
    const tally = wrap(
      countUp(el("div", "number", ""), total, wait * 1000),
      el("p", "unit", s.unit),
      s.label ? el("p", "label", s.label) : null,
    );
    tally.classList.add("tally");
    tally.style.setProperty("--wait", wait + "s");
    tally.style.setProperty("--leave", wait + FEAST_HOLD - 0.5 + "s");
    const board = wrap(words("h2", "title", s.title), rankedPicks(s));
    board.style.setProperty("--wait", wait + FEAST_HOLD + "s");
    return fragment(opener, tally, board);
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
    let invite = null;
    if (s.letter) {
      const open = el("button", "btn primary", s.open || "Open it");
      open.onclick = () => document.dispatchEvent(new CustomEvent("wrapped:next", { detail: open }));
      invite = el("div", "invite", el("span", "envelope", "✉"), el("p", "", s.letter), open);
    }
    const content = wrap(
      words("h2", "title", s.title),
      pair,
      s.age && s.place ? words("h2", "who", `A ${s.age}-year-old in ${s.place}`) : null,
      facts.length ? el("dl", "facts", ...facts) : null,
      el("p", "note", s.note),
      invite,
    );
    content.style.setProperty("--wait", wait + "s");
    return fragment(opener, content);
  },

  weddings(s) {
    const { node: opener, wait } = intro(s.message);
    const items = (s.items || []).map(asItem);
    const cards = items.map((item, i) => {
      const photos = (Array.isArray(item.photos) ? item.photos : []).map((photo, j) =>
        weddingPhoto(photo, item.name, i * 3 + j),
      );
      const card = el(
        "li",
        "wedding",
        el(
          "div",
          "wedding-head",
          el("span", "rank", String(i + 1)),
          el("div", "words", el("p", "name", item.name)),
        ),
        photos.length ? el("div", "wedding-photos", ...photos) : null,
      );
      card.style.setProperty("--i", i);
      return card;
    });
    const total = s.number ?? items.length;
    const content = wrap(
      el("div", "headline", countUp(el("div", "number", ""), total, wait * 1000), el("p", "unit", s.unit)),
      el("p", "label", s.label),
      el("ol", "weddings", ...cards),
      el("p", "note", s.note),
    );
    content.style.setProperty("--wait", wait + "s");
    return fragment(opener, content);
  },

  text(s) {
    return wrap(words("p", "quote", s.text, 110), el("p", "note", s.note));
  },

  photo(s) {
    const img = el("img", "pic");
    img.src = s.src;
    img.alt = s.caption || "";
    img.onerror = () => img.replaceWith(el("div", "pic missing", "Missing photo:\n" + s.src));
    return wrap(el("figure", "frame", img, el("figcaption", "caption", s.caption)));
  },

  wall(s) {
    if (s.tour) return wallTour(s);
    const photos = wallPhotos(s.photos);

    const total = photos.length;
    const parts = document.createDocumentFragment();

    // With `timeline: true` the photos first arrive one by one along a line,
    // then fly into the wall. `wait` is when the wall starts, in seconds.
    let wait = 0;
    if (s.timeline) {
      const built = timeline(photos);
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
    const content = wrap(words("h2", "big", s.title), el("p", "sub", s.sub));
    wall.style.setProperty("--wait", wait + "s");
    scrim.style.setProperty("--wait", wait + "s");
    content.style.setProperty("--wait", (wait && wait + 0.8) + "s");
    parts.append(wall, scrim, content);
    return parts;
  },

  ask(s) {
    const choose = (to, yes) => (event) => {
      const btn = event.currentTarget;
      yesBtn.disabled = noBtn.disabled = true;
      if (yes) celebrate(btn);
      // Long enough for the flags to meet before the slide changes.
      setTimeout(() => goTo(to, btn), yes ? CELEBRATE_MS : 0);
    };
    const yesBtn = el("button", "btn primary", s.yes);
    const noBtn = el("button", "btn", s.no);
    const noMisses = [
      "An error has occured, try again... hopefully not the no again",
      "Error... oh what am i kidding fine you can click it now",
    ];
    let noMiss = 0;
    const miss = el("p", "ask-miss");
    miss.hidden = true;
    yesBtn.onclick = choose(s.yesTo, true);
    noBtn.onclick = (event) => {
      if (noMiss < noMisses.length) {
        miss.textContent = noMisses[noMiss++];
        miss.hidden = false;
        return;
      }
      choose(s.noTo, false)(event);
    };
    const gap = 110;
    const question = words("h1", "question", s.title, gap);
    // The sticker rises in as the last word lands, then the buttons arrive.
    const asked = (String(s.title || "").split(/\s+/).length * gap) / 1000;
    const buttons = el("div", "buttons", yesBtn, noBtn, miss);
    buttons.style.animationDelay = `calc(var(--d, 0s) + ${asked + 0.6}s)`;
    let sticker = null;
    if (s.sticker) {
      const img = el("img");
      img.src = stickerFile(s.sticker);
      img.alt = "";
      img.onerror = () => sticker.remove();
      const kids = [img];
      if (s.note) kids.push(el("p", "ask-note", s.note));
      sticker = el("div", "ask-sticker", ...kids);
      sticker.setAttribute("aria-hidden", "true");
      sticker.style.animationDelay = `calc(var(--d, 0s) + ${asked - 0.1}s)`;
    }
    return fragment(wrap(question, buttons), sticker);
  },

  answer(s) {
    let pic = null;
    if (s.src) {
      const img = el("img", "pic");
      img.src = s.src;
      img.alt = s.caption || "";
      img.onerror = () => img.replaceWith(el("div", "pic missing", "Photo goes here:\n" + s.src));
      pic = el("figure", "frame", img, el("figcaption", "caption", s.caption));
    }
    let again = null;
    if (s.again) {
      again = el("button", "btn again", s.again);
      again.onclick = () => goTo(s.back, again);
    }
    return wrap(words("h2", "big", s.title), pic, again);
  },

  sticker(s) {
    const placeholder = () => el("div", "sprite missing", "Sticker of " + (s.who || "one of us") + " goes here:\n" + s.src);
    let sprite = placeholder();
    if (s.src) {
      sprite = el("img", "sprite");
      sprite.src = s.src;
      sprite.alt = s.who || "";
      sprite.onerror = () => sprite.replaceWith(placeholder());
    }
    let again = null;
    if (s.again) {
      again = el("button", "btn again", s.again);
      again.onclick = () => goTo(s.back, again);
    }
    return wrap(el("div", "stage-box", el("div", "bubble", words("p", "", s.say, 160)), el("div", "sprite-box", sprite)), again);
  },

  party(s) {
    const files = s.stickers || [];
    // Fewer stickers dance bigger; a crowd shrinks to fit.
    const scale = Math.max(0.38, Math.min(1, 1.7 / Math.sqrt(files.length || 1)));
    // Spread out evenly, with no two in the same spot, however many there are.
    const spots = files.map((_, i) => ({
      x: 10 + ((0.31 + i * 0.7548776662) % 1) * 80,
      y: 12 + ((0.47 + i * 0.5698402910) % 1) * 74,
    }));
    // The words go to one sticker per band, top to bottom, zigzagging between
    // the right and left of each band so they never fall in a straight line.
    const say = s.say || [];
    const speaks = new Map();
    say.forEach((word, k) => {
      const band = spots
        .map((spot, i) => ({ ...spot, i }))
        .filter((spot) => !speaks.has(spot.i) && spot.y >= 12 + (74 * k) / say.length && spot.y <= 12 + (74 * (k + 1)) / say.length);
      if (!band.length) return;
      band.sort((a, b) => (k % 2 ? a.x - b.x : b.x - a.x));
      speaks.set(band[0].i, { word, k });
    });
    const dancers = files.map((src, i) => {
      const { x, y } = spots[i];
      const img = el("img", "dance dance-" + (i % 4));
      img.src = src;
      img.alt = "";
      img.style.cssText = `animation-duration:${0.9 + ((i * 7) % 5) * 0.15}s;animation-delay:${-((i * 0.37) % 1.2)}s`;
      img.onerror = () => dancer.remove();
      const line = speaks.get(i);
      const bubble = line && el("div", "dance-say", line.word);
      if (bubble) bubble.style.animationDelay = `calc(var(--d, 0s) + ${1.6 + line.k * 0.6}s)`;
      const dancer = el("div", "dancer", img, ...(bubble ? [bubble] : []));
      dancer.style.cssText =
        `left:${x}%;top:${y}%;--size:${scale};--tilt:${((i * 11) % 17) - 8}deg;` +
        `animation-delay:calc(var(--d, 0s) + ${0.1 + i * 0.08}s);z-index:${Math.round(y) + (line ? 100 : 0)}`;
      return dancer;
    });
    const floor = el("div", "dancefloor", ...dancers);
    floor.setAttribute("aria-hidden", "true");
    return fragment(floor, fireworks());
  },
};

// A stat that is counted by hand: the label shows first, then each line of
// the tally arrives and adds one to the number.
function tallyStat(s) {
  const times = tallyTimes(s);
  const number = el("div", "number", "0");
  const lines = s.tally.map((text, i) => {
    const line = el("li", "tick", text);
    line.style.animationDelay = `calc(var(--d, 0s) + ${times[i]}s)`;
    setTimeout(() => {
      number.textContent = String(i + 1);
      number.classList.remove("landed");
      void number.offsetWidth;
      number.classList.add("landed");
    }, (times[i] + 0.35) * 1000);
    return line;
  });
  return wrap(words("p", "lead", s.label, 60), number, el("p", "unit", s.unit), el("ol", "ticks", ...lines), el("p", "note", s.note));
}

// When each line of a tally arrives, in seconds.
function tallyTimes(s) {
  const first = 0.8 + String(s.label || "").split(/\s+/).length * 0.11;
  return s.tally.map((_, i) => first + i * TALLY_GAP);
}

const CELEBRATE_MS = 3200;

// Fireworks, and half a Lebanese flag and half a Puerto Rican flag flying in
// from either side to make one heart.
function celebrate(from) {
  const slide = from.closest(".slide");
  const heart =
    "M50 88C20 65 0 48 0 26 0 10 12 0 26 0 38 0 46 7 50 16 54 7 62 0 74 0 88 0 100 10 100 26 100 48 80 65 50 88Z";
  const star = (cx, cy, r) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const d = i % 2 ? r * 0.4 : r;
      return `${(cx + Math.cos(a) * d).toFixed(2)},${(cy + Math.sin(a) * d).toFixed(2)}`;
    }).join(" ");
  const union = el("div", "union");
  union.setAttribute("aria-hidden", "true");
  union.innerHTML = `<svg viewBox="-4 -4 108 98">
    <defs>
      <clipPath id="union-l"><rect x="-10" y="-10" width="60" height="110"/></clipPath>
      <clipPath id="union-r"><rect x="50" y="-10" width="60" height="110"/></clipPath>
      <clipPath id="union-heart"><path d="${heart}"/></clipPath>
    </defs>
    <g class="half lb" clip-path="url(#union-l)"><g clip-path="url(#union-heart)">
      <rect x="0" y="0" width="50" height="90" fill="#fff"/>
      <rect x="0" y="0" width="50" height="22" fill="#ed1c24"/>
      <rect x="0" y="68" width="50" height="22" fill="#ed1c24"/>
      <path d="M30 30 L22 40 H26 L19 48 H24 L17 56 H43 L36 48 H41 L34 40 H38 Z M28.5 56 h3 v5 h-3 Z" fill="#00a651"/>
    </g></g>
    <g class="half pr" clip-path="url(#union-r)"><g clip-path="url(#union-heart)">
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="50" y="${i * 18}" width="50" height="18" fill="${i % 2 ? "#fff" : "#ed0000"}"/>`).join("")}
      <path d="M50 0 L84 45 L50 90 Z" fill="#0050f0"/>
      <polygon points="${star(61, 45, 8)}" fill="#fff"/>
    </g></g>
    <path class="seam" d="${heart}" fill="none" stroke="#fff" stroke-width="2"/>
  </svg>`;
  const sky = fireworks();
  sky.style.setProperty("--d", "0.6s");
  slide.classList.add("celebrating");
  slide.append(sky, union);
}

// A few fireworks going off around the top of the slide as it arrives.
function fireworks() {
  const sky = el("div", "fireworks");
  sky.setAttribute("aria-hidden", "true");
  const colors = ["#ff6f9f", "#ffd166", "#7ae7ff", "#b892ff", "#fff"];
  for (let f = 0; f < 5; f++) {
    const shell = el("div", "shell");
    shell.style.left = 15 + Math.random() * 70 + "%";
    shell.style.top = 10 + Math.random() * 40 + "%";
    const color = colors[f % colors.length];
    const sparks = 18;
    for (let i = 0; i < sparks; i++) {
      const angle = (i / sparks) * Math.PI * 2 + Math.random() * 0.2;
      const reach = 60 + Math.random() * 50;
      const spark = el("span");
      spark.style.cssText =
        `--dx:${Math.cos(angle) * reach}px;--dy:${Math.sin(angle) * reach}px;color:${color};` +
        `animation-delay:calc(var(--d, 0s) + ${0.3 + f * 0.45}s)`;
      shell.append(spark);
    }
    sky.append(shell);
  }
  setTimeout(() => sky.remove(), 5000);
  return sky;
}

// Jumps to the slide with this id, growing out of the button.
function goTo(id, from) {
  document.dispatchEvent(new CustomEvent("wrapped:goto", { detail: { id, from } }));
}

// The moving shapes behind a slide. Each kind has a default; a slide can pick
// another with `motif` (see the list at the top of slides.js).
const MOTIFS = {
  title: "burst",
  opening: "none",
  stat: "rings",
  compare: "stripes",
  list: "blobs",
  top5: "blobs",
  feast: "rings",
  metric: "rings",
  twin: "blobs",
  weddings: "rings",
  text: "marquee",
  photo: "blobs",
  ask: "none",
  answer: "hearts",
  sticker: "none",
  party: "none",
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
  } else if (motif === "hearts") {
    for (let i = 0; i < 14; i++) {
      const heart = el("span", "", "♥");
      heart.style.cssText =
        `left:${(i * 37) % 100}%;--size:${0.8 + ((i * 7) % 5) * 0.45}rem;` +
        `animation-duration:${9 + ((i * 5) % 7)}s;animation-delay:${-((i * 1.3) % 11)}s`;
      box.append(heart);
    }
  } else if (motif !== "none") {
    const count = { burst: 2, rings: 4, stripes: 2, blobs: 3 }[motif] || 3;
    for (let i = 0; i < count; i++) box.append(el("i"));
  }
  return box;
}

// A little sticker of one of us popping up at the bottom of any slide to say
// something about it (see `comment` at the top of slides.js).
export function comment(slide) {
  const c = slide.comment;
  if (!c?.say) return null;
  let face = null;
  if (c.sticker) {
    face = el("img", "quip-face");
    face.src = stickerFile(c.sticker);
    face.alt = "";
    face.onerror = () => face.remove();
  }
  const box = el("div", "quip" + (c.side === "right" ? " right" : ""), face, el("p", "quip-say", c.say));
  box.style.setProperty("--at", (c.at ?? readyAfter(slide)) + "s");
  return box;
}

// A sticker by its name in assets/photos/stickers/, or any path to an image.
export function stickerFile(name) {
  return name.includes("/") ? name : "assets/photos/stickers/" + name;
}

const COUNT_DELAY = 700;
// When the first top-5 pick flies in, and the seconds between picks.
const TOP5_START = 0.9;
const TOP5_GAP = 0.55;
// How long the feast total stays up before the top 5 takes over, in seconds.
const FEAST_HOLD = 3.5;
// Seconds between the lines of a tally.
const TALLY_GAP = 1.3;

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
  return Math.min(6, 1.6 + String(message).split(/\s+/).length * 0.18);
}

// Lines shown one after another before the rest of a slide, each with its
// value. Same { node, wait } as intro().
function beats(list) {
  const { times, wait } = beatTimes(list);
  const nodes = list.map((beat, i) => {
    const { start, reveal, leave } = times[i];
    const value =
      typeof beat.value === "number"
        ? el("div", "beat-value", countUp(el("div", "number", ""), beat.value, reveal * 1000), el("p", "unit", beat.unit))
        : el("div", "beat-value", el("p", "beat-text", beat.value), el("p", "unit", beat.unit));
    value.style.animationDelay = `calc(var(--d, 0s) + ${reveal}s)`;
    const node = el("div", "opener beat", words("p", "quote", beat.text, 110), value);
    node.style.setProperty("--wait", start + "s");
    node.style.setProperty("--leave", leave + "s");
    return node;
  });
  return { node: fragment(...nodes), wait };
}

// When each beat starts, shows its value, and leaves, in seconds.
function beatTimes(list) {
  let t = 0;
  const times = list.map((beat) => {
    const start = t;
    const reveal = start + 0.5 + String(beat.text).split(/\s+/).length * 0.11;
    const leave = reveal + (typeof beat.value === "number" ? 2.8 : 2);
    t = leave + 0.5;
    return { start, reveal, leave };
  });
  return { times, wait: t };
}

function asItem(item) {
  return typeof item === "string" ? { name: item } : item;
}

// The ranked rows shared by top5 and feast. Delays read --wait from the slide.
function rankedPicks(s) {
  const items = (s.items || []).map(asItem);
  const rows = items.map((item, i) => {
    const blank = () => el("div", "art blank", (item.name || "?").trim().charAt(0).toUpperCase());
    let art = null;
    if (item.img) {
      art = el("img", "art");
      art.src = item.img;
      art.alt = "";
      art.onerror = () => art.replaceWith(blank());
    } else if (s.letters !== false) {
      art = blank();
    }
    const count =
      item.number == null ? null : el("p", "count", el("b", "", String(item.number)), el("span", "", s.unit));
    const row = el(
      "li",
      i === 0 ? "pick first" : "pick",
      el("span", "rank", String(i + 1)),
      art,
      el("div", "words", el("p", "name", item.name), item.detail ? el("p", "detail", item.detail) : null),
      count,
    );
    const order = s.countdown ? items.length - 1 - i : i;
    row.style.animationDelay = `calc(var(--d, 0s) + var(--wait, 0s) + ${TOP5_START + order * TOP5_GAP}s)`;
    return row;
  });
  return el("ol", "picks", ...rows);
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

// Seconds until a slide has finished arriving. The compare page uses this
// to decide when a tap should replay.
export function readyAfter(slide) {
  if (slide.kind === "opening") return 0.8;
  if (slide.kind === "stat" && slide.tally) return tallyTimes(slide).at(-1) + 0.7;
  if (slide.kind === "wall" && slide.tour) return tourSchedule(groupWallPhotos(slide.photos)).ready;
  if (slide.kind === "wall" && slide.timeline) return timing(wallPhotos(slide.photos).length).wait + 2;
  if (slide.kind === "top5") return introWait(slide.message) + TOP5_START + (slide.items.length - 1) * TOP5_GAP + 1;
  if (slide.kind === "feast") {
    const n = (slide.items || []).length;
    return introWait(slide.message) + FEAST_HOLD + TOP5_START + Math.max(0, n - 1) * TOP5_GAP + 1;
  }
  if (slide.kind === "metric") return introWait(slide.message) + 2.6;
  if (slide.kind === "twin") return introWait(slide.message) + 3;
  if (slide.kind === "weddings") return introWait(slide.message) + 2.8;
  if (slide.kind === "compare") return (slide.beats ? beatTimes(slide.beats).wait : introWait(slide.message)) + 2.5;
  return 2.5;
}

// Compute the full multi-photo-per-month tour schedule once, shared by
// readyAfter() and wallTour(). Adaptive pacing keeps 12 to 60+ photos lively.
function tourSchedule(groups) {
  const totalPhotos = groups.reduce((sum, g) => sum + g.photos.length, 0);
  const multi = groups.some((g) => g.photos.length > 1);
  const lead = 0.45;
  const photoStep = multi ? Math.max(0.42, Math.min(0.84, 15 / Math.max(1, totalPhotos))) : 1.0;
  const photoRest = photoStep * 0.52;
  const intraGlide = photoStep * 0.48;
  const singleRest = multi ? Math.max(0.56, photoStep * 1.05) : 0.48;
  const breathIn = 0.28;
  const breathHold = 0.46;
  const monthGlide = 0.44;
  const pullback = 2.0;

  let t = 0;
  const months = groups.map((group, m) => {
    const k = group.photos.length;
    const isLastMonth = m === groups.length - 1;
    const monthStart = t;
    const photoTimes = [];

    for (let j = 0; j < k; j++) {
      const arrive = t;
      const isLastPhoto = j === k - 1;
      const rest = k === 1 ? singleRest : photoRest;
      const depart = arrive + rest;
      photoTimes.push({ arrive, depart });
      if (!isLastPhoto) {
        t = depart + intraGlide;
      } else if (k >= 2) {
        t = depart + breathIn;
      } else {
        t = depart;
      }
    }

    let breath = null;
    if (k >= 2) {
      const arrive = t;
      const depart = arrive + breathHold;
      breath = { arrive, depart };
      t = depart;
    }

    const monthEnd = t;
    const monthLeave = monthEnd + 0.08;
    if (!isLastMonth) t += monthGlide;

    return { group, m, monthStart, monthEnd, monthLeave, photoTimes, breath };
  });

  const tourSpan = Math.max(0.01, t);
  const holdLast = groups[groups.length - 1]?.photos.length >= 2 ? 0.15 : 0.55;
  const totalCam = tourSpan + holdLast + pullback;
  const pullbackStart = lead + tourSpan + holdLast;
  const pullbackEnd = pullbackStart + pullback;
  const contentAt = pullbackStart + pullback * 0.45;
  return { lead, months, totalPhotos, multi, tourSpan, holdLast, pullback, totalCam, pullbackStart, pullbackEnd, contentAt, ready: pullbackEnd + 1.2 };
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
function timeline(photos) {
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
  const node = el("div", "timeline", style, words, track, el("div", "flash"));
  node.setAttribute("aria-hidden", "true");
  node.style.cssText =
    `--n:${n};--gap:${gap}px;--step:${step}s;--lead:${lead}s;--pan:${pan}s;--wait:${wait}s;` +
    `--tl-pan:${name}-pan;--tl-draw:${name}-draw;--tl-sky:${n === 12 ? name + "-sky" : "none"}`;
  return { node, wait };
}

let tours = 0;

// Living Wall: one continuous 3D camera shot supporting any number of dated
// photos per month. Groups photos chronologically into compact monthly clusters
// on a tilted 6-column mosaic, tours each photo with its date, breathes out to
// frame each month's glowing cluster, then pulls back into the infinite
// drifting wall containing every uploaded photo.
function wallTour(s) {
  const groups = groupWallPhotos(s.photos);
  const allPhotos = groups.flatMap((g) => g.photos);
  const totalPhotos = allPhotos.length;
  const clk = tourSchedule(groups);
  const name = "tw" + ++tours;

  const COLS = 6; // columns 1..4 hold monthly hero clusters; 0 and 5 are flanks
  const COL_W = 150;
  const GAP = 12;
  const EVEN_SHIFT = -54;
  const WALL_W = COLS * COL_W + (COLS - 1) * GAP;
  const OUTER_SHAPES = ["tall", "square", "wide", "tall", "square"];
  const HEIGHTS = { tall: 188, square: 150, wide: 112 };

  const startRow = 4;
  const heroAt = new Map(); // "col,row" -> { photo, group, m, j }
  const monthCells = groups.map(() => []);

  if (!clk.multi) {
    // 1 photo per month: crisp 4-column serpentine across center columns 1..4.
    groups.forEach((group, m) => {
      const band = Math.floor(m / 4);
      const pos = m % 4;
      const col = band % 2 === 0 ? 1 + pos : 4 - pos;
      const row = startRow + band;
      const entry = { photo: group.photos[0], group, m, j: 0, col, row, band };
      heroAt.set(`${col},${row}`, entry);
      monthCells[m].push(entry);
    });
  } else {
    // Multi-photo months: pack each month as a tight 2-column cluster in
    // alternating left ([1,2]) and right ([3,4]) pockets so each month frames
    // huge and cohesive on a vertical phone screen.
    let leftRow = startRow;
    let rightRow = startRow;
    let lastCol = 2;

    groups.forEach((group, m) => {
      const k = group.photos.length;
      let side = m % 2 === 0 ? "left" : "right";
      if (side === "left" && leftRow - rightRow >= 2) side = "right";
      else if (side === "right" && rightRow - leftRow >= 2) side = "left";

      const cols = side === "left" ? [1, 2] : [3, 4];
      const baseRow = side === "left" ? leftRow : rightRow;
      const rowsUsed = Math.ceil(k / 2);

      // Start on whichever pocket column is closest to the previous month's exit.
      const startRight = Math.abs(cols[1] - lastCol) < Math.abs(cols[0] - lastCol);

      group.photos.forEach((photo, j) => {
        const localRow = Math.floor(j / 2);
        const pos = j % 2;
        const goRight = localRow % 2 === 0 ? !startRight : startRight;
        const col = k === 1 ? (side === "left" ? 2 : 3) : goRight ? cols[pos] : cols[1 - pos];
        const row = baseRow + localRow;
        const entry = { photo, group, m, j, col, row, band: side === "left" ? 0 : 1 };
        heroAt.set(`${col},${row}`, entry);
        monthCells[m].push(entry);
        lastCol = col;
      });

      if (side === "left") leftRow += rowsUsed;
      else rightRow += rowsUsed;
    });
  }

  let maxHeroRow = startRow;
  for (const entry of heroAt.values()) if (entry.row > maxHeroRow) maxHeroRow = entry.row;
  const rowsPerCopy = Math.max(11, maxHeroRow + 5);

  // Use consistent row shapes across columns inside the hero band so 2-column
  // clusters align cleanly; outer rows mix tall/square/wide for editorial rhythm.
  const rowShape = (r) => (r >= startRow && r <= maxHeroRow ? "tall" : OUTER_SHAPES[r % OUTER_SHAPES.length]);

  // Precompute deterministic layout for all 6 columns.
  const cells = [];
  const allHeroPts = [];
  let fillerCursor = 0;

  for (let c = 0; c < COLS; c++) {
    const colCx = c * (COL_W + GAP) + COL_W / 2 - WALL_W / 2;
    let y = c % 2 === 1 ? EVEN_SHIFT : 0;
    const column = [];
    for (let r = 0; r < rowsPerCopy; r++) {
      const hero = heroAt.get(`${c},${r}`) || null;
      const shape = hero ? "tall" : rowShape(r);
      const h = HEIGHTS[shape];
      const cy = y + h / 2;
      const photo = hero ? hero.photo : allPhotos[(fillerCursor++ * 5 + c * 3 + r) % totalPhotos];
      if (hero) {
        hero.x = colCx;
        hero.y = cy;
        allHeroPts.push(hero);
      }
      column.push({ hero, shape, h, x: colCx, y: cy, photo });
      y += h + GAP;
    }
    const copyHeight = y - (c % 2 === 1 ? EVEN_SHIFT : 0);
    for (const cell of column) {
      cell.period = copyHeight;
      cell.speed = c % 2 === 1 ? 58 : -72;
      cells.push(cell);
    }
  }

  // Center the wall vertically around all hero tiles.
  const midY = allHeroPts.reduce((sum, pt) => sum + pt.y, 0) / Math.max(1, allHeroPts.length);
  for (const pt of allHeroPts) pt.y -= midY;
  for (const cell of cells) cell.y -= midY;

  // Compute each month cluster's bounding box & ideal mini-pullback transform.
  const monthBounds = monthCells.map((cells) => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const pt of cells) {
      minX = Math.min(minX, pt.x - COL_W / 2);
      maxX = Math.max(maxX, pt.x + COL_W / 2);
      minY = Math.min(minY, pt.y - HEIGHTS.tall / 2);
      maxY = Math.max(maxY, pt.y + HEIGHTS.tall / 2);
    }
    const cw = Math.max(COL_W, maxX - minX);
    const ch = Math.max(HEIGHTS.tall, maxY - minY);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const scale = Math.max(0.68, Math.min(1.26, Math.min(330 / cw, 450 / ch)));
    return { cx, cy, scale };
  });

  // Build camera & seasonal aura keyframes over [0 .. clk.totalCam].
  const pct = (t) => ((t / clk.totalCam) * 100).toFixed(3) + "%";
  const camFrames = [];
  const auraFrames = [];

  const photoTransform = (pt) => {
    const rz = pt.band % 2 === 0 ? -4.5 : -1.5;
    return `perspective(1100px) scale(1.85) rotateX(10deg) rotateZ(${rz}deg) translate3d(${(-pt.x).toFixed(1)}px, ${(-(pt.y + 10)).toFixed(1)}px, 0px)`;
  };
  const clusterTransform = (b) =>
    `perspective(1100px) scale(${b.scale.toFixed(3)}) rotateX(15deg) rotateZ(-8deg) translate3d(${(-b.cx).toFixed(1)}px, ${(-(b.cy + 8)).toFixed(1)}px, 0px)`;

  clk.months.forEach((ms) => {
    const { group, m, photoTimes, breath } = ms;
    const color = SEASONS[group.monthIndex % SEASONS.length];
    const stops = monthCells[m];
    const isLastMonth = m === clk.months.length - 1;

    photoTimes.forEach((ptTime, j) => {
      const cell = stops[j];
      cell.arrive = ptTime.arrive - 0.16;
      cell.release = ptTime.depart + 0.18;
      cell.leave = ms.monthLeave;
      cell.glow = color;
      const tf = photoTransform(cell);
      const isFinalStop = isLastMonth && j === photoTimes.length - 1 && !breath;
      const departAt = isFinalStop ? ptTime.depart + clk.holdLast : ptTime.depart;
      const departEase = isFinalStop ? "cubic-bezier(0.22, 1, 0.36, 1)" : "cubic-bezier(0.65, 0, 0.25, 1)";

      camFrames.push(`${pct(ptTime.arrive)} { transform: ${tf}; animation-timing-function: linear; }`);
      camFrames.push(`${pct(departAt)} { transform: ${tf}; animation-timing-function: ${departEase}; }`);
      auraFrames.push(`${pct(ptTime.arrive)} { background-color: ${color}; opacity: 0.72; animation-timing-function: ease-in-out; }`);
      auraFrames.push(`${pct(departAt)} { background-color: ${color}; opacity: 0.72; animation-timing-function: ease-in-out; }`);
    });

    if (breath) {
      const tf = clusterTransform(monthBounds[m]);
      const departAt = isLastMonth ? breath.depart + clk.holdLast : breath.depart;
      const departEase = isLastMonth ? "cubic-bezier(0.22, 1, 0.36, 1)" : "cubic-bezier(0.65, 0, 0.25, 1)";
      camFrames.push(`${pct(breath.arrive)} { transform: ${tf}; animation-timing-function: linear; }`);
      camFrames.push(`${pct(departAt)} { transform: ${tf}; animation-timing-function: ${departEase}; }`);
      auraFrames.push(`${pct(breath.arrive)} { background-color: ${color}; opacity: 0.78; animation-timing-function: ease-in-out; }`);
      auraFrames.push(`${pct(departAt)} { background-color: ${color}; opacity: 0.78; animation-timing-function: ease-in-out; }`);
    }
  });

  camFrames.push(`100% { transform: perspective(1100px) scale(1) rotateX(24deg) rotateZ(-16deg) translate3d(0px, 0px, 0px); }`);
  auraFrames.push(`100% { background-color: #121212; opacity: 0.2; }`);

  const style = el(
    "style",
    "",
    `@keyframes ${name}-cam { ${camFrames.join(" ")} }
     @keyframes ${name}-aura { ${auraFrames.join(" ")} }`,
  );

  const rig = el("div", "tour-rig");
  const aura = el("div", "tour-aura");
  const stage = el("div", "tour-stage", aura, rig);
  stage.setAttribute("aria-hidden", "true");
  stage.style.cssText =
    `--lead:${clk.lead}s;--cam-dur:${clk.totalCam.toFixed(2)}s;` +
    `--tw-cam:${name}-cam;--tw-aura:${name}-aura;`;
  animateWall(stage, rig, cells, monthCells.flat(), clk, COL_W, wallTile);

  // Just the photos: each one's date sits on it while the camera is there.
  return fragment(style, stage);
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Parse flexible date strings ("2026-01-14", "2026-01", "Jan 14", "01/14/2026",
// "January 14, 2026", or month names/numbers) into sortable month/day info.
function parsePhotoDate(value) {
  if (value == null || value === "") return null;
  if (typeof value === "number" && value >= 1 && value <= 12) {
    return { year: 0, month: value - 1, day: 0, sortKey: value * 100, dateLabel: "" };
  }
  const str = String(value).trim();

  // ISO: 2026-01-14 or 2026-01
  let m = str.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/);
  if (m) {
    const year = Number(m[1]);
    const month = Math.max(0, Math.min(11, Number(m[2]) - 1));
    const day = m[3] ? Number(m[3]) : 0;
    return { year, month, day, sortKey: year * 10000 + (month + 1) * 100 + day, dateLabel: day ? `${SHORT_MONTHS[month]} ${day}` : "" };
  }

  // Slash: 01/14/2026 or 1/14
  m = str.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if (m) {
    const month = Math.max(0, Math.min(11, Number(m[1]) - 1));
    const day = Number(m[2]);
    const rawYear = m[3] ? Number(m[3]) : 0;
    const year = rawYear && rawYear < 100 ? 2000 + rawYear : rawYear;
    return { year, month, day, sortKey: year * 10000 + (month + 1) * 100 + day, dateLabel: `${SHORT_MONTHS[month]} ${day}` };
  }

  // Named month: "Jan 14", "January 14, 2026", "February"
  m = str.match(/^([A-Za-z]+)(?:\s+(\d{1,2}))?(?:,?\s+(\d{4}))?$/);
  if (m) {
    const needle = m[1].toLowerCase().slice(0, 3);
    const month = SHORT_MONTHS.findIndex((s) => s.toLowerCase() === needle);
    if (month >= 0) {
      const day = m[2] ? Number(m[2]) : 0;
      const year = m[3] ? Number(m[3]) : 0;
      return { year, month, day, sortKey: year * 10000 + (month + 1) * 100 + day, dateLabel: day ? `${SHORT_MONTHS[month]} ${day}` : "" };
    }
  }

  return null;
}

// Group wall photos chronologically by month. Supports:
//   - [{ src, date, caption? }, ...] (any count per month, sorted by date)
//   - ["01.jpg", ..., "12.jpg"] or 12 (1 per month, January..December)
function groupWallPhotos(photos) {
  const list = Array.isArray(photos) ? photos : Array.from({ length: Number(photos) || 12 }, () => ({}));
  const normalized = list.map((raw, idx) => {
    const item = typeof raw === "string" ? { src: raw } : { ...raw };
    const parsed = parsePhotoDate(item.date ?? item.month);
    return { item, parsed, idx };
  });

  // An explicit null means the importer couldn't date the photo. Even a
  // batch of exactly 12 undated screenshots must not become January–December.
  const hasDates = normalized.some((e) => e.parsed || e.item.date === null);
  if (hasDates) {
    normalized.sort((a, b) => {
      if (a.parsed && b.parsed) return a.parsed.sortKey - b.parsed.sortKey || a.idx - b.idx;
      if (a.parsed) return -1;
      if (b.parsed) return 1;
      return a.idx - b.idx;
    });

    const buckets = new Map();
    normalized.forEach(({ item, parsed }, i) => {
      const monthIndex = parsed ? parsed.month : 0;
      const year = parsed ? parsed.year : 0;
      const key = parsed ? `${year}-${monthIndex}` : "undated";
      if (!buckets.has(key)) {
        const name = parsed ? MONTHS[monthIndex] : "Memories";
        const short = parsed ? SHORT_MONTHS[monthIndex] : name;
        buckets.set(key, { key, monthIndex, year, name, short, photos: [] });
      }
      const dateLabel = parsed?.dateLabel || item.label || "";
      const photo = {
        src: item.src,
        detail: item.detail,
        date: item.date,
        caption: item.caption || "",
        dateLabel,
        label: item.label || dateLabel || buckets.get(key).name,
        tone: (monthIndex * 2 + buckets.get(key).photos.length + i) % 6,
      };
      buckets.get(key).photos.push(photo);
    });
    return [...buckets.values()];
  }

  // Undated fallback: 12 items map to Jan..Dec; any other count maps sequentially.
  return normalized.map(({ item }, i) => {
    const monthIndex = list.length === 12 ? i : i % 12;
    const name = list.length === 12 ? MONTHS[i] : item.label || "Photo " + (i + 1);
    return {
      key: String(i),
      monthIndex,
      year: 0,
      name,
      short: SHORT_MONTHS[monthIndex],
      photos: [{ src: item.src, caption: item.caption || "", dateLabel: "", label: item.label || name, tone: i % 6 }],
    };
  });
}

// The wall's photos as { src, label }. photos is a number of stand-ins, or a
// list of files or { src, label, date } objects. Twelve photos are labelled by month.
function wallPhotos(photos) {
  const list = Array.isArray(photos) ? photos : Array.from({ length: Number(photos) || 12 }, () => ({}));
  return list.map((photo, i) => {
    const item = typeof photo === "string" ? { src: photo } : { ...photo };
    const parsed = parsePhotoDate(item.date ?? item.month);
    item.label ??= parsed?.dateLabel || (parsed ? MONTHS[parsed.month] : null) || (list.length === 12 ? MONTHS[i] : "Photo " + (i + 1));
    return item;
  });
}

// One photo on a wedding card, or a coloured stand-in until the photo exists.
function weddingPhoto(photo, label, k) {
  const item = typeof photo === "string" ? { src: photo } : { ...photo };
  const tile = el("div", "wedding-photo");
  const placeholder = () => {
    tile.replaceChildren(el("span", "", item.label || label || "♥"));
    tile.classList.add("empty", "tone-" + (k % 6));
  };
  if (!item.src) {
    placeholder();
    return tile;
  }
  const img = el("img");
  img.src = item.src;
  img.alt = "";
  img.onerror = placeholder;
  tile.append(img);
  return tile;
}

// One photo on the wall, or a coloured stand-in until the photo exists.
function wallTile({ src, label, dateLabel }, k, shape) {
  const tile = el("div", "tile " + shape);
  const date = dateLabel ? el("span", "tile-date", dateLabel) : null;
  const placeholder = () => {
    tile.replaceChildren(el("span", "", label));
    if (date) tile.append(date);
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
  if (date) tile.append(date);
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
