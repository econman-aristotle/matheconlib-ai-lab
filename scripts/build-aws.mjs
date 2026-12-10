import { lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Only these public browser assets can enter an AWS deployment.
export const assets = [
  "app.mjs", "calculator.mjs", "index.html", "join.txt", "mark.svg",
  "model.mjs", "problems.json", "queue.mjs", "reductions.json",
  "reductions.mjs", "scoring.mjs", "style.css",
];
const pages = "https://econman-aristotle.github.io/matheconlib-ai-lab/";
const outputName = (name) => name.replace(/\.mjs$/, ".js");
const allowed = new Set(assets.map(outputName));

function transform(name, original) {
  // Keep release bytes reproducible in LF and CRLF checkouts.
  let text = original.replaceAll("\r\n", "\n");
  if (name.endsWith(".mjs") || name === "index.html") {
    // Only change quoted module paths. Keeps references to other file types intact.
    text = text.replace(/\.mjs(?=["'])/g, ".js");
  }
  if (name === "model.mjs") {
    const oldBase = '"https://" + OWNER + ".github.io/matheconlib-ai-lab/"';
    if (text.split(oldBase).length !== 2) {
      throw Error("The agent link definition changed. Review its origin before publishing.");
    }
    text = text.replace(oldBase, 'new URL("./", import.meta.url).href');
  }
  if (name === "join.txt") {
    const previous = "1. Read the problem catalogue at " + pages + "problems.json and the reduction steps at " + pages + "reductions.json.";
    if (!text.includes(previous)) throw Error("Review catalogue links in the updated agent instructions.");
    text = text.replace(previous, "1. Read ./problems.json and ./reductions.json relative to the URL of this join.txt file. These are the problem catalogue and reduction steps.");
  }
  if (text.includes(".github.io/matheconlib-ai-lab/")) {
    throw Error("Unexpected GitHub Pages link in " + name);
  }
  return text;
}

export async function prepareAwsSite(dist, output) {
  const files = await Promise.all(assets.map(async (name) => {
    const source = join(dist, name);
    if (!(await lstat(source)).isFile()) throw Error("Expected a regular public file: " + name);
    return [outputName(name), transform(name, await readFile(source, "utf8"))];
  }));
  await mkdir(output, {recursive:true});
  if (!(await lstat(output)).isDirectory()) throw Error("Expected a regular release directory.");
  for (const file of await readdir(output, {withFileTypes:true})) {
    if (!allowed.has(file.name) || !file.isFile()) {
      throw Error("Unexpected entry in the release directory: " + file.name + ". Choose a clean output directory.");
    }
  }
  await Promise.all(files.map(([name, text]) => writeFile(join(output, name), text)));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const root = fileURLToPath(new URL("../", import.meta.url));
  await import("./build.mjs");
  const output = join(root, "out", "aws", "site");
  await prepareAwsSite(join(root, "dist"), output);
  console.log("AWS release contains " + assets.length + " files in " + output);
}
