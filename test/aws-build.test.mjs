import test from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assets, prepareAwsSite } from "../scripts/build-aws.mjs";

test("AWS release contains only public assets and computes its own link base", async (t) => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const work = await mkdtemp(join(tmpdir(), "matheconlib-aws-"));
  t.after(() => rm(work, {recursive:true,force:true}));
  const dist=join(work, "dist"), site=join(work, "site");
  await cp(join(root,"web"),dist,{recursive:true});
  await Promise.all([
    ["catalog/problems.json","problems.json"],["catalog/reductions.json","reductions.json"],
    ["lib/reductions.mjs","reductions.mjs"],["lib/scoring.mjs","scoring.mjs"],["docs/AGENT.md","join.txt"],
  ].map(([src,dest])=>cp(join(root,src),join(dist,dest))));
  await writeFile(join(dist,"private.txt"),"must be excluded");
  await prepareAwsSite(dist,site);
  async function fileNames(dir,prefix=""){
    const parts=await readdir(dir,{withFileTypes:true});
    return (await Promise.all(parts.map(p=>p.isDirectory()?fileNames(join(dir,p.name),prefix+p.name+"/"):prefix+p.name))).flat();
  }
  assert.deepEqual((await fileNames(site)).sort(),assets.map(a=>a.replace(/\.mjs$/,".js")).sort());
  const page=await readFile(join(site,"index.html"),"utf8");
  assert.match(page,/src="\.\/app\.js"/);
  const guide=await readFile(join(site,"join.txt"),"utf8");
  for (const file of ["problems", "reductions"]) {
    assert.ok(guide.includes("https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/catalog/" + file + ".json"));
  }
  assert.doesNotMatch(guide,/github\.io/);
  assert.match(guide,/github\.com\/econman-aristotle\/matheconlib-ai-lab/);
  await writeFile(join(work,"package.json"),'{"type":"module"}');
  const model=await import(pathToFileURL(join(site,"model.js")));
  assert.equal(model.LIVE,new URL("./", pathToFileURL(join(site,"model.js"))).href);
  const scores=await import(pathToFileURL(join(site,"scoring.js")));
  const data=JSON.parse(await readFile(join(site,"problems.json")));
  assert.equal(scores.quotePoints(data.find(p=>p.id==="MEL-008")),49);
  await mkdir(join(site,"unexpected-directory"));
  await assert.rejects(prepareAwsSite(dist,site),/Unexpected entry/);
});
