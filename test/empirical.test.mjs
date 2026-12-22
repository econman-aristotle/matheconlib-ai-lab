import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { validateProgress } from "../web/empirical.mjs";
const load = file => readFile(new URL("../web/"+file,import.meta.url),"utf8");
const raw = await load("syllabus.json"), syllabus = JSON.parse(raw);
const snapshot = JSON.parse(await load("launch.json"));
const digest = createHash("sha256").update(raw).digest("hex");
const sources = JSON.parse(await load("sources.json"));

test("published syllabus has unique claims and versioned sources",()=>{
  const ids = syllabus.topics.flatMap(t=>t.goals.map(g=>g.id));
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(sources.find(s=>s.name==="MetricsLib" && s.paper.endsWith("2612.25815")));
  assert.ok(sources.find(s=>s.name==="Formal Economics"));
  for(const s of sources){
    assert.match(s.rev,/^[a-f0-9]{40}$/);
    assert.ok(s.leanFiles>0 && s.examples.length);
  }
  assert.ok(syllabus.topics.every(t=>t.sources.every(r=>sources.some(s=>s.repo===r))));
  assert.equal(validateProgress(snapshot,syllabus,digest).verified,snapshot.proofs.length);
});
test("incompatible or inflated counts and invalid axioms are rejected",()=>{
  for(const edit of [p=>p.verified++,p=>p.total++,p=>p.digest="x",p=>p.proofs[0].id="unknown",
    p=>p.proofs[1]=p.proofs[0],p=>p.proofs[0].axioms.push("sorryAx"),p=>p.proofs[0].proof=""]){
    const p = structuredClone(snapshot);
    edit(p);
    assert.throws(()=>validateProgress(p,syllabus,digest));
  }
});
