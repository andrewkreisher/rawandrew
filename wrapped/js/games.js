// The two playable slides: a mini crossword and a short Krillion dive.
// Anything inside [data-play] is left alone by the player, so taps and keys
// there play the game instead of changing slides.

export function crossword(s) {
  const grid = s.grid.map((row) => row.toUpperCase().split("").map((ch) => (ch === "#" ? null : ch)));
  const rows = grid.length;
  const cols = grid[0].length;
  const open = (r, c) => r >= 0 && c >= 0 && r < rows && c < cols && grid[r][c] !== null;

  // Number the grid like a newspaper does, and collect every word.
  const numbers = grid.map((row) => row.map(() => 0));
  const words = [];
  let n = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!open(r, c)) continue;
      const across = !open(r, c - 1) && open(r, c + 1);
      const down = !open(r - 1, c) && open(r + 1, c);
      if (!across && !down) continue;
      numbers[r][c] = ++n;
      if (across) words.push(word(n, "across", r, c, 0, 1));
      if (down) words.push(word(n, "down", r, c, 1, 0));
    }
  }
  function word(num, dir, r, c, dr, dc) {
    const cells = [];
    while (open(r, c)) cells.push([r, c]), (r += dr), (c += dc);
    const answer = cells.map(([y, x]) => grid[y][x]).join("");
    return { num, dir, cells, answer, clue: (s.clues || {})[answer] || "TODO clue for " + answer };
  }
  const ordered = [...words.filter((w) => w.dir === "across"), ...words.filter((w) => w.dir === "down")];

  const fill = grid.map((row) => row.map(() => ""));
  const boxes = grid.map((row, r) =>
    row.map((letter, c) => {
      const box = el("div", letter ? "cell" : "cell black");
      if (!letter) return box;
      if (numbers[r][c]) box.append(el("span", "num", String(numbers[r][c])));
      box.append(el("span", "letter", ""));
      box.onclick = () => {
        if (started && r === at.r && c === at.c) dir = dir === "across" ? "down" : "across";
        select(r, c);
      };
      return box;
    }),
  );

  const board = el("div", "board", ...boxes.flat());
  board.style.setProperty("--cols", cols);
  const keys = el("input", "keys");
  Object.assign(keys, { type: "text", value: " ", autocomplete: "off", spellcheck: false, ariaLabel: "Type a letter" });
  keys.setAttribute("autocapitalize", "characters");
  keys.setAttribute("autocorrect", "off");
  const clueNum = el("b", "", "");
  const clueText = el("span", "", "");
  const prev = el("button", "step", "‹");
  const next = el("button", "step", "›");
  prev.ariaLabel = "Previous clue";
  next.ariaLabel = "Next clue";
  const clueBar = el("div", "cluebar", prev, el("p", "clue", clueNum, clueText), next);
  const clock = el("span", "clock", "0:00");
  const status = el("p", "status", "");
  const game = el("div", "mini", el("div", "minihead", el("span", "", s.title || "The Mini"), clock), clueBar, el("div", "boardwrap", board, keys), status);
  game.dataset.play = "";

  let at = { r: 0, c: 0 };
  let dir = "across";
  let started = 0;
  let ticker = 0;
  let solved = false;

  const current = () => words.find((w) => w.dir === dir && w.cells.some(([r, c]) => r === at.r && c === at.c));

  function select(r, c, focus = true) {
    at = { r, c };
    if (!current()) dir = dir === "across" ? "down" : "across";
    paint();
    if (focus && !solved) keys.focus({ preventScroll: true });
    if (!started && !solved) {
      started = performance.now();
      ticker = setInterval(tick, 250);
    }
  }

  function paint() {
    const w = current();
    boxes.flat().forEach((box) => box.classList.remove("on", "here"));
    for (const [r, c] of w.cells) boxes[r][c].classList.add("on");
    boxes[at.r][at.c].classList.add("here");
    clueNum.textContent = w.num + (w.dir === "across" ? "A" : "D");
    clueText.textContent = w.clue;
  }

  function tick() {
    if (!game.isConnected) return clearInterval(ticker);
    const secs = Math.floor((performance.now() - started) / 1000);
    clock.textContent = Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
  }

  function put(letter) {
    fill[at.r][at.c] = letter;
    boxes[at.r][at.c].querySelector(".letter").textContent = letter;
  }

  const emptyIn = (w) => w.cells.find(([r, c]) => !fill[r][c]);

  // The next word along (or back), preferring one that still has gaps.
  function jumpWord(step) {
    const i = ordered.indexOf(current());
    const along = ordered.map((_, k) => ordered[(i + step * (k + 1) + ordered.length * 2) % ordered.length]);
    const w = along.find(emptyIn) || along[0];
    dir = w.dir;
    select(...(emptyIn(w) || w.cells[0]));
  }

  function type(letter) {
    if (solved) return;
    put(letter);
    const w = current();
    const i = w.cells.findIndex(([r, c]) => r === at.r && c === at.c);
    const later = w.cells.slice(i + 1).find(([r, c]) => !fill[r][c]);
    if (later) select(...later);
    else if (emptyIn(w)) select(...emptyIn(w));
    else if (ordered.some(emptyIn)) jumpWord(1);
    else paint();
    check();
  }

  function erase() {
    if (solved) return;
    if (fill[at.r][at.c]) return put(""), check();
    const w = current();
    const i = w.cells.findIndex(([r, c]) => r === at.r && c === at.c);
    if (i > 0) {
      select(...w.cells[i - 1]);
      put("");
    }
    check();
  }

  function check() {
    const letters = grid.flat();
    const typed = fill.flat();
    const full = letters.every((ch, k) => !ch || typed[k]);
    status.className = "status";
    status.textContent = "";
    if (!full) return;
    if (letters.every((ch, k) => !ch || typed[k] === ch)) return win();
    status.textContent = "Not quite, keep going";
    status.classList.add("wrong");
    board.classList.remove("shake");
    void board.offsetWidth;
    board.classList.add("shake");
  }

  function win() {
    solved = true;
    clearInterval(ticker);
    tick();
    keys.blur();
    boxes.flat().forEach((box) => box.classList.remove("on", "here"));
    grid.forEach((row, r) => row.forEach((_, c) => boxes[r][c].style.setProperty("--k", r + c)));
    board.classList.add("solved");
    status.textContent = `Solved in ${clock.textContent}. ${s.solved || ""}`.trim();
    status.classList.add("won");
  }

  keys.addEventListener("input", () => {
    const value = keys.value;
    keys.value = " ";
    if (value === "") return erase();
    const letter = value.replace(/[^a-z]/gi, "").slice(-1).toUpperCase();
    if (letter) type(letter);
  });
  keys.addEventListener("keydown", (event) => {
    const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (event.key === "Backspace" && keys.value === " ") {
      event.preventDefault();
      erase();
    } else if (event.key === "Tab" || event.key === "Enter") {
      event.preventDefault();
      jumpWord(event.shiftKey ? -1 : 1);
    } else if (moves[event.key]) {
      event.preventDefault();
      const [dr, dc] = moves[event.key];
      const along = dr ? "down" : "across";
      if (dir !== along) return (dir = along), select(at.r, at.c);
      let r = at.r + dr;
      let c = at.c + dc;
      while (r >= 0 && c >= 0 && r < rows && c < cols && !open(r, c)) (r += dr), (c += dc);
      if (open(r, c)) select(r, c);
    }
  });
  prev.onclick = () => jumpWord(-1);
  next.onclick = () => jumpWord(1);
  clueBar.querySelector(".clue").onclick = () => {
    dir = dir === "across" ? "down" : "across";
    select(at.r, at.c);
  };

  const first = ordered[0].cells[0];
  at = { r: first[0], c: first[1] };
  paint();

  return el("div", "content", game);
}

// Krillion's six rarity tiers. Every point sinks you 10 metres.
const TIERS = [
  { key: "plankton", name: "Plankton", points: 10 },
  { key: "clever", name: "Too Clever", points: 15 },
  { key: "schooler", name: "Schooler", points: 30 },
  { key: "rare", name: "Rare", points: 60 },
  { key: "deep", name: "Deep Cut", points: 85 },
  { key: "krillion", name: "One in a Krillion", points: 100 },
];
const METRES_PER_POINT = 10;
const PX_PER_METRE = 0.5;
const PREVIEW_S = 3;
const SECONDS = 25;
const SEA = ["#3fc6e8", "#1d86c9", "#124b9a", "#0b2560", "#050d2b", "#020410"];

export function krillion(s) {
  const prompts = s.prompts || [];
  const seconds = s.seconds || SECONDS;
  const deepest = Math.max(1, prompts.length * 100 * METRES_PER_POINT);

  const world = el("div", "world");
  world.append(el("div", "surface"));
  for (let m = 250; m <= deepest; m += 250) {
    const mark = el("div", "mark", el("span", "", m.toLocaleString() + " m"));
    mark.style.top = m * PX_PER_METRE + "px";
    world.append(mark);
  }
  for (let i = 0; i < 70; i++) {
    const speck = el("i", "speck");
    speck.style.cssText = `left:${Math.random() * 100}%;top:${-200 + Math.random() * (deepest * PX_PER_METRE + 900)}px;--z:${0.4 + Math.random()};animation-delay:${-Math.random() * 8}s`;
    world.append(speck);
  }
  const face = el("img", "face");
  face.alt = "";
  face.src = s.diver;
  const diver = el("div", "diver", face);
  const trail = el("div", "trail");
  const sea = el("div", "sea", world, trail, diver);
  sea.setAttribute("aria-hidden", "true");

  const depthNum = el("b", "", "0");
  const pips = el("div", "pips", ...prompts.map(() => el("i")));
  const hud = el("div", "hud", el("p", "depth", depthNum, el("span", "", " m")), pips);

  const label = el("p", "round", "");
  const clock = el("p", "clock", "");
  const top = el("div", "roundrow", label, clock);
  const promptText = el("p", "prompt", s.title || "How deep can you go?");
  const bar = el("div", "timer", el("i"));
  const input = el("input", "answer");
  Object.assign(input, { type: "text", autocomplete: "off", spellcheck: false, enterKeyHint: "go", placeholder: "Name one thing" });
  input.setAttribute("autocorrect", "off");
  const go = el("button", "dive", "Dive");
  go.type = "submit";
  const form = el("form", "say", input, go);
  const result = el("p", "result", "");
  const begin = el("button", "begin", "▼ Begin descent ▼");
  const card = el("div", "divecard", top, promptText, bar, form, result, begin);
  card.classList.add("idle");

  const content = el("div", "content", hud, card);
  let depth = 0;
  let round = -1;
  let timer = 0;
  let tick = 0;
  let open = false;
  const marks = [];

  begin.onclick = () => {
    input.focus({ preventScroll: true });
    content.dataset.play = sea.dataset.play = "";
    delete content.dataset.over;
    depth = 0;
    marks.length = 0;
    pips.querySelectorAll("i").forEach((pip) => (pip.className = ""));
    descend(0);
    card.className = "divecard";
    play(0);
  };

  // Never readOnly: iOS won't raise the keyboard for a readOnly input that was
  // tapped, and won't raise it later either once that input already has focus.
  input.addEventListener("beforeinput", (event) => {
    if (!open) event.preventDefault();
  });
  input.addEventListener("input", () => {
    if (!open) input.value = "";
  });

  form.onsubmit = (event) => {
    event.preventDefault();
    if (open && input.value.trim()) answer(input.value);
  };

  function play(i) {
    round = i;
    const p = prompts[i];
    pips.children[i].className = "now";
    label.textContent = prompts.length > 1 ? `Prompt ${i + 1} of ${prompts.length}` : "Your prompt";
    promptText.textContent = p.prompt;
    result.textContent = "";
    result.className = "result";
    input.value = "";
    input.placeholder = "Get ready…";
    card.classList.add("preview");
    countdown(PREVIEW_S, "fill");
    timer = setTimeout(() => {
      if (!sea.isConnected) return;
      card.classList.remove("preview");
      input.placeholder = "Name one thing";
      input.focus({ preventScroll: true });
      open = true;
      countdown(seconds, "drain");
      timer = setTimeout(() => answer(""), seconds * 1000);
    }, PREVIEW_S * 1000);
  }

  function countdown(secs, mode) {
    clearInterval(tick);
    const end = performance.now() + secs * 1000;
    const show = () => {
      if (!sea.isConnected) return clearInterval(tick);
      const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      clock.textContent = mode === "fill" ? `Starts in ${left}` : `${left}s`;
      clock.classList.toggle("low", mode === "drain" && left <= 5);
    };
    show();
    if (secs) tick = setInterval(show, 200);
    else clock.textContent = "";
    const fillBar = bar.firstChild;
    fillBar.style.transition = "none";
    fillBar.style.width = mode === "fill" ? "0%" : "100%";
    bar.className = "timer " + mode;
    void fillBar.offsetWidth;
    fillBar.style.transition = `width ${secs}s linear`;
    fillBar.style.width = mode === "fill" ? "100%" : "0%";
  }

  function answer(text) {
    if (!sea.isConnected) return;
    const tier = judge(prompts[round], text);
    if (!tier && text.trim()) {
      result.textContent = `“${text.trim()}” isn’t on the list. Try another.`;
      result.className = "result";
      void result.offsetWidth;
      result.className = "result miss";
      input.value = "";
      input.focus({ preventScroll: true });
      return;
    }
    open = false;
    clearTimeout(timer);
    countdown(0, "drain");
    marks.push(tier ? tier.key : "miss");
    pips.children[round].className = tier ? tier.key : "miss";
    if (tier) {
      result.innerHTML = "";
      result.append(el("b", "", tier.name), ` +${tier.points} · ${(tier.points * METRES_PER_POINT).toLocaleString()} m down`);
      result.className = "result hit " + tier.key;
      descend(depth + tier.points * METRES_PER_POINT);
    } else {
      result.textContent = "Time’s up.";
      result.className = "result miss";
    }
    timer = setTimeout(() => {
      if (!sea.isConnected) return;
      if (round + 1 < prompts.length) play(round + 1);
      else finish();
    }, tier ? 2600 : 1900);
  }

  function finish() {
    delete content.dataset.play;
    delete sea.dataset.play;
    input.blur();
    content.dataset.over = "";
    card.className = "divecard done";
    const best = TIERS.filter((t) => marks.includes(t.key)).pop();
    promptText.textContent =
      best?.key === "krillion" ? "You got the One in a Krillion!"
      : best ? `You got ${/^[AEIOU]/.test(best.name) ? "an" : "a"} ${best.name}, try again for the One in a Krillion…`
      : "Nothing this time, try again for the One in a Krillion…";
    begin.textContent = "Dive again";
  }

  // Sink the camera to `to` metres: the world scrolls up, the water darkens,
  // the depth counts up and the diver leaves a trail of bubbles.
  function descend(to) {
    const from = depth;
    depth = to;
    world.style.transform = `translateY(${-to * PX_PER_METRE}px)`;
    sea.style.backgroundColor = seaColour(to / deepest);
    if (to === from) return (depthNum.textContent = to.toLocaleString());
    diver.classList.remove("sinking");
    void diver.offsetWidth;
    diver.classList.add("sinking");
    for (let i = 0; i < 9; i++) {
      const bubble = el("i");
      bubble.style.cssText = `left:${44 + Math.random() * 12}%;--size:${5 + Math.random() * 9}px;animation-delay:${i * 0.12}s`;
      trail.append(bubble);
      setTimeout(() => bubble.remove(), 2600);
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 1800);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      depthNum.textContent = Math.round(from + (to - from) * eased).toLocaleString();
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  sea.style.backgroundColor = SEA[0];
  return fragment(sea, content);
}

function judge(prompt, text) {
  const said = norm(text);
  if (!said) return null;
  const forms = [said, said.replace(/es$/, ""), said.replace(/s$/, "")];
  for (const tier of [...TIERS].reverse()) {
    const list = (prompt.answers?.[tier.key] || []).map(norm);
    if (forms.some((f) => list.includes(f) || list.includes(f + "s"))) return tier;
  }
  return null;
}

function norm(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/^(the|a|an) /, "")
    .replace(/\s+/g, " ")
    .trim();
}

function seaColour(f) {
  const x = Math.max(0, Math.min(1, f)) * (SEA.length - 1);
  const i = Math.min(SEA.length - 2, Math.floor(x));
  const t = x - i;
  const a = hex(SEA[i]);
  const b = hex(SEA[i + 1]);
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(" ")})`;
}

function hex(h) {
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function fragment(...nodes) {
  const box = document.createDocumentFragment();
  box.append(...nodes);
  return box;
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
