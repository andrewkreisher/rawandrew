// Both the preview and the publisher build the same static assets.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

export function prepareWall(root) {
  if (!existsSync(join(root, "assets/photos/inbox"))) return;
  const python = join(root, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  if (!existsSync(python)) {
    throw new Error("Set up the photo importer first (see assets/photos/README.md).");
  }
  execFileSync(python, ["-X", "utf8", "scripts/wall_photos.py"], { cwd: root, stdio: "inherit" });
}
