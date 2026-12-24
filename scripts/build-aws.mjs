import { lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Only these public browser assets can enter an AWS deployment.
export const assets = [
  "empirical.mjs", "empirical.css", "sources.json", "syllabus.json", "launch.json",
  "market.txt", "market-credit.mjs", "market-proof.mjs", "formal-map.mjs", "formal-map.css", "formal-desk.mjs", "formal-tasks.json", "formal-inventory.json", "formal-coordination.json",
  "board.mjs", "board.css",
  "discover.mjs", "identity.mjs", "lab.css", "players.mjs", "players.css",
  "player-snapshot.mjs", "player-awards.mjs", "research.css", "research.mjs",
  "regional-project.mjs", "regional-project.css", "regional-progress.json", "regional-join.txt",
  "app.mjs", "calculator.mjs", "index.html", "intake.mjs", "join.txt", "mark.svg",
  "atlas.mjs", "atlas.css", "atlas-worker.mjs", "atlas-stats.mjs", "census-config.mjs", "construction.mjs", "construction.css",
  "globe.mjs", "globe.css", "globe-layers.mjs", "globe-tools.mjs", "globe-tools.css", "earth-observations.mjs",
  "vendor/maplibre-gl.js", "vendor/maplibre-gl.css", "vendor/MAPLIBRE-LICENSE.txt", "globe-assets/sources.json",
  ...[0,1,2].flatMap(z => Array.from({length:2**z},(_,x)=>Array.from({length:2**z},(_,y)=>`globe-assets/world/${z}/${x}/${y}.jpg`)).flat()),
  "model.mjs", "problems.json", "queue.mjs", "reductions.json",
  "reductions.mjs", "runtime-config.mjs", "scoring.mjs", "style.css",
];
const outputName = (name) => name.replace(/\.mjs$/, ".js");
const allowed = new Set(assets.map(outputName));
const directories = new Set(assets.flatMap(name => {
  const parts=name.split("/");return parts.slice(0,-1).map((_,i)=>parts.slice(0,i+1).join("/"));
}));

function transform(name, original) {
  // Keep release bytes reproducible in LF and CRLF checkouts.
  let text = original.replaceAll("\r\n", "\n");
  if (name.endsWith(".mjs") || name === "index.html") {
    // Only change quoted module paths. Keeps references to other file types intact.
    text = text.replace(/\.mjs(?=["'])/g, ".js");
  }
  if (text.includes(".github.io/matheconlib-ai-lab/")) {
    throw Error("Unexpected GitHub Pages link in " + name);
  }
  return text;
}

export async function prepareAwsSite(dist, output) {
  const files = await Promise.all(assets.map(async (name) => {
    const source = join(dist, name);
    const parts=name.split("/");
    for(let i=1;i<parts.length;i++)if(!(await lstat(join(dist,...parts.slice(0,i)))).isDirectory())throw Error("Invalid source directory.");
    if (!(await lstat(source)).isFile()) throw Error("Expected a regular public file: " + name);
    if (name.includes("/")) return [name, await readFile(source)];
    return [outputName(name), transform(name, await readFile(source, "utf8"))];
  }));
  await mkdir(output, {recursive:true});
  if (!(await lstat(output)).isDirectory()) throw Error("Expected a regular release directory.");
  async function check(relative="") {
    for (const file of await readdir(join(output,relative), {withFileTypes:true})) {
      const n=relative ? relative+"/"+file.name : file.name;
      if(file.isDirectory()&&directories.has(n)){await check(n);continue;}
      if (!allowed.has(n) || !file.isFile()) throw Error("Unexpected entry in the release directory: " + n + ". Choose a clean output directory.");
    }
  }
  await check();
  await Promise.all(files.map(async ([name, text]) => {const dest=join(output,name);await mkdir(dirname(dest),{recursive:true});await writeFile(dest,text);}));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const root = fileURLToPath(new URL("../", import.meta.url));
  await import("./build.mjs");
  const output = join(root, "out", "aws", "site");
  await prepareAwsSite(join(root, "dist"), output);
  console.log("AWS release contains " + assets.length + " files in " + output);
}
