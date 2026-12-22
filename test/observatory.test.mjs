import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {validateIndex} from "../web/observatory.mjs";

const baseline=JSON.parse(await readFile(new URL("../web/baseline.json",import.meta.url),"utf8"));
test("the public fallback tracks the pinned libraries and reconciles gap counts", async ()=>{
  const pins=JSON.parse(await readFile(new URL("../web/sources.json",import.meta.url),"utf8"));
  const data=validateIndex(baseline);
  for(const p of pins)assert(data.projects.some(r=>p.repo===r.repo));
  assert.equal(data.totals.placeholders,data.totals.gaps+data.totals.covered);
});
test("reject duplicates, arbitrary source URLs, and inconsistent totals",()=>{
  for(const edit of [d=>d.projects[0].repo=d.projects[1].repo,d=>d.projects[0].repo="bad/a?x",d=>d.totals.bodies++,d=>d.projects[0].gaps++]){
    const d=structuredClone(baseline);
    edit(d);
    assert.throws(()=>validateIndex(d));
  }
});
