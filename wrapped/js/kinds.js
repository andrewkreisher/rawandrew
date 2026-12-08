// One function per slide kind. Each takes the slide's object from slides.js
// and returns the element to show. To add a kind, add a function here and
// style it in css/wrapped.css under .kind-<name>.

export const kinds = {
  title(s) {
    return wrap(
      el("p", "kicker", s.kicker),
      el("h1", "big", s.title),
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
    return wrap(
      el("p", "kicker", s.kicker),
      el("h2", "title", s.title),
      el("div", "sides", side(s.left), el("div", "vs", "vs"), side(s.right)),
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
      row.style.animationDelay = 0.3 + i * 0.15 + "s";
      return row;
    });
    return wrap(el("p", "kicker", s.kicker), el("h2", "title", s.title), el("ol", "rows", ...items));
  },

  text(s) {
    return wrap(el("p", "kicker", s.kicker), el("p", "quote", s.text), el("p", "note", s.note));
  },

  photo(s) {
    const img = el("img", "pic");
    img.src = s.src;
    img.alt = s.caption || "";
    img.onerror = () => img.replaceWith(el("div", "pic missing", "Missing photo:\n" + s.src));
    return wrap(img, el("p", "caption", s.caption));
  },

  ask(s) {
    const reply = el("p", "reply", "");
    const choose = (text) => () => {
      buttons.remove();
      reply.textContent = text;
      reply.classList.add("shown");
    };
    const yes = el("button", "btn primary", s.yes);
    const no = el("button", "btn", s.no);
    yes.onclick = choose(s.afterYes);
    no.onclick = choose(s.afterNo);
    const buttons = el("div", "buttons", yes, no);
    return wrap(el("p", "kicker", s.kicker), el("h1", "big", s.title), buttons, reply);
  },
};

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

function countUp(node, target) {
  if (typeof target !== "number") {
    node.textContent = target ?? "";
    return node;
  }
  const start = performance.now() + 300;
  const length = 1400;
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / length));
    const eased = 1 - Math.pow(1 - t, 3);
    node.textContent = Math.round(target * eased).toLocaleString();
    if (t < 1) requestAnimationFrame(step);
  };
  node.textContent = "0";
  requestAnimationFrame(step);
  return node;
}
