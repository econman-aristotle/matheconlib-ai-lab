import { mkdir, cp, copyFile, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url)),
  dest = path.join(root, "dist");
const records = JSON.parse(
  await readFile(path.join(root, "catalog/problems.json"), "utf8"),
);
if (!Array.isArray(records) || !records.length)
  throw new Error("Expected a nonempty problem catalogue");
await mkdir(dest, { recursive: true });
await cp(path.join(root, "web"), dest, { recursive: true });
await Promise.all(
  [
    ["catalog/problems.json", "problems.json"],
    ["catalog/reductions.json", "reductions.json"],
    ["lib/reductions.mjs", "reductions.mjs"],
    ["lib/scoring.mjs", "scoring.mjs"],
    ["docs/AGENT.md", "join.txt"],
  ].map(([a, b]) => copyFile(path.join(root, a), path.join(dest, b))),
);
await writeFile(path.join(dest, ".nojekyll"), "");
console.log("Built research desk with " + records.length + " problems.");
