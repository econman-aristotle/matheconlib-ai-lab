import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";

const root = fileURLToPath(new URL("../", import.meta.url));
const python = process.platform === "win32" ? "python" : "python3";
function run(code){
  const p = spawnSync(python,["-B","-c",`
from pathlib import Path
import base64, json, os, runpy
from unittest.mock import patch
module=runpy.run_path("scripts/check-research-artifact.py")
globals().update({k:v for k,v in module.items() if not k.startswith("_")})
def rejects(f):
    try:
        f()
    except ValueError:
        return
    raise AssertionError("invalid proof metadata or audit was accepted")
${code}
`],{cwd:root,encoding:"utf8",timeout:12000,windowsHide:true});
  assert.equal(p.status,0,p.error?.message || p.stderr || p.stdout);
}

test("an unmerged proof is bound to one PR, head, exact proof blob and a listed task",()=>{
  run(`
proof=b"theorem EconSolveResearch.result : True := True.intro\\n"
blob=blob_id(proof)
head,merge="a"*40,"b"*40
task="validation-choice-completions"
pr={"number":19,"state":"open","draft":False,"merged":False,"base":{"ref":"main","repo":{"full_name":REPO}},"head":{"sha":head},"changed_files":2}
path=f"research-work/{task}/Proof.lean"
files=[{"filename":path,"sha":blob,"status":"added"},{"filename":path.replace("Proof.lean","REPORT.md"),"status":"added","sha":"d"*40}]
item={"path":path,"type":"file","sha":blob,"encoding":"base64","content":base64.b64encode(proof).decode(),"size":len(proof)}
calls=[]
def read(key):
    calls.append(key)
    if key=="pulls/19":return pr
    if key=="pulls/19/files?per_page=3":return files
    if key in [f"contents/{path}?ref={head}",f"contents/{path}?ref={merge}"]:return item
    raise AssertionError(key)
inputs={"pr":"19","commit":head,"blob":blob}
assert prepare(inputs,{task},read)==(task,proof,blob)
assert calls.count("pulls/19")==2
for change in ({"pr":"0019"},{"commit":merge},{"blob":""},{"blob":"d"*40},{"blob":blob+" "},{"commit":"main"}):
    rejects(lambda:prepare({**inputs,**change},{task},read))
rejects(lambda:prepare(inputs,{"another-task"},read))
for field,value in (("merged",True),("draft",True),("state","closed"),("changed_files",3)):
    with patch.dict(pr,{field:value}):rejects(lambda:prepare(inputs,{task},read))
for field,value in (("type","symlink"),("sha","e"*40),("size",LIMIT+1),("content",base64.b64encode(b"!"*len(proof)).decode())):
    with patch.dict(item,{field:value}):rejects(lambda:prepare(inputs,{task},read))
with patch.dict(files[1],{"filename":"scripts/pipeline.mjs"}):rejects(lambda:prepare(inputs,{task},read))
with patch.dict(files[1],{"filename":path}):rejects(lambda:prepare(inputs,{task},read))
def changed(key):
    if key=="pulls/19" and calls[-1].startswith("contents/"):
        return {**pr,"head":{"sha":"f"*40}}
    return read(key)
calls.append("first")
rejects(lambda:prepare(inputs,{task},changed))
pr.update(merged=True,state="closed",merge_commit_sha=merge)
assert prepare({"pr":19,"commit":merge},{task},read)==(task,proof,blob)
assert f"contents/{path}?ref={merge}" in calls
rejects(lambda:prepare(inputs,{task},read))
`);
});

test("proof verifier is offline, never checks out a PR, and verifies a named theorem with restricted axioms",()=>{
  const workflow=readFileSync(new URL("../.github/workflows/research-artifacts.yml",import.meta.url),"utf8");
  assert.match(workflow,/run-name: Audit research PR .*inputs\.commit.*blob \{0\}/);
  assert.equal((workflow.match(/uses: actions\/checkout@/g)||[]).length,2);
  assert.equal((workflow.match(/persist-credentials: false/g)||[]).length,2);
  assert.doesNotMatch(workflow,/\bwrite\b|ref: .*inputs\.|pull_request_target/);
  assert.equal((workflow.match(/GH_TOKEN:/g)||[]).length,1);
  assert.match(workflow,/name: Compile and audit submitted proof/);
  run(`
inventory=json.loads(Path("web/formal-inventory.json").read_text(encoding="utf-8"))
source=b"import MathEconLibExamples.ComparativeStatics.UniformPricing\\nimport Mathlib.Tactic.Linarith\\n"
assert targets(source,inventory)==["MathEconLibExamples.ComparativeStatics.UniformPricing","Mathlib.Tactic.Linarith"]
for invalid in [b"import Dangerous",b"import MathEconLib.Fake.Module",b"import Mathlib.Tactic;ls",b"import Mathlib./foo",b"import Mathlib.\\n"]:
    rejects(lambda:targets(invalid,inventory))
audit("'EconSolveResearch.result' does not depend on any axioms")
audit("'EconSolveResearch.result' depends on axioms: [Classical.choice, propext, Quot.sound]")
for output in ["", "'Other.result' does not depend on any axioms", "'EconSolveResearch.result' depends on axioms: [sorryAx]", "'EconSolveResearch.result' depends on axioms: [propext, arbitrary]"]:
    rejects(lambda:audit(output))
assert ".thmInfo" in AUDIT
with patch.dict(os.environ,{"RESEARCH_IMAGE":"sha256:"+"d"*64,"GH_TOKEN":"not-passed"}), patch.object(os,"getuid",return_value=1001,create=True), patch.object(os,"getgid",return_value=1001,create=True):
    for compile_proof in [True,False]:
        command=sandbox(Path("/tools"),Path("/project"),Path("/checker"),["/lib"],compile_proof)
        assert {"--network=none","--cap-drop=ALL","--read-only","--security-opt=no-new-privileges","--pull=never","1001:1001"} <= set(command)
        assert not any("GH_TOKEN" in a or "not-passed" in a for a in command)
        assert any(x.endswith(":/src:ro") for x in command)
        assert any(x.endswith(":/obj:"+("rw" if compile_proof else "ro")) for x in command)
        assert command[-1]==("ResearchSubmission.lean" if compile_proof else "Audit.lean")
`);
});
