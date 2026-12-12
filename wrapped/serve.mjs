// A small local server for looking at the site while working on it.
//
//   node serve.mjs
//
// Then open the address it prints. The second address works from a phone on
// the same Wi-Fi. Nothing here is needed to host the site: any static host
// can serve this folder as it is.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { extname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareWall } from "./scripts/wall-photos.mjs";
import { prepareStickers } from "./scripts/stickers.mjs";
import { prepareWeddings } from "./scripts/weddings.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.env.PORT) || 4173;
prepareWall(root);
prepareStickers(root);
prepareWeddings(root);

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".woff2": "font/woff2",
};

createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const file = normalize(join(root, path.endsWith("/") ? path + "index.html" : path));
  // The Wi-Fi preview must not expose private originals or local tooling.
  const parts = relative(root, file).toLowerCase().split(sep);
  if (parts.some((part) => part.startsWith(".") || part === "inbox")) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, {
      "Content-Type": types[extname(file).toLowerCase()] || "application/octet-stream",
      // Always fetch fresh files, so edits show up on reload.
      "Cache-Control": "no-store",
    });
    response.end(body);
  } catch (error) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found: " + path);
  }
}).listen(port, () => {
  console.log("On this computer:  http://localhost:" + port + "/");
  Object.values(networkInterfaces())
    .flat()
    .filter((address) => address && address.family === "IPv4" && !address.internal)
    .forEach((address) => console.log("On your phone:     http://" + address.address + ":" + port + "/"));
});
