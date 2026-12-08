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

// song is "file.mp3", or { file: "file.mp3", start: 42 } to begin 42 seconds in,
// or "none" for silence. The same song on the next slide keeps playing uninterrupted.
export function playFor(song) {
  const next = song === "none" || song === null ? null : typeof song === "string" ? { file: song } : song;
  const key = next ? next.file + "@" + (next.start || 0) : null;
  if (key === current) return;
  current = key;
  if (!next) {
    audio.pause();
    return;
  }
  audio.src = FOLDER + next.file;
  const start = next.start || 0;
  if (start) audio.addEventListener("loadedmetadata", () => (audio.currentTime = start), { once: true });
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
