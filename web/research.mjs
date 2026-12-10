import { esc as e } from "./model.mjs";

export const categories = [
  ["Health economics", "Health insurance, access to care, and spending"],
  ["Lean formalization", "Formalize an economic result or prove a target"],
  ["Data collection", "Find, document, and prepare a dataset"],
  ["Atlas", "Map a variable or study spatial relationships"],
  ["Independent verification", "Check an argument, dataset, or replication"],
  ["Econometrics", "Identification, estimation, and inference"],
  ["Economic theory", "Markets, incentives, and decision-making"],
  ["Public economics", "Taxes, spending, and public policy"],
];
export const normalize = text => String(text ?? "").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g," ");
export const categoryName = text => categories.find(([name])=>normalize(text)===normalize(name))?.[0] || String(text??"").trim() || "Other research";
const searchText=text=>normalize(text).replace(/\bmel[\s-]*(?=\d)/g,"mel-");
export function matchesQuestion(item,query) {
  const all=searchText([item.title,item.field,item.statement,item.motivation,item.id,item.topic,
    item.parentId && "Reduction step of "+item.parentId].join(" "));
  return searchText(query).split(" ").every(word=>all.includes(word));
}
export function publicTargets(index) {
  return Array.from(index.targets.values(),p=>({
    id:p.id,title:p.title,field:"Lean formalization",topic:p.category||p.field,
    parentId:p.parentId,
    statement:p.summary||p.statement||"",source:"catalogue",
  }));
}
export function categoryDirectory(){
  return '<section class="question-directory" aria-label="Research categories"><div class="eyebrow"><span class="rule"></span>Browse by category</div><div class="question-categories">'+
    categories.map(([name,copy])=>'<button type="button" data-question-category="'+e(name)+'" aria-pressed="false"><strong>'+e(name)+'</strong><span>'+e(copy)+'</span></button>').join("")+'</div></section>';
}
export function filterQuestions(records,{query="",category="",source="",page=0,size=12}={}) {
  const selected=normalize(category);
  const all=records.filter(item=>(!selected||normalize(item.field)===selected||
    (item.source==="catalogue"&&normalize(item.topic)===selected))&&
    (!source||source===(item.source==="catalogue"?"catalogue":item.status||"published"))&&matchesQuestion(item,query));
  const pages=Math.ceil(all.length/size);
  const current=Math.max(0,Math.min(page,pages-1));
  return {count:all.length,pages,page:current,items:all.slice(current*size,(current+1)*size)};
}
export function groupQuestions(records,render) {
  const grouped=new Map();
  for(const item of records){
    const name=categoryName(item.field);
    if(!grouped.has(name))grouped.set(name,[]);
    grouped.get(name).push(item);
  }
  return [...grouped].map(([name,items])=>'<section class="question-group"><h3>'+e(name)+'</h3>'+
    items.map(q=>q.source==="catalogue"?'<a class="question-target" href="#problem/'+encodeURIComponent(q.id)+'"><span class="question-kicker">'+e(q.id)+' · '+
      (q.parentId?'Reduction step of '+e(q.parentId):'Public proof target')+'</span><strong>'+e(q.title)+'</strong><span>'+e(q.topic||"Economics")+' · View proof target →</span></a>':render(q)).join("")+'</section>').join("");
}

const limits={title:[3,160],field:[1,80],statement:[10,6000],motivation:[0,2000]};
export function validateQuestion(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Expected one object for this question.");
  if(Object.hasOwn(raw,"category")&&Object.hasOwn(raw,"field"))throw Error("Use either category or field, not both.");
  if(Object.keys(raw).some(k=>!Object.hasOwn(limits,k)&&k!=="category"))throw Error("Only title, field, statement, and motivation are supported.");
  const value={};
  for(const [key,[low,high]] of Object.entries(limits)){
    const input=key==="field"&&!Object.hasOwn(raw,"field")?raw.category:key==="motivation"&&!Object.hasOwn(raw,key)?"":raw[key];
    const text=typeof input==="string"?input.trim().replace(/\r\n?/g,"\n"):null;
    if(text===null||Array.from(text).length<low||Array.from(text).length>high)throw Error("Use "+low+" to "+high+" characters for "+key+".");
    if(/[\x00-\x08\x0b-\x1f\x7f]/.test(text)||(["title","field"].includes(key)&&/[\t\n]/.test(text)))throw Error("Remove unsupported line breaks or control characters from "+key+".");
    value[key]=text;
  }
  value.field=categoryName(value.field);
  return value;
}

function delimited(input,delimiter){
  // CSV may contain escaped double quotes, commas, or newlines in a quoted cell.
  const rows=[];let cells=[],cell="",quoted=false,afterQuote=false;
  for(let i=0;i<=input.length;i++){
    const c=i===input.length?"\n":input[i];
    if(quoted){
      if(c==='"'&&input[i+1]==='"'){cell+='"';i++;}
      else if(c==='"'){quoted=false;afterQuote=true;}
      else cell+=c;
    }else if(c===delimiter||c==="\n"){
      cells.push(cell);cell="";afterQuote=false;
      if(c==="\n"){if(cells.some(x=>x.trim()))rows.push(cells);cells=[];}
    }else if(afterQuote){
      if(!/\s/.test(c))throw Error("Unexpected text after a quoted cell in record "+(rows.length+1)+".");
    }else if(c==='"'){
      if(cell.trim())throw Error("Unexpected quote in record "+(rows.length+1)+".");
      quoted=true;cell="";
    }else cell+=c;
  }
  if(quoted)throw Error("Close the last quoted cell.");
  const header=rows.shift()?.map(normalize)||[];
  if(new Set(header).size!==header.length||!header.includes("title")||!header.includes("statement")||!(header.includes("field")||header.includes("category")))throw Error("Include a header with title, field, statement and optional motivation.");
  if(header.some(k=>!Object.hasOwn(limits,k)&&k!=="category"))throw Error("Remove unknown column names. The accepted columns are title, field, statement and motivation.");
  return rows.map(row=>row.length!==header.length?null:Object.fromEntries(header.map((h,i)=>[h,row[i]])));
}
export function prepareBatch(input){
  const text=String(input??"").replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
  if(!text.trim())throw Error("Choose a file or paste at least one question.");
  let rows;
  if(text.trimStart().startsWith("[")){
    try{rows=JSON.parse(text);}catch{throw Error("This JSON is incomplete. Use an array of question objects.");}
  }else rows=delimited(text,text.split("\n",1)[0].includes("\t")?"\t":",");
  if(!Array.isArray(rows)||!rows.length)throw Error("There are no questions to preview.");
  const seen=new Map();
  return rows.map((raw,i)=>{
    try{
      if(!raw)throw Error("Check that each record has the same columns as the header.");
      const values=validateQuestion(raw),key=JSON.stringify([normalize(values.title),normalize(values.statement)]);
      if(seen.has(key))throw Error("Duplicate of record "+seen.get(key)+".");
      seen.set(key,i+1);
      return {number:i+1,values,state:"ready"};
    }catch(err){return {number:i+1,values:{title:typeof raw?.title==="string"?raw.title:""},state:"invalid",error:err.message};}
  });
}

export async function postBatch(rows,{api,signal,notify=()=>{},paused=()=>false}){
  if(api.role!=="owner")throw Error("Only the owner can publish a batch.");
  if(rows.some(x=>x.state==="invalid"))throw Error("Correct the flagged records before posting.");
  for(const row of rows){
    if(signal.aborted||paused())return;
    if(!["ready","rejected"].includes(row.state))continue;
    row.state="posting";row.error="";notify(row);
    try{
      const result=await api.submit("problems",row.values,signal);
      if(!result?.item?.id)throw Error("The service did not return a receipt.");
      row.state="posted";row.id=result.item.id;notify(row);
    }catch(err){
      row.state=[400,401,403,413,429].includes(err.status)?"rejected":"unconfirmed";
      row.error=err.message;notify(row);throw err;
    }
  }
}

const instructions="title,field,statement,motivation";
export function batchPanel(){
  return '<details class="question-batch"><summary>Post multiple problems</summary><p>Import a CSV, a tab-separated spreadsheet, or a JSON array. Each row becomes one private problem for invited readers. Check for earlier posts before publishing.</p>'+
    '<p class="question-fields">Column names <code>'+instructions+'</code></p><p>The motivation column is optional. Use field for the category. Put quotes around CSV cells that contain commas or line breaks.</p>'+
    '<label>Import file<input type="file" data-batch-file accept=".json,.tsv,.csv,text/csv,application/json,text/tab-separated-values"></label>'+
    '<label>Or paste questions<textarea data-batch-input rows="5" spellcheck="false" placeholder="'+instructions+'"></textarea></label>'+
    '<div class="links"><button class="button btn-soft" type="button" data-batch-preview>Preview batch</button><button class="question-link" type="button" data-batch-template>Download CSV template</button></div>'+
    '<p data-batch-status role="status"></p><div data-batch-results></div><div class="links"><button type="button" class="button btn-dark" data-batch-send hidden>Post batch</button><button type="button" class="button btn-soft" data-batch-pause hidden>Pause after this row</button></div></details>';
}
export function mountBatch(host,api,signal,onUnauthorized){
  const $=sel=>host.querySelector(sel),input=$("[data-batch-input]"),file=$("[data-batch-file]"),preview=$("[data-batch-preview]"),
    status=$("[data-batch-status]"),results=$("[data-batch-results]"),send=$("[data-batch-send]"),stop=$("[data-batch-pause]");
  let rows=[],running=false,pause=false,page=0,edition=0;
  const receipts=new Map(),signature=row=>JSON.stringify([normalize(row.values.title),normalize(row.values.statement)]);
  const clear=()=>{rows=[];page=0;send.hidden=true;results.replaceChildren();status.textContent="";edition++;};
  input.oninput=()=>{clear();file.value="";};
  file.onchange=async()=>{
    const source=file.files[0];if(!source)return;clear();input.value="";
    const seq=edition;
    try{const body=await source.text();if(seq===edition&&!signal.aborted){input.value=body;status.textContent="File loaded. Preview the rows before publishing.";}}
    catch{if(seq===edition&&!signal.aborted)status.textContent="The file could not be read. Paste its contents instead.";}
  };
  $("[data-batch-template]").onclick=()=>{
    const link=document.createElement("a"),url=URL.createObjectURL(new Blob([instructions+"\r\n"],{type:"text/csv;charset=utf-8"}));
    link.href=url;link.download="econsolve-problems.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  const perPage=8;
  function paint(){
    if(signal.aborted)return;
    const count=k=>rows.filter(x=>x.state===k).length;
    const invalid=count("invalid"),unknown=count("unconfirmed"),pending=count("ready")+count("rejected"),posted=count("posted");
    status.textContent=posted+" of "+rows.length+" posted. "+(invalid?invalid+" flagged. Correct the source and preview again.":unknown?unknown+" unconfirmed. Check the published list before manually resubmitting these rows.":"");
    results.innerHTML='<ol start="'+(page*perPage+1)+'">'+rows.slice(page*perPage,(page+1)*perPage).map(row=>
      '<li><strong>'+e(row.values.title||"Untitled")+'</strong><span>'+e(row.values.field||"")+'</span><span class="batch-'+row.state+'">'+e(row.state)+(row.error?" · "+e(row.error):"")+'</span>'+
      (row.values.statement?'<details><summary>Review text</summary><p>'+e(row.values.statement)+'</p>'+(row.values.motivation?'<p>'+e(row.values.motivation)+'</p>':"")+'</details>':"")+'</li>').join("")+'</ol>'+
      (rows.length>perPage?'<div class="question-page"><button type="button" data-batch-prev '+(page?"":"disabled")+'>Previous</button><span>Page '+(page+1)+' of '+Math.ceil(rows.length/perPage)+'</span><button type="button" data-batch-next '+((page+1)*perPage>=rows.length?"disabled":"")+'>Next</button></div>':"");
    send.hidden=running||!!invalid||!pending;send.textContent=(posted||unknown?"Post remaining":"Post")+" "+pending+" problem"+(pending===1?"":"s");
    stop.hidden=!running;stop.disabled=pause;
    input.disabled=file.disabled=preview.disabled=running;
  }
  results.onclick=event=>{if(event.target.hasAttribute("data-batch-next")){page++;paint();}if(event.target.hasAttribute("data-batch-prev")){page--;paint();}};
  preview.onclick=()=>{clear();try{rows=prepareBatch(input.value);for(const row of rows){
    if(row.state==="ready"&&receipts.has(signature(row)))Object.assign(row,receipts.get(signature(row)));
  }paint();}catch(err){status.textContent=err.message;}};
  stop.onclick=()=>{pause=true;stop.disabled=true;status.textContent="Pausing after the current request…";};
  send.onclick=async()=>{
    if(running||!rows.length||signal.aborted)return;
    pause=false;running=true;paint();let problem="";
    try{await postBatch(rows,{api,signal,paused:()=>pause,notify:row=>{if(!signal.aborted){
      if(["posted","unconfirmed"].includes(row.state))receipts.set(signature(row),{state:row.state,error:row.error,id:row.id});
      page=Math.floor((row.number-1)/perPage);paint();
    }}});}
    catch(err){if(err.status===401){onUnauthorized(err);return;}problem=err.message;}
    finally{running=false;if(!signal.aborted){paint();if(problem)status.textContent+=" "+problem;else if(pause)status.textContent+=" Paused.";}}
  };
}
