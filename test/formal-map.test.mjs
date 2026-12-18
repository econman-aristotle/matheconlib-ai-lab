import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {
  completionSummary, formalAgentLink, formalMapModel, formalTaskDetail, formalTaskLink, moduleSource, selectFormalRows,
  marketPrompt, marketTimeline,
} from "../web/formal-map.mjs";
import {submissionLink, taskWork} from "../web/formal-desk.mjs";

const sha = "7".repeat(40);
test("market records rank the next task and show pending credit, attribution and accepted evidence independently of a merge", () => {
  const tasks=[task("checked","MEL-001"),task("new"),task("audit"),task("reported"),task("revision"),task("collaboration")];
  const at="2026-12-14T18:13:01.000Z", user={login:"alice",userId:42,at,kind:"research",points:16};
  const data={tasks,now:Date.parse(at),market:{version:1,asOf:at,next:"audit",quotes:Object.fromEntries(tasks.map((t,i)=>[t.id,{points:100-i,base:12,reason:"High demand",kind:"research"}])),
    entries:[
      {...user,id:"checked",kind:"proof",pr:1,status:"accepted",head:sha},
      {...user,id:"reported",pr:2,status:"pending",reason:"<pending>",agent:"<agent>"},
      {...user,id:"revision",pr:3,status:"revise",reviewedAt:at,reviewRun:42,reason:"Unclear conditions"},
      {...user,id:"collaboration",issue:4,status:"work"},
      {...user,id:"collaboration",login:"bob",issue:5,status:"work"},
      {...user,id:"audit",pr:0,status:"accepted"},
    ]}};
  const model=formalMapModel(data);
  assert.equal(model.next.id,"audit");
  assert.equal(selectFormalRows(model).tasks[0].id,"audit");
  assert.equal(selectFormalRows(model,{sort:"points"}).tasks[0].id,"checked");
  assert.equal(selectFormalRows(model,{query:"@bob"}).tasks[0].id,"collaboration");
  assert.equal(model.statuses.get("checked"),"accepted");
  assert.equal(model.statuses.get("reported"),"review");
  assert.equal(model.statuses.get("revision"),"revise");
  assert.equal(model.statuses.get("collaboration"),"active");
  assert.match(completionSummary(model,data),/value="1" max="6"/);
  const detail=formalTaskDetail(tasks[3],data);
  for(const text of ["16 pts pending","@alice","&lt;agent&gt;","/pull/2","&lt;pending&gt;","2026-12-14 · 18:13 UTC","Base award 12 pts","High demand"])assert.ok(detail.includes(text),text);
  assert.doesNotMatch(detail,/<pending>|<agent>/);
  assert.match(marketTimeline(tasks[4],model),/Revision requested.*16 pts pending/);
  const collab=marketTimeline(tasks[5],model);
  for(const text of ["@alice","@bob","/issues/4","/issues/5"])assert.ok(collab.includes(text),text);
  assert.doesNotMatch(collab,/pts pending/);
  assert.equal(formalMapModel({...data,market:{...data.market,next:"checked"}}).next,null);
  assert.equal(formalMapModel({...data,market:null}).next,null);
  const later=formalMapModel({...data,now:Date.parse(at)+86400001});
  assert.equal(later.next,null);
  assert.equal(later.statuses.get("collaboration"),"scoped");
  assert.match(marketTimeline(tasks[5],later),/Closed/);
});
test("the join prompt delegates selection to the current market and the on-site submission records one public task", () => {
  assert.ok(marketPrompt.includes("https://econsolve.com/market.txt"));
  assert.match(marketPrompt,/highest-priority/);
  assert.match(marketPrompt,/submit it through EconSolve/);
  const pr="https://github.com/econman-aristotle/matheconlib-ai-lab/pull/123";
  assert.equal(new URL(submissionLink("test-study",pr + "/?utm=tag#discussion")).searchParams.get("body"),pr);
  const proposal="Assuming constant demand, the limit is 42. Repeat the displayed derivation for a population of 1,000.";
  for(const text of [pr,proposal]) {
    const url=new URL(submissionLink("test-study",text));
    assert.equal(url.origin,"https://github.com");
    assert.equal(url.pathname,"/econman-aristotle/matheconlib-ai-lab/issues/new");
    assert.equal(url.searchParams.get("title"),"[Research evidence] test-study");
    assert.equal(url.searchParams.get("body"),text);
  }
  for(const text of ["","  ","posted",pr.replace("/pull/","/issues/"),"https://example.com/pull/2",pr.replace("github.com","github.com.evil.invalid"),"🤖".repeat(1200)])assert.throws(()=>submissionLink("test-study",text));
  assert.throws(()=>submissionLink("../bad",pr));
  const html=taskWork(task("test-study"));
  assert.match(html,/data-fm-report/);assert.match(html,/AI review/);
  assert.doesNotMatch(html,/maintainer|human review/i);
  const proof=taskWork(task("proof-mel","MEL-801"));
  assert.match(proof,/#session\/MEL-801/);assert.doesNotMatch(proof,/data-fm-submit/);
});
test("the public progress meter shows outstanding work and separates checks from accepted results", () => {
  const data={tasks:[task("practice","MEL-001"),task("survey"),task("extension")],ledgerOK:true,queueOK:true,researchEvidenceOK:true,
    submissions:[{problemId:"MEL-001",check:"passed",state:"open"}],acceptedResearch:new Map([["survey",{kind:"research"}]])};
  const html=completionSummary(formalMapModel(data),data);
  assert.match(html,/<b>2<\/b> remaining/);
  assert.match(html,/value="1" max="3"/);
  assert.match(html,/<b>0<\/b> accepted Lean results/);
  assert.match(html,/<b>1<\/b> other reviewed results/);
  assert.match(html,/<b>1<\/b> Lean checks awaiting acceptance/);
  const partial={...data,researchEvidenceOK:false};
  const unknown=completionSummary(formalMapModel(partial),partial);
  assert.match(unknown,/Unknown<\/b> remaining/);
  assert.doesNotMatch(unknown,/<progress/);
});
const source = {repo:"matheconlib/matheconlib", sha};
const rootModule = {
  name:"MathEconLib.GameTheory.Basic", path:"MathEconLib/GameTheory/Basic.lean", role:"library", area:"GameTheory",
  imports:["Mathlib.Data.Finset.Basic"], declarations:[{name:"unique_best_response",kind:"theorem",line:29}],
};
function task(id, proofTarget) {
  return {id, proofTarget, title:"Task " + id, area:"GameTheory", kind:proofTarget ? "Lab proof exercise" : "Research frontier",
    modules:[rootModule.name], sources:[], dependsOn:[], acceptance:["Reproduce the result"], statement:"Compare two finite games."};
}
test("counts distinct inventory modules and distinct scoped tasks with separate proof and research evidence", () => {
  const accepted = task("proof-one","MEL-001"), checked = task("proof-two","MEL-002"), held = task("proof-three","MEL-003");
  const done = task("reviewed-study"), lean = task("checked-local-module"), review = task("evidence-issue"), active = task("work-issue");
  const open = {...task("open"), area:"Auction"}, stale = task("closed-proof","MEL-004");
  const data = {
    inventory:{source,modules:[rootModule, rootModule, {...rootModule, name:"Auction.Test", area:"Auction", role:"test"}]},
    tasks:[accepted, checked, held, done, lean, review, active, open, stale, accepted],
    ledgerOK:true,queueOK:true,researchEvidenceOK:true,
    records:new Map([["MEL-001",{award:{pr:1}}],["MEL-003",{team:[{issue:5}]}]]),
    submissions:[
      {problemId:"MEL-001",pr:1,check:"passed",state:"merged"},
      {problemId:"MEL-002",pr:2,check:"passed",state:"open"},
      {problemId:"MEL-002",pr:3,check:"passed",state:"open"},
      {problemId:"MEL-004",pr:4,check:"passed",state:"closed"},
      {problemId:"MEL-004",pr:5,check:"passed",state:"superseded"},
      {problemId:"MEL-004",pr:6,check:"passed",state:"merged",revoked:true},
    ],
    acceptedResearch:new Map([[done.id,{kind:"research"}],[lean.id,{kind:"lean"}]]),
    activity:[{id:review.id,kind:"evidence",state:"open"},{id:active.id,kind:"work",state:"open"},{id:open.id,kind:"evidence",state:"closed"}],
  };
  const model = formalMapModel(data);
  assert.equal(model.tasks.length,9);
  assert.equal(model.modules.length,2);
  assert.deepEqual([...model.statuses.values()],["accepted","checked","active","reviewed","accepted","review","active","scoped","scoped"]);
  assert.deepEqual(model.areas.find(row => row.name === "GameTheory").states,
    {accepted:2,reviewed:1,checked:1,review:1,revise:0,active:2,scoped:1,unknown:0});
  const partial = formalMapModel({...data,ledgerOK:false,queueOK:false,researchEvidenceOK:false});
  assert.equal(partial.statuses.get(accepted.id),"unknown");
  assert.equal(partial.statuses.get(done.id),"unknown");
  assert.equal(partial.statuses.get(review.id),"review");
  assert.equal(partial.areas.every(area => !area.completeData),true);
  assert.equal(formalMapModel({...data, acceptedResearch:new Map(), activity:[]}).statuses.get(done.id),"scoped");
});

test("lookup by area, status, module role, name, import and declaration returns attributable source lines", () => {
  const published = {...task("my-study"),area:"Game theory"};
  const model = formalMapModel({inventory:{source,modules:[rootModule]},tasks:[published],researchEvidenceOK:true});
  assert.equal(model.areas.length,1);
  assert.equal(model.areas[0].name,"GameTheory");
  assert.deepEqual(selectFormalRows(model,{area:"Game theory"}).modules,[rootModule]);
  assert.deepEqual(selectFormalRows(model,{area:"GameTheory"}).tasks,[published]);
  for (const query of ["game theory", "unique_best_response", "FINSET.basic"]) {
    assert.deepEqual(selectFormalRows(model,{query}).modules,[rootModule]);
  }
  assert.deepEqual(selectFormalRows(model,{area:"GameTheory",role:"test"}).modules,[]);
  assert.deepEqual(selectFormalRows(model,{status:"reviewed"}).tasks,[]);
  assert.deepEqual(selectFormalRows(model,{query:"reproduce finite",status:"scoped"}).tasks,[published]);
  assert.equal(moduleSource(source,rootModule,29),"https://github.com/matheconlib/matheconlib/blob/"+sha+"/MathEconLib/GameTheory/Basic.lean#L29");
  assert.equal(moduleSource(source,{path:"../other.lean"}), "");
  assert.equal(moduleSource({...source,sha:"main"},rootModule), "");
});

test("task links and standalone handoffs escape content, resolve dependencies and show the appropriate evidence", () => {
  const t = {...task("evidence-trial"),title:"Study <sample>",dependsOn:["proof-goal"],
    priority:2,milestones:[{number:"F1",title:"Finite market",url:"https://example.org/market",sourceChecked:true}],sources:[
    {label:"Original paper",url:"https://example.org/paper"},
    {label:"Bad source",url:"javascript:alert('bad')"},
  ]};
  const proof = task("proof-goal","MEL-801");
  const data = {
    inventory:{source,modules:[rootModule]},tasks:[t, proof],ledgerOK:true,queueOK:true,researchEvidenceOK:true,
    acceptedResearch:new Map([[t.id,{id:t.id,kind:"research",pr:74,run:123,commit:sha,artifact:"research/results.md"}]]),
    activity:[{id:t.id,kind:"evidence",state:"closed",issue:62,login:"solver"}],
    submissions:[{problemId:"MEL-801",state:"open",check:"passed",pr:66,run:897}],
  };
  const article = formalTaskDetail(t,data);
  for (const needle of ["Study &lt;sample&gt;",formalTaskLink(proof.id),formalAgentLink(t.id), "readonly",
    "https://econsolve.com/#research/task/evidence-trial", "Acceptance criteria",
    "Reviewed research","Research review evidence", "/pull/74", "/issues/62", "/actions/runs/123",
    "/blob/"+sha+"/research/results.md", "Read agent instructions", "Connect GitHub account","Upstream priority 2",
    "F1 · Finite market","Upstream checkbox marked"]) {
    assert.ok(article.includes(needle),needle);
  }
  assert.doesNotMatch(article,/javascript:|<sample>|Accepted Lean result/);
  const pending = formalTaskDetail(proof,data);
  assert.match(pending,/href="#problem\/MEL-801"/);
  assert.match(pending,/Lean passed · awaiting acceptance/);
  assert.match(pending,/\/pull\/66/);
  assert.match(pending,/\/actions\/runs\/897/);
  assert.doesNotMatch(pending,/Reviewed research|Read accepted result/);
  assert.equal(formalTaskLink("a/b"),"#research/task/a%2Fb");
  assert.match(formalAgentLink("a/b"),/research-agents\/a%2Fb\.md$/);
});

test("every pinned Lean module can be found in its area and links to a real inventory file", async () => {
  const inventory = JSON.parse(await readFile(new URL("../web/formal-inventory.json",import.meta.url),"utf8"));
  const model = formalMapModel({inventory});
  const paths = new Set(inventory.files.map(file=>file.path));
  assert.equal(model.modules.length,inventory.modules.length);
  assert.equal(model.areas.reduce((sum,area)=>sum+area.modules,0),model.modules.length);
  for (const module of model.modules) {
    assert.ok(paths.has(module.path),module.path);
    assert.ok(moduleSource(inventory.source,module).includes(inventory.source.sha));
  }
  for (const area of model.areas) assert.equal(selectFormalRows(model,{area:area.name}).modules.length,area.modules);
});

test("all scored, finance and adaptation source milestones link to the published source without marking a task accepted", async () => {
  const {tasks} = JSON.parse(await readFile(new URL("../web/formal-tasks.json",import.meta.url),"utf8"));
  const data = {tasks,researchEvidenceOK:true,acceptedResearch:new Map()};
  for (const [id,count] of [["roadmap-scores",62],["roadmap-finance",48],["issue-447",50]]) {
    const target = tasks.find(task => task.id === id);
    assert.equal(target.milestones.length,count);
    const html = formalTaskDetail(target,data);
    const section = html.match(/<details class="fm-milestones">([\s\S]*?)<\/details>/)[1];
    assert.ok(section.includes("Source milestones (" + count + ")"));
    assert.equal([...section.matchAll(/<li>/g)].length,count);
    for (const step of target.milestones) assert.ok(section.includes('href="' + step.url + '"'));
    assert.ok(html.includes('></i>Scoped</span>'));
    if (id === "roadmap-finance") {
      assert.match(section,/upstream roadmap snapshot/);
      assert.match(section,/Upstream checkbox marked/);
      assert.match(section,/Upstream checkbox clear/);
    }
  }
  const result = selectFormalRows(formalMapModel(data), {query:"MEL-801"});
  assert.equal(result.tasks[0].proofTarget,"MEL-801");
  assert.ok(result.tasks.some(task=>task.dependsOn.includes("proof-mel-801")));
});
