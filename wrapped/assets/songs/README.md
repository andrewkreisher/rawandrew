Songs go here (mp3 or m4a work on every phone). Then in `js/slides.js` give a slide:

- `song: "file.mp3"` to play it from the start, or
- `song: { file: "file.mp3", start: 42 }` to start 42 seconds in (good for jumping to the chorus), or
- `song: { file: "file.mp3", start: 42, end: 70 }` to keep looping that span, or
- `song: "none"` for silence.

A slide without a `song` keeps whatever was already playing.
