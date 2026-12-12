# Rawan

A Spotify Wrapped–style set of tap-through slides about us, made for a phone.

## Look at it

```
node serve.mjs
```

Open the address it prints; the second address works from a phone on the same Wi-Fi.

- Tap the right side to go forward, the left side to go back, press and hold to pause. Swiping also works. On a computer, use the arrow keys.
- Add `?slide=coffee` (any slide's `id`) to open straight on a slide while working on it.

## Admin page

Open `admin.html` (next to `index.html`) while working on it. It lists every slide with its kind, theme, timing, song and how many TODOs are left, and flags problems like a missing photo or song file, a duplicate `id`, or a misspelt kind or theme. Click a slide to see it in the phone preview beside the list. From there you can step through, replay a slide, keep it from moving on, try any transition into it, change the screen size, turn sound on, or copy a link straight to it.

The player also takes these switches in its address, which the admin page uses: `?autostart` skips the start screen, `?hold` stays on each slide until tapped, `?mute` turns songs off, and `?transition=zoom` uses one transition for everything. They can be combined, e.g. `index.html?slide=coffee&hold&mute`.

## Change it

- **Words and numbers**: `js/slides.js`. One object per slide, in order. The top of the file lists every kind and its fields. Copy a slide to add one; reorder or delete freely.
- **Top 5 lists**: the `top5` slide `games` in `js/slides.js`. Replace the names, best first. Add `number` and `unit` to show a count on the right. `message` is the line shown on its own first. Add `countdown: true` to reveal #5 first and #1 last.
- **Restaurants**: the `feast` slide `restaurant`. It opens with its `message`, counts the visits to your spot, then leaves for a top 5. Leave `number` off an item to hide its visit count. `listKicker` is the label on that list when it should differ from the count.
- **Feasts**: the `feast` slide `feasts`. Set `number` to how many feasts you had. The count shows on its own, then leaves for a top 5 of places — same `items` as a top 5, best first.
- **Movies**: the `metric` slide `movies`. Add every movie to `items`; the count goes up by itself, and the list scrolls once it is longer than the screen.
- **Games**: the `top5` slide `games` lists them (Crosswords, Krillion, Connections, Sudoku, Skyjo). After it come two playable slides. In `crossword`, `grid` holds the rows (`#` is a black square) and `clues` gives each answer its clue. The words down have to work too, so change the whole grid at once. In `krillion`, each of the `prompts` lists its accepted answers by rarity tier (`plankton` 10 points up to `krillion` 100). Every point sinks her 10 metres.
- **Audio Twin**: the `twin` slide `twin`. Change `age` and `place`, and replace the `TODO genre` in `facts` with the genre you share. Add more `{ label, value }` facts (star sign, when you listen) to show more cards.
- **Weddings**: the `weddings` slide `weddings`. It opens with its `message`, then counts up to the number of weddings (3) and shows one card per wedding. Drop jpg, png, or webp files into `assets/photos/weddings/wedding1` (Puerto Rico), `wedding2` (Lisbon), and `wedding3` (California). The first three in each folder, by filename, show on that card. Restart the preview or publish to pick them up.
- **Animated photo wall**: drop HEIC, PNG, or JPEG originals in `assets/photos/inbox/`. Preview and publish automatically build the dated wall. See [photo setup and privacy](assets/photos/README.md).
- **Single photos**: put them in `assets/photos/` and point a `photo` slide's `src` at them.
- **Songs**: put them in `assets/songs/` and give a slide `song: "file.mp3"` (or `{ file, start }` to start partway in). See `assets/songs/README.md`.
- **Commentary**: give any slide `comment: { sticker: "rawanbaby.png", say: "..." }` and a small version of that sticker (from `assets/photos/stickers/`) pops up at the bottom saying it once the slide has arrived. Add `side: "right"` to move it to the right, or `at: 4` to pop up 4 seconds in.
- **Colours**: the `.theme-*` lines near the bottom of `css/wrapped.css`. Add a line to make a new theme.
- **Transitions and backgrounds**: give a slide `transition: "circle"` (or `rise`, `wipe`, `zoom`, `split`) and `motif: "burst"` (or `rings`, `stripes`, `blobs`, `marquee`). Without them, transitions take turns and each kind has a default background. The animations themselves are in `css/wrapped.css`.
- **A new kind of slide**: add a function to `js/kinds.js` (it gets the slide's object and returns an element), then style it in `css/wrapped.css`.
- **Player behaviour** (timing, taps, progress bars): `js/main.js`. Default seconds per slide is `settings.duration` in `js/slides.js`. It is 0, so every slide waits for a tap and shows a small "Tap ›" hint once it has finished animating; give a slide its own `duration` to make it move on by itself.

## The old version

The earlier scrolling version is kept in `archive/scroll/`. With the server running, it is at `/archive/scroll/`.

## Live site

Published at https://andrewkreisher.github.io/rawandrew/wrapped/ from the public [rawandrew](https://github.com/andrewkreisher/rawandrew) repo. See `AGENTS.md` for how changes get there.
