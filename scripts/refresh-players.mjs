// Read only the public independent repository. GitHub credentials stay inside gh.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {readFile,writeFile} from "node:fs/promises";
import {REPO} from "../web/model.mjs";
import {refreshPlayers} from "../web/players.mjs";
import {collectSubmissions,createSnapshot} from "./review-index.mjs";
import {indexCatalog} from "../lib/reductions.mjs";

const run=promisify(execFile);
async function api(path) {
  if (!path.startsWith("/") || path.includes("..")) throw Error("Bad public API path");
  const {stdout}=await run("gh",["api","repos/"+REPO+path],{maxBuffer:24*1024*1024,windowsHide:true,timeout:30000});
  return JSON.parse(stdout);
}
const [snapshot,file]=await Promise.all([
  refreshPlayers(api),
  api("/contents/data/ledger.json?ref=lab-ledger"),
]);
if(file.encoding!=="base64"||!file.content)throw Error("Expected a versioned lab ledger");
const data=JSON.parse(Buffer.from(file.content,"base64").toString("utf8"));
if(data.version!==1 || !["awards","claims","revocations"].every(k=>Array.isArray(data[k])))throw Error("Invalid lab ledger");
const {settleReductions}=await import("../lib/reductions.mjs");
const projected=settleReductions(data);
// Preserve public proof provenance. Omit claim payloads, free-text reasons and review bodies.
const pick=(a,fields)=>Object.fromEntries(fields.filter(k=>a[k]!==undefined).map(k=>[k,a[k]]));
const identity=["login","userId","issue","problemId","points"];
snapshot.ledger={version:1,claims:projected.claims.map(c=>pick(c,identity)),
  revocations:projected.revocations.map(r=>pick(r,["pr","problemId"])),
  awards:projected.awards.map(a=>({...pick(a,[...identity,"polarity","pr","awardedAt","mergeCommit","quotedPoints","heldPoints","closure","reductionId"]),
    helpers:(a.helpers||[]).map(h=>pick(h,[...identity,"comment","heldPoints"]))}))};
snapshot.ledgerSha=file.sha;
const [roots,groups]=await Promise.all(["problems","reductions"].map(async name=>
  JSON.parse(await readFile(new URL("../catalog/"+name+".json",import.meta.url),"utf8"))));
snapshot.knownTargets=roots.filter(t=>t.kind==="known").map(t=>t.id);
// A dated, read-only fallback for first visits during a GitHub outage.
snapshot.reviews=createSnapshot(await collectSubmissions(api,data,indexCatalog(roots,groups).targets),snapshot);
await writeFile(new URL("../web/player-snapshot.mjs",import.meta.url),
  "// Public attribution only. Regenerate with node scripts/refresh-players.mjs.\nexport const publicSnapshot = "+JSON.stringify(snapshot,null,2)+";\n");
console.log("Public player snapshot",snapshot.asOf,JSON.stringify(snapshot.players),snapshot.ledger.awards.length,"proof records.");
