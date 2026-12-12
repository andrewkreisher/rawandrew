// Lists every sticker in assets/photos/stickers/ so the party slide can show
// them all. A static site can't read a folder, so the preview and the
// publisher write the list to assets/photos/stickers/stickers.js.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const IMAGE = /\.(png|webp|gif|jpe?g|avif)$/i;

export function prepareStickers(root) {
  const dir = join(root, "assets/photos/stickers");
  if (!existsSync(dir)) return;
  const files = readdirSync(dir)
    .filter((name) => IMAGE.test(name))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => "assets/photos/stickers/" + name);
  const out = join(dir, "stickers.js");
  const body =
    "// Written by scripts/stickers.mjs from the files in this folder. Don't edit by hand.\n" +
    "export default " + JSON.stringify(files, null, 2) + ";\n";
  if (existsSync(out) && readFileSync(out, "utf8") === body) return;
  writeFileSync(out, body);
}
