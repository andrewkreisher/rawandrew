# Animated photo wall (`us`)

Download the original files from Drive, unzip them, and put the whole batch in
`assets/photos/inbox/` (create the folder if needed). HEIC, HEIF, PNG, JPG, and
JPEG work. Keep all the photos you want there, directly inside that folder.

Restart `node serve.mjs` to preview, or run `node publish.mjs "Update photos"`
to publish. Both rebuild the wall automatically. Removing files from the inbox
removes their web copies on the next run. An empty inbox restores the sample
tour; a checkout with no inbox folder keeps the previously built wall.

Each original produces a small 480px WebP for the moving background and a
2400px WebP (quality 95) for close-ups. The player keeps only the current and
next two close-ups active. If a download is slow, its thumbnail stays visible.

Dates come from the original camera timestamp, digitization timestamp, PNG
creation text, then a date in the filename. Download times are never used.
Undated photos are listed in the terminal and appear together under “Memories”
at the end. To place one in a month, prefix its filename with `2026-03-14 `.

**Privacy:** The inbox is ignored by Git. Publishing makes the resized WebP
copies and their calendar dates public in `assets/photos/wall/`. Original
filenames, GPS coordinates, and other camera metadata are not included.

### One-time setup on a new computer

From the project root with Python 3.11+ on Windows:

```
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

On macOS/Linux use `python3` and `.venv/bin/python` instead. No Python is
needed to view the published site.

## Other photos

- A `photo` slide points its `src` at a file, for example `assets/photos/01.jpg`.
- The weddings slide uses `weddings/1-1.jpg`, `weddings/1-2.jpg`, `weddings/1-3.jpg` for the first wedding, `weddings/2-1.jpg` and so on for the second, and `weddings/3-1.jpg` and so on for the third. Rename the paths in `js/slides.js` if your files are called something else.

The admin page lists any photo that is named in `js/slides.js` but missing here.
