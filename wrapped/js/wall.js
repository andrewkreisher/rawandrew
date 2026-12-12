// The CSS camera and date captions share a clock. Keep only the part of the
// mosaic near that camera mounted, and never build a second copy for scrolling.
function nearScreen(matrix, x, y, width, height) {
  const w = matrix.m14 * x + matrix.m24 * y + matrix.m44;
  if (w <= 0) return false;
  // Project the tile center, allowing for a rotated tile and a preload margin.
  const dx = matrix.m11 * x + matrix.m21 * y + matrix.m41;
  const dy = matrix.m12 * x + matrix.m22 * y + matrix.m42;
  return Math.abs(dx) < width * w / 2 + 340 && Math.abs(dy) < height * w / 2 + 360;
}

// A 2400px image can require 17 MB decoded. Keep just this stop and the
// next two, with a small image underneath in case a download arrives late.
function detailWindow(stops) {
  const pending = new Map();
  let first = 0;

  async function load(stop, controller) {
    const { signal } = controller;
    try {
      const response = await fetch(stop.photo.detail, { signal });
      if (!response.ok) return;
      const blob = await response.blob();
      if (signal.aborted) return;
      const url = URL.createObjectURL(blob);
      const image = new Image();
      image.className = "tour-detail";
      image.alt = "";
      signal.addEventListener("abort", () => {
        image.remove();
        image.removeAttribute("src");
        URL.revokeObjectURL(url);
        stop.image = null;
      }, { once: true });
      image.src = url;
      await image.decode();
      if (!signal.aborted) stop.image = image;
    } catch {
      // An expired request or failed decode leaves the thumbnail visible.
      controller.abort();
    }
  }

  return (time) => {
    while (first < stops.length && time >= stops[first].release) {
      pending.get(first)?.abort();
      pending.delete(first);
      first++;
    }
    for (let i = first; i < Math.min(first + 3, stops.length); i++) {
      if (pending.has(i) || !stops[i].photo.detail) continue;
      const controller = new AbortController();
      pending.set(i, controller);
      load(stops[i], controller);
    }
  };
}

export function animateWall(stage, rig, cells, stops, clock, width, makeTile) {
  const details = detailWindow(stops);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let camera;
  let last;
  let drift = 0;

  function draw(now) {
    if (!stage.isConnected) {
      details(Infinity);
      return;
    }
    camera ??= rig.getAnimations()[0];
    const progress = camera?.effect.getComputedTiming().progress ?? 0;
    const time = progress * clock.totalCam;
    const pulledBack = time >= clock.totalCam - clock.pullback;
    details(pulledBack || reduced.matches ? Infinity : time);
    if (progress === 1 && !reduced.matches && !stage.closest(".held") && last != null) {
      drift += Math.min(0.1, (now - last) / 1000);
    }
    last = now;

    const transform = getComputedStyle(rig).transform;
    const matrix = transform === "none" ? new DOMMatrix() : new DOMMatrix(transform);
    const viewWidth = stage.clientWidth;
    const viewHeight = stage.clientHeight;
    for (const cell of cells) {
      const { x, h, hero, period } = cell;
      let y = cell.y;
      if (drift) {
        y += cell.speed * drift;
        y -= Math.round(y / period) * period;
      }
      if (!nearScreen(matrix, x, y, viewWidth, viewHeight)) {
        cell.tile?.remove();
        cell.tile = null;
        continue;
      }
      if (!cell.tile) {
        const tile = makeTile(cell.photo, cell.photo.tone, cell.shape);
        tile.style.left = `${x - width / 2}px`;
        tile.style.width = `${width}px`;
        tile.style.height = `${h}px`;
        if (hero) tile.style.setProperty("--glow", hero.glow);
        rig.append(tile);
        cell.tile = tile;
      }
      const tile = cell.tile;
      tile.style.top = `${y - h / 2}px`;
      tile.classList.toggle("lit", !pulledBack && !!hero && time >= hero.arrive && time < hero.leave);
      tile.classList.toggle("revealed", pulledBack);
      if (hero?.image && hero.image.parentNode !== tile) tile.append(hero.image);
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
