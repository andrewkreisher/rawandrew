// Everything she sees, in order. Edit this file to change the Wrapped.
//
// Each slide is one object. `kind` picks the layout (see js/kinds.js), `theme`
// picks the colours (see the .theme-* rules in css/wrapped.css). Every other
// field is specific to the kind:
//
//   title    kicker, title, sub
//   stat     kicker, number, unit, label, note
//              number can be a number (it counts up) or any text like "∞"
//   compare  kicker, title, left: { label, number }, right: { label, number }, note
//   list     kicker, title, items: [{ name, detail }]   (shown ranked 1, 2, 3...)
//   top5     kicker, title, items, countdown
//              items: up to 5, best first. Each is just a name in quotes, or
//              { name, detail, img } for a second line and a picture
//              (img is a file in assets/photos/; without one, a coloured
//              square with the first letter stands in). They fly in one by one and
//              stay. countdown: true reveals 5 first and #1 last.
//   text     kicker, text, note
//   photo    src, caption        (put images in assets/photos/)
//   wall     kicker, title, sub, photos, timeline
//              a tilted wall of many photos flying in and drifting.
//              photos is a list of files, like ["assets/photos/01.jpg", ...],
//              or { src, label } to name a photo, or a number for that many
//              coloured stand-ins. Twelve photos are labelled by month.
//              timeline: true first shows them one by one along a line.
//   ask      kicker, title, yes, no, afterYes, afterNo
//
// Optional on any slide:
//   id        a name, so ?slide=<id> opens straight on it while you work
//   duration  seconds before it moves on by itself (0 = waits for a tap,
//             the default; see settings below)
//   song      a file in assets/songs/ to play from this slide on:
//               song: "our-song.mp3"
//               song: { file: "our-song.mp3", start: 42 }   (start 42 seconds in)
//               song: "none"                                (silence)
//             Slides without a song keep the one from the slide before. The
//             same song on consecutive slides plays on without restarting.
//   transition  how this slide arrives when going forward:
//                 "circle" (grows from where she tapped), "rise", "wipe",
//                 "zoom" or "split". Without one, slides take turns.
//   motif     the moving shapes behind it: "burst", "rings", "stripes",
//               "blobs" or "marquee" (the kicker scrolling in giant letters).
//               Each kind has its own default.

export const settings = {
  // Seconds per slide when a slide does not set its own duration.
  // 0 means every slide waits for a tap.
  duration: 0,
};

export const slides = [
  {
    id: "intro",
    kind: "title",
    theme: "green",
    kicker: "2026",
    title: "Our Wrapped",
    sub: "A year of us, by the numbers.",
  },
  {
    id: "sotd",
    kind: "compare",
    theme: "pink",
    kicker: "Song of the Day",
    title: "Songs sent",
    left: { label: "Me → you", number: 0 },
    right: { label: "You → me", number: 0 },
    note: "TODO: who's winning?",
  },
  {
    id: "top-songs",
    kind: "list",
    theme: "purple",
    kicker: "Song of the Day",
    title: "Our top songs",
    items: [
      { name: "TODO song", detail: "artist" },
      { name: "TODO song", detail: "artist" },
      { name: "TODO song", detail: "artist" },
      { name: "TODO song", detail: "artist" },
      { name: "TODO song", detail: "artist" },
    ],
  },
  {
    id: "restaurant",
    kind: "stat",
    theme: "orange",
    kicker: "Our spot",
    number: 0,
    unit: "times",
    label: "at TODO restaurant",
    note: "TODO: usual order?",
  },
  {
    id: "top-restaurants",
    kind: "top5",
    theme: "red",
    kicker: "Where we ate",
    title: "Our top restaurants",
    items: [
      { name: "Restaurant 1", detail: "TODO: what we got" },
      { name: "Restaurant 2", detail: "" },
      { name: "Restaurant 3", detail: "" },
      { name: "Restaurant 4", detail: "" },
      { name: "Restaurant 5", detail: "" },
    ],
  },
  {
    id: "coffee",
    kind: "stat",
    theme: "yellow",
    motif: "burst",
    kicker: "Caffeinated",
    number: 0,
    unit: "coffees",
    label: "had together",
    note: "",
  },
  {
    id: "top-movies",
    kind: "top5",
    theme: "blue",
    kicker: "Movie nights",
    title: "Our top movies",
    items: [
      { name: "Movie 1", detail: "TODO: why it ranks" },
      { name: "Movie 2", detail: "" },
      { name: "Movie 3", detail: "" },
      { name: "Movie 4", detail: "" },
      { name: "Movie 5", detail: "" },
    ],
  },
  {
    id: "us",
    kind: "wall",
    theme: "dark",
    kicker: "Camera roll",
    title: "12 months of us",
    sub: "TODO: and counting.",
    timeline: true,
    // One photo per month. Until a file is there, a coloured stand-in shows.
    photos: [
      "assets/photos/months/01.jpg",
      "assets/photos/months/02.jpg",
      "assets/photos/months/03.jpg",
      "assets/photos/months/04.jpg",
      "assets/photos/months/05.jpg",
      "assets/photos/months/06.jpg",
      "assets/photos/months/07.jpg",
      "assets/photos/months/08.jpg",
      "assets/photos/months/09.jpg",
      "assets/photos/months/10.jpg",
      "assets/photos/months/11.jpg",
      "assets/photos/months/12.jpg",
    ],
  },
  {
    id: "words",
    kind: "text",
    theme: "red",
    kicker: "Your top genre",
    text: "TODO something sweet.",
    note: "",
  },
  {
    id: "ask",
    kind: "ask",
    theme: "green",
    duration: 0,
    kicker: "One more thing",
    title: "TODO: the question?",
    yes: "Yes",
    no: "Ask me in person",
    afterYes: "TODO: after yes",
    afterNo: "TODO: after ask in person",
  },
];
