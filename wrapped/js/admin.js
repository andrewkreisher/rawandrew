// The admin page: every slide in a list, a live preview to click through, and
// checks for things still to do. It reads js/slides.js directly, so it always
// matches what she will see.

import { settings, slides } from "./slides.js";
import { kinds } from "./kinds.js";

const TRANSITIONS = ["circle", "rise", "wipe", "zoom", "split", "back"];
const MOTIFS = ["burst", "rings", "stripes", "blobs", "marquee", "none"];

const $ = (id) => document.getElementById(id);
const list = $("slides");
const frame = $("frame");
const deviceFrame = $("device-frame");
const viewport = $("viewport");

let selected = 0;
let themes = {};

// ---------- Reading the slides ----------

function songAt(i) {
  for (let j = i; j >= 0; j--) if (slides[j].song !== undefined) return { song: slides[j].song, own: j === i };
  return { song: "none", own: false };
}

function songFile(song) {
  if (!song || song === "none") return null;
  return typeof song === "string" ? song : song.file;
}

function summary(s) {
  return s.title || s.text || s.caption || s.kicker || s.label || "(no words)";
}

function seconds(s) {
  const d = s.duration ?? settings.duration;
  return d === 0 ? "waits for tap" : d + "s";
}

function todos(s) {
  return (JSON.stringify(s).match(/TODO/g) || []).length;
}

// Files this slide needs from assets/.
function filesOf(s) {
  const files = [];
  if (s.kind === "photo" && s.src) files.push(s.src);
  if (s.kind === "wall" && Array.isArray(s.photos)) {
    files.push(...s.photos.map((p) => (typeof p === "string" ? p : p?.src)).filter(Boolean));
  }
  if (s.kind === "top5" || s.kind === "feast") files.push(...s.items.map((item) => item.img).filter(Boolean));
  if (s.kind === "weddings" && Array.isArray(s.items))
    files.push(...s.items.flatMap((item) => (item.photos || []).map((p) => p.src || p)));
  const song = songFile(s.song);
  if (song) files.push("assets/songs/" + song);
  return files;
}

function problems(s, i) {
  const out = [];
  if (!kinds[s.kind]) out.push(`no kind called "${s.kind}"`);
  if (!s.id) out.push("no id, so ?slide= cannot open it");
  else if (slides.findIndex((t) => t.id === s.id) !== i) out.push(`id "${s.id}" is used twice`);
  if (s.theme && Object.keys(themes).length && !themes[s.theme]) out.push(`no theme called "${s.theme}"`);
  if (s.transition && !TRANSITIONS.includes(s.transition)) out.push(`no transition called "${s.transition}"`);
  if (s.motif && !MOTIFS.includes(s.motif)) out.push(`no motif called "${s.motif}"`);
  if (s.kind === "wall" && !Array.isArray(s.photos)) out.push(`photo wall uses ${s.photos || 12} stand-ins`);
  return out;
}

// ---------- The list ----------

function render() {
  list.replaceChildren(
    ...slides.map((s, i) => {
      const row = document.createElement("li");
      row.className = "row";
      row.tabIndex = 0;
      row.dataset.i = i;
      const theme = themes[s.theme || "dark"] || {};
      const { song, own } = songAt(i);
      const file = songFile(song);
      const count = todos(s);
      const meta = [
        s.id ? `#${s.id}` : "no id",
        s.kind,
        s.theme || "dark",
        seconds(s),
        file ? `♪ ${file}${own ? "" : " (carried on)"}` : "♪ silence",
        s.transition && `→ ${s.transition}`,
        s.motif && `◐ ${s.motif}`,
      ].filter(Boolean);
      row.innerHTML = `
        <span class="num">${i + 1}</span>
        <span class="swatch" style="--bg:${theme.bg || "#333"};--fg:${theme.fg || "#fff"};--accent:${theme.accent || "#888"}">Aa</span>
        <span class="info">
          <span class="name"></span>
          <span class="meta"></span>
          <span class="warn"></span>
        </span>
        <span class="side">
          ${count ? `<span class="todo">${count} TODO</span>` : `<span class="done">ready</span>`}
          <a class="open" href="index.html?slide=${encodeURIComponent(s.id || i)}" target="_blank" rel="noopener" title="Open on its own">↗</a>
        </span>`;
      row.querySelector(".name").textContent = summary(s);
      row.querySelector(".meta").textContent = meta.join(" · ");
      const warn = problems(s, i);
      row.querySelector(".warn").textContent = warn.join(" · ");
      row.querySelector(".warn").hidden = !warn.length;
      row.addEventListener("click", (event) => {
        if (event.target.closest("a")) return;
        select(i, true);
      });
      return row;
    }),
  );
  highlight(selected);

  const total = slides.reduce((sum, s) => sum + (s.duration ?? settings.duration), 0);
  const left = slides.reduce((sum, s) => sum + todos(s), 0);
  const timing = total ? `about ${total}s of auto-advance` : "every slide waits for a tap";
  $("totals").textContent = `${slides.length} slides · ${timing} · ${left} TODOs left`;
}

function highlight(i) {
  selected = i;
  for (const row of list.children) row.classList.toggle("current", Number(row.dataset.i) === i);
  list.children[i]?.scrollIntoView({ block: "nearest" });
  const s = slides[i];
  $("open").href = playerLink(s, i);
}

function playerLink(s, i) {
  return "index.html?slide=" + encodeURIComponent(s?.id ?? i);
}

// ---------- Files ----------

async function checkFiles() {
  const box = $("files");
  const needed = [];
  slides.forEach((s, i) => filesOf(s).forEach((path) => needed.push({ path, i })));
  if (!needed.length) {
    box.innerHTML = "<li class='muted'>No photos or songs are named in slides.js yet.</li>";
    return;
  }
  box.replaceChildren(
    ...needed.map(({ path, i }) => {
      const li = document.createElement("li");
      li.textContent = `${path} — slide ${i + 1}`;
      li.className = "checking";
      fetch(path, { method: "HEAD", cache: "no-store" })
        .then((r) => (li.className = r.ok ? "ok" : "missing"))
        .catch(() => (li.className = "missing"));
      return li;
    }),
  );
}

async function readThemes() {
  try {
    const css = await (await fetch("css/wrapped.css", { cache: "no-store" })).text();
    for (const m of css.matchAll(/\.theme-([\w-]+)\s*\{\s*--bg:\s*([^;]+);\s*--fg:\s*([^;]+);\s*--accent:\s*([^;]+);/g)) {
      themes[m[1]] = { bg: m[2].trim(), fg: m[3].trim(), accent: m[4].trim() };
    }
  } catch {
    themes = {};
  }
}

// ---------- The preview ----------

function send(message) {
  frame.contentWindow?.postMessage(message, location.origin);
}

function select(i, go) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  highlight(i);
  if (go) send({ cmd: "go", index: i });
}

function load() {
  const p = new URLSearchParams();
  p.set("slide", slides[selected]?.id ?? selected);
  if (!$("sound").checked) {
    p.set("autostart", "");
    p.set("mute", "");
  }
  if ($("hold").checked) p.set("hold", "");
  const t = $("transition").value;
  if (t !== "auto") p.set("transition", t);
  frame.src = "index.html?" + p.toString().replace(/=(?=&|$)/g, "");
}

function fit() {
  const [w, h] = $("device").value.split("x").map(Number);
  const box = viewport.getBoundingClientRect();
  const scale = Math.min(1, (box.width - 24) / w, (box.height - 24) / h);
  deviceFrame.style.width = w + "px";
  deviceFrame.style.height = h + "px";
  deviceFrame.style.transform = `scale(${scale})`;
  deviceFrame.style.marginBottom = (scale - 1) * h + "px";
  deviceFrame.style.marginRight = (scale - 1) * w + "px";
}

addEventListener("message", (event) => {
  if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
  if (event.data?.event === "slide") highlight(event.data.index);
});

$("prev").onclick = () => send({ cmd: "prev" });
$("next").onclick = () => send({ cmd: "next" });
$("replay").onclick = () => send({ cmd: "replay" });
$("play-transition").onclick = () => send({ cmd: "go", index: selected, transition: $("transition").value });
$("hold").onchange = (e) => send({ cmd: "hold", on: e.target.checked });
$("transition").onchange = (e) => send({ cmd: "transition", transition: e.target.value === "auto" ? null : e.target.value });
// Sound needs a tap inside the preview, so it reloads with the start screen showing.
$("sound").onchange = load;
$("device").onchange = fit;
$("copy").onclick = async () => {
  const url = new URL(playerLink(slides[selected], selected), location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    $("copy").textContent = "Copied";
  } catch {
    prompt("Link to this slide:", url);
  }
  setTimeout(() => ($("copy").textContent = "Copy link"), 1500);
};
addEventListener("resize", fit);

document.addEventListener("keydown", (event) => {
  if (event.target.closest("select, input, textarea") || event.metaKey || event.ctrlKey) return;
  if (event.key === "ArrowDown" || event.key === "j") select(selected + 1, true);
  else if (event.key === "ArrowUp" || event.key === "k") select(selected - 1, true);
  else if (event.key === "r") send({ cmd: "replay" });
  else if (event.key === "t") $("play-transition").click();
  else return;
  event.preventDefault();
});

const wanted = new URLSearchParams(location.search).get("slide");
const found = slides.findIndex((s) => s.id === wanted);
if (found >= 0) selected = found;

await readThemes();
render();
checkFiles();
fit();
load();
