import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { animateWall } from "../js/wall.js";

// Drive the camera clock without a browser, including slow/failed requests
// and a slide that disappears before the end of the tour.
test("wall limits mounted tiles and expires close-ups on advance, pullback and exit", async (t) => {
  let frame, progress = 0, reduced = false;
  const live = new Set();
  const requests = [];
  const mounted = new Set();
  const stage = { isConnected: true, clientWidth: 390, clientHeight: 844, closest: () => null };
  const rig = {
    getAnimations: () => [{ effect: { getComputedTiming: () => ({ progress }) } }],
    append: (tile) => mounted.add(tile),
  };
  const makeTile = () => {
    const tile = {
      style: { setProperty() {} },
      classList: { toggle() {} },
      append(image) { image.parentNode = tile; },
      remove() { mounted.delete(tile); },
    };
    return tile;
  };
  globalThis.requestAnimationFrame = (fn) => { frame = fn; };
  globalThis.matchMedia = () => ({ matches: reduced });
  globalThis.getComputedStyle = () => ({ transform: "none" });
  globalThis.DOMMatrix = class {
    m11 = 1; m12 = 0; m14 = 0; m21 = 0; m22 = 1; m24 = 0;
    m41 = 0; m42 = 0; m44 = 1;
  };
  globalThis.Image = class {
    async decode() {}
    remove() { this.parentNode = null; }
    removeAttribute() {}
  };
  t.mock.method(globalThis, "fetch", async (url, { signal }) => {
    requests.push(signal);
    return { ok: url !== "1", blob: async () => url };
  });
  t.mock.method(URL, "createObjectURL", (url) => { live.add(url); return url; });
  t.mock.method(URL, "revokeObjectURL", (url) => live.delete(url));
  const stops = Array.from({ length: 53 }, (_, i) => ({
    arrive: i, release: i + 1, leave: i + 1, photo: { detail: String(i) },
  }));
  const cells = stops.map((hero, i) => ({
    hero, photo: hero.photo, h: 188, x: 0, y: i * 200, speed: -72, period: 10600,
  }));
  const start = () => animateWall(stage, rig, cells, stops, { totalCam: 55, pullback: 2 }, 150, makeTile);
  start();
  frame(0);
  await setImmediate();
  frame(1);
  assert.equal(mounted.size, 4);
  assert.equal(requests.length, 3);
  assert.equal(stops[0].image.parentNode, cells[0].tile);
  assert.ok(!stops[1].image && cells[1].tile);
  for (let i = 1; i < 53; i++) {
    progress = (i + 0.1) / 55;
    frame(i * 1000);
    await setImmediate();
    assert.ok(live.size <= 3);
    assert.ok(requests[i - 1].aborted);
  }
  assert.equal(requests.length, 53);
  progress = 1;
  frame(55000);
  assert.equal(live.size, 0);
  assert.ok(requests.every((request) => request.aborted));

  progress = 0;
  start();
  frame(0);
  stage.isConnected = false;
  frame(1);
  await setImmediate();
  assert.equal(live.size, 0);
  assert.ok(requests.every((request) => request.aborted));

  stage.isConnected = true;
  reduced = true;
  const before = requests.length;
  start();
  frame(0);
  assert.equal(requests.length, before);
});
