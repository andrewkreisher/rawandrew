Photos go here.

- The photo wall (the `us` slide in `js/slides.js`) supports any number of photos per month with `{ src, date }` (plus optional `caption`). Dates can be `"2026-01-14"`, `"Jan 14"`, or `"1/14"`, in any order — they are automatically sorted, grouped by month during the tour, and all included in the drifting wall at the end. Rename the paths in `js/slides.js` if your files are called something else.
- A `photo` slide points its `src` at a file, for example `assets/photos/01.jpg`.
- The weddings slide uses `weddings/1-1.jpg`, `weddings/1-2.jpg`, `weddings/1-3.jpg` for the first wedding, `weddings/2-1.jpg` and so on for the second, and `weddings/3-1.jpg` and so on for the third. Rename the paths in `js/slides.js` if your files are called something else.

The admin page lists any photo that is named in `js/slides.js` but missing here.
