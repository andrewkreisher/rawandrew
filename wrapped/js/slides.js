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
//   top5     message, kicker, title, items, unit, countdown
//              message shows on its own first (leave it out to skip it).
//              items: up to 5, best first. Each is just a name in quotes, or
//              { name, detail, number, img }: a second line, a number shown
//              on the right with `unit` after it (like 12 visits), and a
//              picture (img is a file in assets/photos/; without one, a
//              coloured square with the first letter stands in). They fly in
//              one by one and stay. countdown: true reveals 5 first, #1 last.
//   metric   message, kicker, number, unit, items
//              message shows on its own first, then the number counts up and
//              every item is listed 1 to N in a list she can scroll. Items
//              are names in quotes, or { name, detail }. number defaults to
//              how many items there are.
//   twin     message, kicker, age, place, facts, note
//              like Spotify's Audio Twin. message shows on its own first,
//              then "A <age>-year-old in <place>" and each fact as a card.
//              facts: [{ label, value }], e.g. a top genre in common.
//   text     kicker, text, note
//   photo    src, caption        (put images in assets/photos/)
//   wall     kicker, title, sub, photos, timeline
//              a tilted wall of many photos flying in and drifting.
//              photos is a list of files, like ["assets/photos/01.jpg", ...],
//              or { src, label } to name a photo, or a number for that many
//              coloured stand-ins. Twelve photos are labelled by month.
//              timeline: true first shows them one by one along a line.
//   ask      kicker, title, yes, no, afterYes, afterNo
//   crossword  kicker, title, grid, clues, solved
//              a playable mini crossword. grid is one text per row, with #
//              for a black square; numbering is worked out from it. clues
//              maps each answer to its clue. solved shows once it's done.
//   krillion   kicker, title, prompts, done, seconds
//              a playable Krillion dive: each prompt shows for 3 seconds,
//              then she has `seconds` (25) to type one answer. prompts:
//              [{ prompt, answers: { plankton, clever, schooler, rare,
//              deep, krillion } }], each tier a list of accepted answers.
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
    message: "TODO: We ate out a lot this year.",
    kicker: "Where we ate",
    title: "Our top restaurants",
    unit: "visits",
    items: [
      { name: "Restaurant 1", number: 0, detail: "TODO: what we got" },
      { name: "Restaurant 2", number: 0 },
      { name: "Restaurant 3", number: 0 },
      { name: "Restaurant 4", number: 0 },
      { name: "Restaurant 5", number: 0 },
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
    id: "movies",
    kind: "metric",
    theme: "blue",
    message: "TODO: Movie nights were kind of our thing.",
    kicker: "Movie nights",
    unit: "movies watched",
    // Every movie, in order. The count above the list goes up by itself.
    items: [
      "Movie 1",
      "Movie 2",
      "Movie 3",
      "Movie 4",
      "Movie 5",
      "Movie 6",
      "Movie 7",
      "Movie 8",
      "Movie 9",
      "Movie 10",
      "Movie 11",
      "Movie 12",
    ],
  },
  {
    id: "games",
    kind: "top5",
    theme: "yellow",
    message: "TODO: And every day, our games.",
    kicker: "Daily games",
    title: "Our top games",
    unit: "days",
    items: [
      { name: "TODO crossword", number: 0, detail: "TODO" },
      { name: "TODO crossword", number: 0, detail: "TODO" },
      { name: "Krillion", number: 0, detail: "TODO" },
    ],
  },
  {
    id: "crossword",
    kind: "crossword",
    theme: "purple",
    kicker: "Your turn",
    title: "Our Mini",
    // Placeholder words. Rows top to bottom, # is a black square. The words
    // down have to read correctly too, so change the whole grid at once.
    grid: ["#FAST", "DONOR", "ARGUE", "SCENE", "HELD#"],
    clues: {
      FAST: "Speedy",
      DONOR: "Blood bank visitor",
      ARGUE: "Bicker",
      SCENE: "Part of an act",
      HELD: "Didn't let go of",
      DASH: "Sprint",
      FORCE: "May the ___ be with you",
      ANGEL: "Halo wearer",
      SOUND: "Noise",
      TREE: "Christmas ___",
    },
    solved: "TODO: something after solving.",
  },
  {
    id: "krillion",
    kind: "krillion",
    theme: "blue",
    kicker: "Krillion",
    title: "Three prompts. Rare answers sink you deeper.",
    done: "TODO: something after the dive.",
    // Placeholder prompts. Each answer goes in its tier, most obvious first:
    // plankton 10, clever 15 ("too clever"), schooler 30, rare 60, deep 85,
    // krillion 100. Every point is 10 metres down.
    prompts: [
      {
        prompt: "Name a fruit",
        answers: {
          plankton: ["apple", "banana", "orange", "strawberry", "grape"],
          clever: ["dragon fruit", "durian"],
          schooler: ["mango", "pineapple", "kiwi", "peach", "pear", "cherry", "watermelon", "blueberry", "lemon", "lime"],
          rare: ["lychee", "papaya", "guava", "fig", "pomegranate", "passion fruit", "persimmon", "apricot", "plum", "nectarine"],
          deep: ["rambutan", "mangosteen", "longan", "quince", "jackfruit", "kumquat", "starfruit", "loquat"],
          krillion: ["salak"],
        },
      },
      {
        prompt: "Name a pasta shape",
        answers: {
          plankton: ["spaghetti", "penne", "macaroni"],
          clever: ["orzo"],
          schooler: ["fettuccine", "linguine", "rigatoni", "lasagna", "ravioli", "fusilli", "farfalle", "tortellini", "rotini", "ziti"],
          rare: ["orecchiette", "pappardelle", "gnocchi", "cavatappi", "conchiglie", "bucatini", "tagliatelle", "ditalini"],
          deep: ["radiatori", "campanelle", "strozzapreti", "paccheri", "casarecce", "mafaldine", "trofie"],
          krillion: ["creste di gallo"],
        },
      },
      {
        prompt: "Name a planet or moon",
        answers: {
          plankton: ["mars", "earth", "jupiter", "saturn", "moon"],
          clever: ["pluto"],
          schooler: ["venus", "mercury", "neptune", "uranus"],
          rare: ["titan", "europa", "io", "ganymede", "callisto"],
          deep: ["enceladus", "triton", "phobos", "deimos", "charon", "miranda"],
          krillion: ["hyperion"],
        },
      },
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
    id: "twin",
    kind: "twin",
    theme: "purple",
    message: "Somewhere out there, someone listens just like you.",
    kicker: "Your Audio Twin",
    age: 27,
    place: "Puerto Rico",
    facts: [{ label: "Top genre in common", value: "TODO genre" }],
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
