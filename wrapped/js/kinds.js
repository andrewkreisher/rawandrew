// One function per slide kind. Each takes the slide's object from slides.js
// and returns the element to show. To add a kind, add a function here and
// style it in css/wrapped.css under .kind-<name>.

export const kinds = {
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
    const total = photos.length;
    const parts = document.createDocumentFragment();

    // With `timeline: true` the photos first arrive one by one along a line,
    // then fly into the wall. `wait` is when the wall starts, in seconds.
    let wait = 0;
    if (s.timeline) {
      const step = 0.55;
      const lead = 0.4;
      wait = lead + (total - 1) * step + 0.3;
      const stops = photos.map((photo, i) =>
        el(
          "div",
          "stop " + (i % 2 ? "down" : "up"),
          el("div", "card", wallTile(photo, i, "still")),
          el("span", "dot"),
          el("span", "when", el("b", "", String(i + 1).padStart(2, "0")), " ", photo.label),
        ),
      );
      stops.forEach((stop, i) => stop.style.setProperty("--i", i));
      const track = el("div", "track", el("div", "line", el("i")), ...stops);
      const timeline = el("div", "timeline", track);
      timeline.setAttribute("aria-hidden", "true");
      timeline.style.cssText = `--n:${total};--step:${step}s;--lead:${lead}s;--wait:${wait}s`;
      parts.append(timeline);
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
  text: "marquee",
  photo: "blobs",
  ask: "burst",
  wall: "none",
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

function countUp(node, target) {
  if (typeof target !== "number") {
    node.textContent = target ?? "";
    return node;
  }
  const start = performance.now() + COUNT_DELAY;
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
