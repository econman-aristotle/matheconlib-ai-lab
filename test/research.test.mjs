import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {indexCatalog} from "../lib/reductions.mjs";
import { createIntakeClient, searchPublishedResearch } from "../web/intake.mjs";
import {
  categories, filterQuestions, groupQuestions, matchesQuestion, postBatch,
  prepareBatch, publicTargets, validateQuestion,
} from "../web/research.mjs";

const question = i => ({title:"Question "+i,field:"Health economics",statement:"Estimate insurance uptake in district "+i+".",motivation:"A policy evaluation."});
const signal = new AbortController().signal;
const apiBase="https://research.example.test";

test("question categories, public proof links, text searches and bounded result pages",()=>{
  for(const expected of ["Health economics","Lean formalization","Atlas","Data collection","Independent verification"])
    assert.ok(categories.some(([name])=>name===expected));
  const catalogue=publicTargets(indexCatalog([{id:"MEL-005",title:"<Discounting>",category:"Macroeconomics",summary:"A question about investment."}],[]));
  const html=groupQuestions(catalogue,()=>assert.fail("Not a private brief"));
  assert.match(html,/#problem\/MEL-005/);assert.match(html,/&lt;Discounting&gt;/);
  assert.ok(matchesQuestion(catalogue[0],"investment macro"));
  const rows=[...Array.from({length:433},(_,i)=>question(i)),...catalogue];
  const page=filterQuestions(rows,{page:70,category:"health economics"});
  assert.equal(page.count,433);assert.equal(page.pages,37);assert.equal(page.page,36);assert.equal(page.items.length,1);
  assert.equal(filterQuestions(rows,{source:"catalogue"}).count,1);
  assert.equal(filterQuestions(rows,{source:"published"}).count,433);
  assert.equal(filterQuestions(rows,{query:"district 432."}).count,1);
});
test("Research Problems lists each proof board target once, including all reduction steps",async()=>{
  const [roots,reductions]=await Promise.all(["problems","reductions"].map(async name=>
    JSON.parse(await readFile(new URL("../catalog/"+name+".json",import.meta.url),"utf8"))));
  const index=indexCatalog(roots,reductions), rows=publicTargets(index);
  assert.deepEqual(rows.map(row=>row.id),[...index.targets.keys()]);
  const html=groupQuestions(rows,()=>assert.fail("Public target rendered as a private brief"));
  for(const id of index.targets.keys()){
    assert.equal(html.split('href="#problem/'+id+'"').length,2,id);
  }
  const ids=opts=>filterQuestions(rows,{...opts,size:rows.length}).items.map(row=>row.id);
  assert.deepEqual(ids({category:"Lean formalization"}),[...index.targets.keys()]);
  assert.deepEqual(ids({category:"Econometrics"}),rows.filter(r=>r.topic==="Econometrics").map(r=>r.id));
  for(const id of ["MEL-801","MEL-802"]){
    const row=rows.find(row=>row.id===id);
    assert.equal(row.parentId,"MEL-008");
    assert.match(groupQuestions([row]),/Reduction step of MEL-008/);
    for(const query of [id,id.replace("-"," "),id.toLowerCase().replace("-","")]){
      assert.deepEqual(ids({category:"Econometrics",source:"catalogue",query}),[id]);
    }
    assert.equal(filterQuestions(rows,{source:"published",query:id}).count,0);
  }
  assert.deepEqual(ids({query:"reduction step"}),[...index.parentOf.keys()]);
});
test("new reduction steps also appear when mixed with multiple pages of private briefs",()=>{
  const child=id=>({id,title:"New task "+id,category:"Econometrics",parentId:"MEL-010",reductionId:"RED-010"});
  const index=indexCatalog([{id:"MEL-010",title:"Parent result"}],
    [{id:"RED-010",parentId:"MEL-010",children:[child("MEL-901"),child("MEL-902")]}]);
  const rows=[...Array.from({length:25},(_,i)=>question(i)),...publicTargets(index)];
  const result=filterQuestions(rows,{query:"mel 902",category:"Econometrics",page:2});
  assert.equal(result.count,1);assert.equal(result.page,0);assert.equal(result.items[0].id,"MEL-902");
  assert.equal(filterQuestions(rows,{source:"published"}).count,25);
});
test("private search only includes published results in the current session, and keys stay private",async()=>{
  const replies=[
    {role:"owner",items:[{...question(1),id:"a/b"}]},
    {items:[{...question(2),id:"pending",status:"pending"}]},
    {item:{...question(3),id:"not-published",status:"pending"}},
    {item:{...question(4),id:"posted"}},
    {item:{...question(2),id:"published"}},
    {role:"viewer",items:[]},
  ];
  const client=createIntakeClient(apiBase,async()=>Response.json(replies.shift()));
  await client.unlock("owner-secret");await client.list("suggestions");await client.submit("suggestions",question(3));
  assert.equal(searchPublishedResearch("",client).length,1);
  assert.equal(searchPublishedResearch("Question 1",client)[0].href,"#research/a%2Fb");
  await client.submit("problems",question(4));await client.promote("pending");
  assert.deepEqual(searchPublishedResearch("health",client).map(r=>r.title),["Question 1","Question 4","Question 2"]);
  assert.doesNotMatch(JSON.stringify(searchPublishedResearch("",client)),/owner-secret|motivation|pending|not-published/);
  client.lock();assert.deepEqual(searchPublishedResearch("",client),[]);
  await client.unlock("another-key");assert.deepEqual(searchPublishedResearch("",client),[]);
});
test("GitHub setup accepts the current owner only and posts an empty authenticated body",async()=>{
  const seen=[];
  const api=createIntakeClient(apiBase,async(url,init)=>{
    seen.push({url,init});return Response.json(url.endsWith("/problems")?{items:[],role:seen.length===1?"viewer":"owner"}:{action:"registration"});
  });
  await assert.rejects(api.registerGithub(),{status:403});
  await api.unlock("viewer-test");await assert.rejects(api.registerGithub(),{status:403});
  await api.unlock("owner-test");assert.equal((await api.registerGithub()).action,"registration");
  assert.equal(seen.length,3);assert.equal(seen[2].url,apiBase+"/auth/github/register");
  assert.equal(seen[2].init.headers.Authorization,"Bearer owner-test");assert.equal(seen[2].init.body,"{}");
});
test("CSV and TSV preserve escaped fields, line breaks and blank motivations",()=>{
  const csv='title,category,statement,motivation\r\n"Coverage, cost","health economics","Estimate ""coverage"" for adults.\nInclude the uninsured.",';
  const [parsed]=prepareBatch(csv);
  assert.equal(parsed.state,"ready");assert.equal(parsed.values.title,"Coverage, cost");
  assert.equal(parsed.values.statement,'Estimate "coverage" for adults.\nInclude the uninsured.');
  assert.equal(parsed.values.field,"Health economics");assert.equal(parsed.values.motivation,"");
  const tabbed="title\tfield\tstatement\tmotivation\nRent growth\tAtlas\tMap rent changes since 2015.\t";
  assert.equal(prepareBatch(tabbed)[0].state,"ready");
  assert.throws(()=>prepareBatch('title,field,statement\nA,Atlas,"bad'),/quoted/);
  assert.throws(()=>prepareBatch('title,password,statement\nA,Atlas,bad'),/header/);
});
test("invalid and duplicate entries block submission and a contributor cannot post directly",async()=>{
  const rows=prepareBatch(JSON.stringify([question(1),question(1),{...question(2),title:"a"},{...question(3),token:"wrong"}]));
  assert.deepEqual(rows.map(row=>row.state),["ready","invalid","invalid","invalid"]);
  assert.throws(()=>validateQuestion({...question(1),field:"Health\neconomics"}),/unsupported/);
  const api={role:"owner",submit:()=>assert.fail("No writes before validation")};
  await assert.rejects(postBatch(rows,{api,signal}),/flagged/);
  await assert.rejects(postBatch(rows.slice(0,1),{api:{...api,role:"viewer"},signal}),/owner/);
});
test("batch receipts survive pauses, uncertain rows are never silently replayed",async()=>{
  const rows=prepareBatch(JSON.stringify([question(1),question(2),question(3),question(4)])),seen=[];
  const api={role:"owner",async submit(kind,values){
    assert.equal(kind,"problems");seen.push(values.title);
    if(values.title==="Question 2")throw Error("No server confirmation");
    return {item:{id:values.title}};
  }};
  await assert.rejects(postBatch(rows,{api,signal}),/confirmation/);
  assert.deepEqual(rows.map(x=>x.state),["posted","unconfirmed","ready","ready"]);
  await postBatch(rows,{api,signal,paused:()=>seen.length>2});
  assert.deepEqual(rows.map(x=>x.state),["posted","unconfirmed","posted","ready"]);
  await postBatch(rows,{api,signal});
  assert.deepEqual(seen,["Question 1","Question 2","Question 3","Question 4"]);
});
