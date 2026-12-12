import wallPhotos from "../assets/photos/wall/photos.js?wall=2";
import allStickers from "../assets/photos/stickers/stickers.js";

// Everything she sees, in order. Edit this file to change the Wrapped.
//
// Each slide is one object. `kind` picks the layout (see js/kinds.js), `theme`
// picks the colours (see the .theme-* rules in css/wrapped.css). Every other
// field is specific to the kind:
//
//   title    title, sub
//   opening  lines, name, word, sub
//              each line shows on its own, then the name appears and the word
//              drops down from its matching letter like a crossword, then it
//              all turns Spotify green with sub (optional).
//              Taps skip ahead.
//   stat     number, unit, label, note, tally
//              number can be a number (it counts up) or any text like "∞"
//              tally: a list of lines instead of number. label shows first,
//              then each line arrives and adds one to the count.
//   compare  message, title, left: { label, number }, right: { label, number }, note
//              message shows on its own first (leave it out to skip it).
//              beats: [{ text, value, unit }] instead of message: each line
//              shows on its own, then its value (a number counts up, any
//              other text just appears), then moves off for the next one.
//   list     title, items: [{ name, detail }]   (shown ranked 1, 2, 3...)
//   top5     message, title, items, unit, countdown
//              message shows on its own first (leave it out to skip it).
//              items: usually 5 (all are shown), best first. Each is just a name in quotes, or
//              { name, detail, number, img }: a second line, a number shown
//              on the right with `unit` after it (like 12 visits), and a
//              picture (img is a file in assets/photos/; without one, a
//              coloured square with the first letter stands in). They fly in
//              one by one and stay. countdown: true reveals 5 first, #1 last.
//   metric   message, number, unit, items
//              message shows on its own first, then the number counts up and
//              every item is listed 1 to N in a list she can scroll. Items
//              are names in quotes, or { name, detail }. number defaults to
//              how many items there are.
//   feast    message, number, unit, label, title, items, countdown
//              a metric that turns into a top 5. message shows on its own
//              first, then the number counts up (number, or the visits added
//              together; any text like ">50?" just appears) and leaves.
//              Then a top 5 of places flies in. items
//              are the same as top5. unit is the word after the big number
//              and after each place's visits.
//   weddings message, number, unit, label, items, note
//              message shows on its own first, then the number counts up
//              (it defaults to how many items there are) and each wedding
//              gets its own card. items: [{ name, detail, photos }], where
//              photos is a list of files in assets/photos/; a coloured
//              stand-in shows until each file is there.
//   twin     message, title, age, place, facts, note, letter, open
//              like Spotify's Audio Twin. message shows on its own first,
//              then title at the top, "A <age>-year-old in <place>" (if age
//              and place are set) and each fact as a card. facts: [{ label, value }].
//              letter shows last with an `open` button that goes on to the
//              next slide.
//   text     text, note
//   photo    src, caption        (put images in assets/photos/)
//   wall     title, sub, photos, tour, timeline
//              a tilted wall of photos that drift endlessly.
//              photos can be a list of { src, date, caption? } in any order
//              (dates like "2026-01-14", "Jan 14", or "1/14" — automatically
//              sorted and grouped by month, with as many photos per month as
//              you want!), or plain file paths, or a number of stand-ins.
//              tour: true glides through each photo & monthly cluster in one
//              continuous 3D shot, then pulls back into the drifting wall of
//              every photo. It shows no text, just each photo's date small on
//              it. timeline: true uses the older Polaroid line.
//   ask      title, sticker, note, yes, no, yesTo, noTo
//              the question, quiet and centred, with its two buttons below; looks best with theme "blush".
//              sticker is a file in assets/photos/stickers/ that floats near
//              the bottom of the screen once the question finishes.
//              note is a small line under that sticker.
//              yesTo and noTo are the ids of the slides each button opens.
//              Yes sets off fireworks and the Lebanese and Puerto Rican flags
//              joining into a heart before its slide opens.
//   answer   title, src, caption, again, back
//              where a button on the question leads. src is a photo shown
//              in the middle (a stand-in shows until the file is there).
//              again is a button at the bottom that goes back to the slide
//              with the id in `back`.
//   sticker  who, src, say, again, back
//              a sticker of one of us on a plain white stage (theme "white")
//              saying `say` in a speech bubble, like a Scratch sprite. src is
//              the sticker (a transparent PNG looks best); a dashed stand-in
//              naming `who` shows until the file is there. again and back
//              work like on answer.
//   party    stickers
//              every sticker scattered around the screen, each dancing,
//              with fireworks when the slide opens. stickers is a list of
//              files; allStickers is everything in assets/photos/stickers/
//              (the list is rebuilt by publish.mjs and serve.mjs).
//   crossword  title, grid, clues, solved
//              a playable mini crossword. grid is one text per row, with #
//              for a black square; numbering is worked out from it. clues
//              maps each answer to its clue. solved shows once it's done.
//   krillion   title, prompts, done, seconds, diver
//              diver: a photo (in assets/photos/) that dives instead of the krill.
//              a playable Krillion dive: each prompt shows for 3 seconds,
//              then she has `seconds` (25) to type one answer. prompts:
//              [{ prompt, answers: { plankton, clever, schooler, rare,
//              deep, krillion } }], each tier a list of accepted answers.
//
// Optional on any slide:
//   id        a name, so ?slide=<id> opens straight on it while you work
//   branch    true for slides only reached from a button (like the answers
//             to the question). Keep them at the end; tapping on never
//             reaches them, and tapping back goes to the slide named in `back`.
//   duration  seconds before it moves on by itself (0 = waits for a tap,
//             the default; see settings below)
//   song      a file in assets/songs/ to play on this slide:
//               song: "our-song.mp3"
//               song: { file: "our-song.mp3", start: 42 }   (start 42 seconds in)
//               song: { file: "our-song.mp3", start: 42, end: 70 }
//                                                             (loop that span)
//             Slides without a song are silent. The same song on consecutive
//             slides plays on without restarting.
//   transition  how this slide arrives when going forward:
//                 "circle" (grows from where she tapped), "rise", "wipe",
//                 "zoom" or "split". Without one, slides take turns.
//   motif     the moving shapes behind it: "burst", "rings", "stripes",
//               "blobs", "hearts" or "marquee" (the slide's `kicker` text scrolling in
//               giant letters).
//               Each kind has its own default.
//   comment   a little sticker of one of us that pops up at the bottom once
//             the slide has arrived, saying something about it:
//               comment: { sticker: "rawanbaby.png", say: "we're never sharing that table" }
//             sticker is a file in assets/photos/stickers/ (leave it out for
//             just the bubble). Add side: "right" to put it on the right, and
//             at: 4 to pop up 4 seconds in instead.

export const settings = {
  // Seconds per slide when a slide does not set its own duration.
  // 0 means every slide waits for a tap.
  duration: 0,
};

export const slides = [
  {
    id: "intro",
    kind: "opening",
    theme: "letter",
    lines: [
      "Rawan, since I've met you I am so glad I've gotten the chance to spend so much time with you and do so many things that have brought me such joy.",
      "What better way to appreciate it than to look back...",
    ],
    name: "Rawan",
    word: "Wrapped",
  },
  {
    id: "sotd",
    kind: "compare",
    theme: "pink",
    beats: [
      { text: "You first shared a song of the day with me on", value: "January 7th" },
      { text: "Since then, we have sent each other", value: 103, unit: "songs" },
    ],
    title: "Songs sent",
    left: { label: "Me → you", number: 49 },
    right: { label: "You → me", number: 54 },
    song: { file: "bladebird.mp3", start: 12},
  },
  {
    id: "top-songs",
    kind: "list",
    theme: "purple",
    title: "SoTDs you have sent me that I've listened to the most",
    items: [
      { name: "Come Closer" },
      { name: "Bodys" },
      { name: "Blade Bird" },
      { name: "I Could Fall in Love" },
      { name: "Paprika" },
    ],
    song: { file: "comecloser.mp3"},
  },
  {
    id: "restaurant",
    kind: "feast",
    theme: "orange",
    message: "We had many many meals together this year.",
    number: 13,
    unit: "times",
    label: "at Lately Cafe",
    title: "Our top restaurants",
    items: [
      "Lately Cafe",
      "Beanstalk Cafe",
      "Cafe Mogador",
      "Metropol",
    ],
  },
  {
    id: "mogador",
    kind: "stat",
    theme: "red",
    motif: "burst",
    label: "Times we sat at the table immediately to the right of the entrance of Mogador, with Andrew feeling nauseaus, and Rawan being the loveliest date ever",
    tally: ["Our First Date", "Our anniversary date"],
    comment: { sticker: "intermission.png", say: "I will never ever not think this was the craziest coincidence..." },
  },
  {
    id: "feasts",
    kind: "feast",
    theme: "pink",
    message: "We might have had even more feasts than meals... ;)",
    number: ">50?",
    unit: "feasts",
    label: "this year",
    title: "Where we feasted",
    items: [
      "1152 44th Drive",
      "75 Orchard St",
      "542 Calle Mar Caribe",
      "R. dos Sapateiros 135, 1100-577 Lisboa",
      "Calle 187, kilometro 4.2, Río Grande",
    ],
  },
  {
    id: "movies",
    kind: "metric",
    theme: "blue",
    message: "You put me on to Letterboxd and some great movies this year...",
    unit: "movies watched together",
    // Every movie, in order. The count above the list goes up by itself.
    items: [
      "Marty Supreme",
      "Inglourious Basterds",
      "In the Mood for Love",
      "Submarine",
      "Superbad",
      "Backrooms",
      "The Basketball Diaries",
      "Moonlight",
      "The Odyssey",
      "The Shining",
      "Rosemary’s Baby",
      "Corpse Bride",
      "You Can See Everything",
      "Primetime",
      "Coraline",
      "Club Kid",
      "Fallen Angels",
    ],
    song: { file: "piledriver.mp3", start: 150},
  },
  {
    id: "games",
    kind: "top5",
    theme: "yellow",
    message: "One of my favorite things is fun games, especially when I get to play them with the funnest person.",
    title: "Our top games",
    unit: "days",
    items: [
      "Crosswords",
      "Krillion",
      "Jeopardy",
      "Connections",
      "Sudoku",
      { name: "Alphabet game", detail: "+ misc word games" },
      "Skyjo",
    ],
  },
  {
    id: "intermission",
    kind: "sticker",
    theme: "white",
    // TODO: put the sticker at this path (or change it).
    who: "one of us",
    src: "assets/photos/stickers/intermission.png",
    say: "Actually now that we're thinking of games, a quick intermission for some fun...",
  },
  {
    id: "crossword",
    kind: "crossword",
    theme: "purple",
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
    title: "Three prompts. Rare answers sink you deeper.",
    // Her picture diving instead of the krill. The krill shows until the file is there.
    diver: "assets/photos/krillion-diver.jpg",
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
    tour: true,
    // Drop originals in assets/photos/inbox/. Keep the sample tour until the first import.
    photos: wallPhotos.length ? wallPhotos : [
      { src: "assets/photos/months/01-a.jpg", date: "2026-01-09" },
      { src: "assets/photos/months/01-b.jpg", date: "2026-01-24" },
      { src: "assets/photos/months/02-a.jpg", date: "2026-02-07" },
      { src: "assets/photos/months/02-b.jpg", date: "2026-02-14" },
      { src: "assets/photos/months/02-c.jpg", date: "2026-02-26" },
      { src: "assets/photos/months/03-a.jpg", date: "2026-03-11" },
      { src: "assets/photos/months/03-b.jpg", date: "2026-03-28" },
      { src: "assets/photos/months/04-a.jpg", date: "2026-04-04" },
      { src: "assets/photos/months/04-b.jpg", date: "2026-04-16" },
      { src: "assets/photos/months/04-c.jpg", date: "2026-04-22" },
      { src: "assets/photos/months/04-d.jpg", date: "2026-04-29" },
      { src: "assets/photos/months/05-a.jpg", date: "2026-05-10" },
      { src: "assets/photos/months/05-b.jpg", date: "2026-05-25" },
      { src: "assets/photos/months/06-a.jpg", date: "2026-06-06" },
      { src: "assets/photos/months/06-b.jpg", date: "2026-06-19" },
      { src: "assets/photos/months/06-c.jpg", date: "2026-06-30" },
      { src: "assets/photos/months/07-a.jpg", date: "2026-07-04" },
      { src: "assets/photos/months/07-b.jpg", date: "2026-07-15" },
      { src: "assets/photos/months/07-c.jpg", date: "2026-07-23" },
      { src: "assets/photos/months/08-a.jpg", date: "2026-08-08" },
      { src: "assets/photos/months/08-b.jpg", date: "2026-08-21" },
      { src: "assets/photos/months/09-a.jpg", date: "2026-09-05" },
      { src: "assets/photos/months/09-b.jpg", date: "2026-09-18" },
      { src: "assets/photos/months/09-c.jpg", date: "2026-09-27" },
      { src: "assets/photos/months/10-a.jpg", date: "2026-10-12" },
      { src: "assets/photos/months/10-b.jpg", date: "2026-10-31" },
      { src: "assets/photos/months/11-a.jpg", date: "2026-11-16" },
      { src: "assets/photos/months/12-a.jpg", date: "2026-12-03" },
      { src: "assets/photos/months/12-b.jpg", date: "2026-12-11" },
      { src: "assets/photos/months/12-c.jpg", date: "2026-12-24" },
    ],
    song: { file: "paparazzi.mp3", start: 51},
  },
  {
    id: "weddings",
    kind: "weddings",
    theme: "pink",
    message: "You went to 3 weddings this year. Not a high number — but 3 more than last year.",
    unit: "weddings",
    label: "you went to this year",
    // One card per wedding. Replace the names, and drop each wedding's
    // pictures in assets/photos/weddings/ with these names (or change the
    // paths). Until a file is there, a coloured stand-in shows.
    items: [
      {
        name: "Wedding 1",
        detail: "TODO: whose wedding",
        photos: ["assets/photos/weddings/1-1.jpg", "assets/photos/weddings/1-2.jpg", "assets/photos/weddings/1-3.jpg"],
      },
      {
        name: "Wedding 2",
        detail: "TODO: whose wedding",
        photos: ["assets/photos/weddings/2-1.jpg", "assets/photos/weddings/2-2.jpg", "assets/photos/weddings/2-3.jpg"],
      },
      {
        name: "Wedding 3",
        detail: "TODO: whose wedding",
        photos: ["assets/photos/weddings/3-1.jpg", "assets/photos/weddings/3-2.jpg", "assets/photos/weddings/3-3.jpg"],
      },
    ],
  },
  {
    id: "twin",
    kind: "twin",
    theme: "purple",
    message: "Somewhere out there, someone listens just like you.",
    title: "Your Wrapped Twin",
    facts: [
      { label: "Age", value: "27" },
      { label: "Location", value: "Puerto Rico" },
    ],
    letter: "Your twin left a message for you. Would you like to open it?",
    open: "Open it",
  },
  {
    id: "ask",
    kind: "ask",
    theme: "blush",
    duration: 0,
    title: "Would you like to continue adding to these tallies, and allow me the privelage of being your b-boyfriend?",
    sticker: "btr.png",
    note: "(Puerto Rican Boyfriend remix)",
    song: { file: "prboyfriend.mp3", start: 5, end: 50},
    yes: "Yes",
    no: "No",
    yesTo: "yes",
    noTo: "no",
  },
  // Only reached from the buttons on the question above.
  {
    id: "yes",
    kind: "party",
    theme: "letter",
    branch: true,
    back: "ask",
    stickers: allStickers,
  },
  {
    id: "no",
    kind: "sticker",
    theme: "white",
    branch: true,
    back: "ask",
    // TODO: put the sticker at this path (or change it), and the song in assets/songs/.
    who: "one of us",
    src: "assets/photos/stickers/no.png",
    song: "TODO-no-song.mp3",
    say: ":(  are you sure?",
    again: "Answer again...",
  },
];
