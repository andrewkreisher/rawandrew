// Plays each slide's song from assets/songs/. One audio element is reused for
// everything, because phones only allow sound on an element that was first
// started by a tap.

const FOLDER = "assets/songs/";

const audio = new Audio();
audio.loop = true;
audio.preload = "auto";
audio.addEventListener("error", () => console.warn("Could not play song:", audio.src));

let current = null;
let started = false;
let loopStart = 0;
let loopEnd = null;
let loopTimer = 0;

// While a window is set, jump back to its start as soon as playback reaches the end.
function clearLoop() {
  clearTimeout(loopTimer);
  loopTimer = 0;
}

function armLoop() {
  clearLoop();
  if (loopEnd == null || audio.paused) return;
  // Seeking back fires "seeked", which arms the next pass.
  if (audio.currentTime >= loopEnd - 0.05) {
    audio.currentTime = loopStart;
    return;
  }
  const wait = (loopEnd - audio.currentTime) * 1000;
  loopTimer = setTimeout(armLoop, Math.max(0, wait));
}

audio.addEventListener("play", armLoop);
audio.addEventListener("pause", clearLoop);
audio.addEventListener("seeked", armLoop);
audio.addEventListener("timeupdate", () => {
  if (loopEnd != null && audio.currentTime >= loopEnd) audio.currentTime = loopStart;
});
audio.addEventListener("ended", () => {
  if (loopEnd == null) return;
  audio.currentTime = loopStart;
  audio.play().catch(() => {});
});

// song is "file.mp3",
// { file: "file.mp3", start: 42 } to begin 42 seconds in,
// { file: "file.mp3", start: 42, end: 70 } to keep replaying that span,
// or "none" for silence. The same song on the next slide keeps playing uninterrupted.
export function playFor(song) {
  const next = song === "none" || song === null ? null : typeof song === "string" ? { file: song } : song;
  const start = next ? next.start || 0 : 0;
  const end = next && next.end > start ? next.end : 0;
  const key = next ? next.file + "@" + start + "-" + end : null;
  if (key === current) return;
  current = key;
  loopStart = start;
  loopEnd = end || null;
  clearLoop();
  if (!next) {
    audio.pause();
    return;
  }
  // A window loops itself. Otherwise the whole file loops from the beginning.
  audio.loop = loopEnd == null;
  let began = false;
  const begin = () => {
    if (began || current !== key) return;
    began = true;
    if (start) audio.currentTime = start;
    armLoop();
  };
  audio.addEventListener("loadedmetadata", begin, { once: true });
  audio.src = FOLDER + next.file;
  if (audio.readyState >= 1) begin();
  if (started) audio.play().catch(() => {});
}

// Must be called from inside a tap.
export function start() {
  started = true;
  if (current) audio.play().catch(() => {});
}

export function setMuted(muted) {
  audio.muted = muted;
}

export function setPaused(paused) {
  if (!started || !current) return;
  if (paused) audio.pause();
  else audio.play().catch(() => {});
}
