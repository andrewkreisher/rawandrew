// Lists the first three pictures in each wedding folder so the slide can
// show them. A static site can't read a folder, so the preview and the
// publisher write the lists to assets/photos/weddings/photos.js.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FOLDERS = ["wedding1", "wedding2", "wedding3"];
const IMAGE = /\.(png|webp|gif|jpe?g|avif)$/i;

export function prepareWeddings(root) {
  const dir = join(root, "assets/photos/weddings");
  mkdirSync(dir, { recursive: true });
  const photos = {};
  for (const folder of FOLDERS) {
    const folderDir = join(dir, folder);
    mkdirSync(folderDir, { recursive: true });
    const names = existsSync(folderDir) ? readdirSync(folderDir) : [];
    for (const name of names) {
      if (/\.(heic|heif)$/i.test(name)) {
        console.log(`Weddings: skipped ${folder}/${name}. Save it as a jpg or png.`);
      }
    }
    photos[folder] = names
      .filter((name) => IMAGE.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }))
      .slice(0, 3)
      .map((name) => `assets/photos/weddings/${folder}/${name}`);
  }
  const out = join(dir, "photos.js");
  const body =
    "// Written by scripts/weddings.mjs from wedding1, wedding2, and wedding3. Don't edit by hand.\n" +
    "export default " + JSON.stringify(photos, null, 2) + ";\n";
  if (existsSync(out) && readFileSync(out, "utf8") === body) return;
  writeFileSync(out, body);
}
