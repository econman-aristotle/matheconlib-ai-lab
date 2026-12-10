import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../dist/", import.meta.url));
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
};
const server = http.createServer(async (req, res) => {
  try {
    const raw = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const file = path.resolve(root, "." + (raw === "/" ? "/index.html" : raw));
    if (!file.startsWith(root)) throw Error();
    const data = await readFile(file);
    res.setHeader(
      "content-type",
      (types[path.extname(file)] || "application/octet-stream") +
        "; charset=utf-8",
    );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Page not found");
  }
});
server.listen(Number(process.env.PORT || 4178), "127.0.0.1", () =>
  console.log("Local http://127.0.0.1:" + server.address().port + "/"),
);
