import { esc as e, agentLinkField } from "./model.mjs";
import {
  categories, categoryDirectory, categoryName, publicTargets, filterQuestions, groupQuestions,
  validateQuestion, matchesQuestion, batchPanel, mountBatch,
} from "./research.mjs";

function safeBase(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash)
      return url.href.replace(/\/+$/, "");
  } catch { /* A deployment without a configured API stays locked. */ }
  return "";
}
const statusError = (text, status) => Object.assign(new Error(text), {status});
const authMessage = "The research key was not accepted. Ask the owner for a current key.";

// Credentials live only in this closure and are sent exclusively to the configured API.
export function createIntakeClient(config, request = fetch) {
  const base = safeBase(config);
  let active = null, generation = 0;
  const lock = () => { active = null; generation++; };
  function remember(items) {
    for(const item of items)if(item?.id&&item.title&&item.status!=="pending")
      active.published.set(item.id,{id:item.id,title:item.title,field:item.field,statement:item.statement});
  }
  async function call(path, token, {body, signal} = {}) {
    if (!base) throw Error("The research service has not been connected to this deployment.");
    const headers = {Authorization: "Bearer " + token};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    let res;
    try {
      const deadline = AbortSignal.timeout(18000);
      res = await request(base + path, {
        method: body === undefined ? "GET" : "POST", headers,
        ...(body === undefined ? {} : {body: JSON.stringify(body)}),
        signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
        credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", redirect: "error",
      });
    } catch (err) {
      if (signal?.aborted) throw err;
      throw Error(body === undefined ? "The research service could not be reached. Please try again." :
        "The service did not confirm your submission. Check the executive desk with the owner before sending it again.");
    }
    if (res.status === 401) throw statusError(authMessage, 401);
    if (res.status === 403) throw statusError("This action requires the owner's research key.", 403);
    if (res.status === 429) throw statusError("Too many requests. Wait a moment before trying again.",429);
    if (!res.ok) throw statusError(res.status === 400 ? "The service could not accept those fields. Check the form and try again." :
      "The research service returned an error. Please try again later.",res.status);
    return res.json();
  }
  async function authorized(path, options) {
    const session = active;
    if (!session) throw statusError(authMessage, 401);
    try {
      const result = await call(path, session.token, options);
      if (active !== session) throw Error("The research session changed.");
      if(path.split("?")[0]==="/problems"&&Array.isArray(result.items))remember(result.items);
      if((path==="/problems"||path.endsWith("/publish"))&&result.item)remember([result.item]);
      return result;
    } catch (err) {
      if (err.status === 401 && active === session) lock();
      throw err;
    }
  }
  return {
    get configured() { return !!base; },
    get role() { return active?.role || null; },
    searchPublished(query) {
      return active ? [...active.published.values()].filter(item=>matchesQuestion(item,query))
        .map(({id,...body})=>({...body,href:"#research/"+encodeURIComponent(id)})) : [];
    },
    registerGithub() {
      if(active?.role!=="owner")return Promise.reject(statusError("Owner access is required.",403));
      return authorized("/auth/github/register",{body:{}});
    },
    lock,
    joinUrl(id) { return base + "/join/" + encodeURIComponent(id); },
    async unlock(value, signal) {
      lock();
      const current = generation, token = value.trim();
      if (!token || /\s/.test(token)) throw statusError(authMessage, 401);
      const page = await call("/problems", token, {signal});
      if (signal?.aborted || generation !== current) throw Error("The research session changed.");
      if (!["viewer", "owner"].includes(page.role) || !Array.isArray(page.items))
        throw Error("The research service returned an unreadable response.");
      active = {token, role: page.role, published:new Map()};
      remember(page.items);
      return page;
    },
    list(kind, cursor, signal) {
      if (!["problems", "suggestions"].includes(kind)) throw Error("Unknown research collection.");
      return authorized("/" + kind + (cursor ? "?cursor=" + encodeURIComponent(cursor) : ""), {signal});
    },
    submit(kind, values, signal) {
      if (!["problems", "suggestions"].includes(kind)) throw Error("Unknown research collection.");
      return authorized("/" + kind, {body: values, signal});
    },
    promote(id, signal) {
      return authorized("/suggestions/" + encodeURIComponent(id) + "/publish", {body: {}, signal});
    },
  };
}
export const searchPublishedResearch = (query,api) => api?.role ? api.searchPublished?.(query) || [] : [];

const action = (name, title, cls = "btn-dark") => '<button type="button" data-action="' + name +
  '" class="button ' + cls + '">' + title + '</button>';
const submit = (title) => '<button type="submit" class="button btn-dark">' + title + '</button>';
const feedback = '<p class="intake-feedback" role="status"></p>';
const note = (msg) => '<div class="empty">' + e(msg) + '</div>';

export function briefFields(owner) {
  return '<form class="brief-form">' +
    '<label>Problem title<input name="title" required minlength="3" maxlength="160" placeholder="Give the question a short title"></label>' +
    '<label>Economics field or category<input name="field" list="question-topics" required maxlength="80" placeholder="Choose or type a category"></label>' +
    '<datalist id="question-topics">'+categories.map(([name])=>'<option value="'+e(name)+'"></option>').join("")+'</datalist>'+
    '<label>Problem statement<textarea name="statement" required minlength="10" maxlength="6000" rows="5" placeholder="What question should the lab investigate? Include any assumptions."></textarea></label>' +
    '<label>Why it matters <span class="optional">(optional)</span><textarea name="motivation" maxlength="2000" rows="3" placeholder="What would an answer help explain?"></textarea></label>' +
    submit(owner ? "Post problem" : "Send suggestion") + feedback + '</form>';
}
export function briefMarkup(item, {queue, joinUrl}) {
  const date = new Date(item.createdAt), time = Number.isFinite(+date) ? date.toLocaleDateString(undefined, {month:"short", day:"numeric", year:"numeric"}) : "";
  return '<article class="research-brief" tabindex="-1" data-brief-id="'+e(item.id)+'"><div class="brief-meta"><span>' + e(item.field) +
    '</span><span>' + (time ? e(time) + " · " : "") + (queue ? (item.status === "published" ? "Published" : "Suggested") : "Research brief") +
    '</span></div><h3>' + e(item.title) + '</h3><p class="brief-text">' + e(item.statement) + '</p>' +
    (item.motivation ? '<p class="brief-text brief-motive"><strong>Why it matters</strong><br>' + e(item.motivation) + '</p>' : "") +
    (queue ? (item.status === "published" ? '<span class="badge proved">Published to research problems</span>' :
      '<button type="button" class="button btn-soft" data-promote="' + e(item.id) + '">Publish suggestion</button>') :
      agentLinkField(joinUrl(item.id), "Private agent join link")) + '</article>';
}

// A mounted route owns its requests and DOM. Leaving it aborts pending work. The
// session survives navigation in this tab and ends on lock or full-page reload.
export function mountIntake(root, mode, api, catalogueReady) {
  const executive=mode==="executive", $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
  let controller=new AbortController(),items=[],cursor=null,fetching=false,stopScan=false;
  let query="",category="",source="",page=0,targets=null,focusId="";
  const route=location.hash.slice(1).split("/")[1]||"";
  try{if(!executive&&route&&route!=="submit")focusId=decodeURIComponent(route);}catch{/* Ignore a malformed link. */}
  const reset=()=>{
    controller.abort();controller=new AbortController();
    items=[];cursor=null;fetching=false;stopScan=false;query="";category="";source="";page=0;
  };
  const message=(el,text,error=false)=>{el.textContent=text;el.classList.toggle("error-text",error);};
  function handle(err,el){
    if(err.status===401&&!api.role){locked(err.message,true);return;}
    message(el,err.message||"Something went wrong. Please try again.",true);
  }
  const pagination=()=>'<nav class="question-page" aria-label="Research results pages"><button type="button" data-prev>Previous</button><span data-page-info></span><button type="button" data-next>Next</button></nav>';
  function workspace(){
    return '<div class="intake-columns"><section class="brief-collection"><div class="eyebrow"><span class="rule"></span>'+
      (executive?"Owner review":"Research directory")+'</div><h2>'+(executive?"Suggested problems":"Research tasks")+'</h2><p>'+
      (executive?"Review suggestions before sharing them with everyone who has research access.":
        api.role?"Browse owner-published questions and the public Lean catalogue. Private briefs have no proof reward.":
          "Public proof targets are available below. Unlock research to include owner-published questions.")+'</p>'+
      '<div class="question-filters"><label class="question-search">Find a task<input type="search" data-filter-text placeholder="Search by title, topic, or ID"></label>'+
      '<label>Category<select data-filter-category></select></label><label>'+(executive?"Review status":"Source")+
      '<select data-filter-source><option value="">All '+(executive?"statuses":"sources")+'</option>'+
      (executive?'<option value="pending">Awaiting review</option><option value="published">Published</option>':
      '<option value="catalogue">Public Lean targets</option>'+(api.role?'<option value="published">Private briefs</option>':""))+'</select></label></div>'+
      '<div class="collection-tools"><button type="button" class="question-link" data-reset>Clear filters</button>'+
      (!executive?'<button type="button" class="question-link" data-topics>Browse categories</button>':"")+
      (api.role?action("refresh","Refresh list","btn-soft")+'<button type="button" class="question-link" data-scan hidden>Search all pages</button>':"")+
      '</div><p class="list-feedback" role="status"></p>'+
      (!executive?'<p data-catalogue-status role="status" hidden></p>':"")+
      '<p data-result-summary role="status"></p><div class="brief-list"></div>'+pagination()+
      '<button type="button" class="button btn-soft" data-action="more" hidden>Load more</button></section>'+
      '<section class="brief-compose"><div class="eyebrow"><span class="rule"></span>'+(executive?"Owner publishing":"Contributor desk")+
      '</div><h2 id="question-form-title">'+(executive?"Post a problem":"Submit a question")+'</h2><p>'+
      (executive?"Publish a problem directly for invited readers. Use the batch option to post a list.":
      "The owner reviews your question before deciding whether to share it with invited readers. Keep credentials and identifying details out of the submission.")+'</p>'+
      briefFields(executive)+(executive?batchPanel():"")+'</section></div>'+(!executive?categoryDirectory():"");
  }
  function records(){return executive?items:[...items,...(targets??[])];}
  function renderFilters(){
    const names=new Set([...categories.map(([name])=>name),...records().map(row=>categoryName(row.field))]);
    for(const row of targets??[])if(row.topic)names.add(categoryName(row.topic));
    if(category)names.add(category);
    $("[data-filter-category]").innerHTML='<option value="">All categories</option>'+[...names].map(name=>'<option value="'+e(name)+'">'+e(name)+'</option>').join("");
    $("[data-filter-category]").value=category;
  }
  function paint(){
    if(!$(".brief-list"))return;
    const result=filterQuestions(records(),{query,category,source,page});
    page=result.page;
    $(".brief-list").innerHTML=groupQuestions(result.items,q=>briefMarkup(q,{queue:executive,joinUrl:api.joinUrl}))||
      note(query||category||source?(cursor?"No match among loaded entries. Search all pages to include the rest.":"No matching tasks. Try another search or clear your filters."):
        (executive?"No suggestions yet. Invited contributors can send one from Research problems.":"There are no matching briefs or proof targets."));
    $("[data-result-summary]").textContent=(result.count===1?"1 match":result.count+" matches")+(cursor?" among loaded entries. More server pages are available.":".");
    $(".question-page").hidden=result.pages<=1;
    $("[data-prev]").disabled=!page;
    $("[data-next]").disabled=page+1>=result.pages;
    $("[data-page-info]").textContent="Page "+(page+1)+" of "+Math.max(result.pages,1);
    $('[data-action="more"]').hidden=!cursor;
    const scan=$("[data-scan]");if(scan&&!fetching)scan.hidden=!cursor;
    $$("[data-question-category]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.questionCategory===category)));
  }
  function showTarget(){
    if(!focusId||executive||!api.role)return false;
    const index=items.findIndex(row=>row.id===focusId);
    if(index<0)return false;
    const id=focusId;focusId="";query=category=source="";
    $("[data-filter-text]").value=$("[data-filter-category]").value=$("[data-filter-source]").value="";
    page=Math.floor(index/12);paint();
    const match=$$("[data-brief-id]").find(el=>el.dataset.briefId===id);
    if(match){match.classList.add("brief-linked");match.focus();match.scrollIntoView({block:"center"});}
    return true;
  }
  async function loadPage(more=false,initial,scanAll=false){
    if(fetching||!api.role)return;
    const signal=controller.signal,msg=$(".list-feedback"),nextButton=$('[data-action="more"]'),refresh=$('[data-action="refresh"]'),scan=$("[data-scan]");
    fetching=true;stopScan=false;message(msg,"Loading…");
    nextButton.disabled=refresh.disabled=true;
    scan.hidden=!(scanAll||focusId);scan.textContent="Stop search";
    const seen=new Set();let pointer=more?cursor:null;
    try{
      do {
        if(seen.has(pointer))throw Error("The service returned a repeated page. Refresh the list to try again.");
        seen.add(pointer);
        const batch=initial??await api.list(executive?"suggestions":"problems",pointer,signal);
        initial=null;
        if(signal.aborted)return;
        if(!Array.isArray(batch.items))throw Error("The service returned an unreadable list.");
        const byId=new Map((pointer?items:[]).map(x=>[x.id,x]));
        for(const item of batch.items)byId.set(item.id,item);
        items=[...byId.values()];cursor=batch.nextCursor??null;pointer=cursor;
        renderFilters();
        if(showTarget()){message(msg,"Opened the linked private brief.");return;}
        if(!scanAll||!pointer)paint();
        message(msg,"Loaded "+items.length+" "+(executive?"suggestions":"private briefs")+".");
        if(!pointer&&focusId){message(msg,"That brief was not found in the published list.",true);focusId="";break;}
      }while(pointer&&(scanAll||focusId)&&!stopScan);
      if(!signal.aborted){paint();if(stopScan)message(msg,"Search stopped. You can continue from the last page.");}
    }catch(err){if(!signal.aborted){paint();handle(err,msg);}}
    finally{
      if(!signal.aborted){
        fetching=false;nextButton.disabled=refresh.disabled=false;scan.hidden=!cursor;scan.textContent="Search all pages";
      }
    }
  }
  const getDraft=form=>Object.fromEntries(["title","field","statement","motivation"].map(k=>[k,form.elements[k].value]));
  function connectWorkspace(draft,initial){
    renderFilters();paint();
    const queryBox=$("[data-filter-text]"),categoryBox=$("[data-filter-category]"),sourceBox=$("[data-filter-source]"),
      form=$(".brief-form"),list=$(".brief-list"),signal=controller.signal;
    const filters=()=>{
      query=queryBox.value;category=categoryBox.value;source=sourceBox.value;page=0;focusId="";paint();
    };
    queryBox.oninput=categoryBox.onchange=sourceBox.onchange=filters;
    $("[data-reset]").onclick=()=>{queryBox.value=categoryBox.value=sourceBox.value="";filters();queryBox.focus();};
    if(!executive)$("[data-topics]").onclick=()=>{
      $("[data-question-category]").focus({preventScroll:true});$(".question-directory").scrollIntoView({block:"start"});
    };
    $$("[data-question-category]").forEach(button=>button.onclick=()=>{
      categoryBox.value=button.dataset.questionCategory===category?"":button.dataset.questionCategory;
      sourceBox.value=queryBox.value="";filters();
      if(category&&!form.elements.field.value.trim())form.elements.field.value=category;
      categoryBox.focus();$(".brief-collection").scrollIntoView({block:"start"});
    });
    const shift=step=>{page+=step;paint();queryBox.focus({preventScroll:true});$(".brief-collection").scrollIntoView({block:"start"});};
    $("[data-prev]").onclick=()=>shift(-1);$("[data-next]").onclick=()=>shift(1);
    if(api.role){
      $('[data-action="refresh"]').onclick=()=>{page=0;void loadPage();};
      $('[data-action="more"]').onclick=()=>void loadPage(true);
      $("[data-scan]").onclick=()=>{if(fetching){stopScan=true;return;}void loadPage(true,undefined,true);};
    }
    if(draft)for(const key of Object.keys(draft))form.elements[key].value=draft[key];
    if(!executive&&route==="submit"){
      requestAnimationFrame(()=>{if(!signal.aborted){form.elements.title.focus({preventScroll:true});$(".brief-compose").scrollIntoView({block:"start"});}});
    }
    form.onsubmit=async event=>{
      event.preventDefault();
      const btn=form.querySelector("button"),msg=form.querySelector('[role="status"]');if(btn.disabled)return;
      let values;
      try{values=validateQuestion(getDraft(form));}catch(err){message(msg,err.message,true);return;}
      if(!api.role){
        const gate=$(".key-form");
        const notice="Unlock research to send this question. Your draft will be kept while you unlock.";
        message(msg,notice,true);
        if(gate){
          if(gate.elements.key.value.trim()){await unlock(true);return;}
          message(gate.querySelector('[role="status"]'),notice,true);gate.elements.key.focus();
        }else message(msg,"The private service is not connected. This draft has not been sent.",true);
        return;
      }
      btn.disabled=true;message(msg,"Sending…");
      try{
        await api.submit(executive?"problems":"suggestions",values,signal);
        if(signal.aborted)return;form.reset();
        message(msg,executive?"Problem posted. Find it in Research problems.":"Suggestion sent to the owner for review.");
      }catch(err){if(!signal.aborted)handle(err,msg);}
      finally{if(!signal.aborted)btn.disabled=false;}
    };
    list.onclick=async event=>{
      const btn=event.target.closest("[data-promote]");
      if(!btn||btn.disabled||!executive)return;
      const id=btn.dataset.promote,msg=$(".list-feedback");btn.disabled=true;message(msg,"Publishing…");
      try{
        await api.promote(id,signal);if(signal.aborted)return;
        items=items.map(item=>item.id===id?{...item,status:"published"}:item);
        paint();message(msg,"Suggestion published to Research problems.");
      }catch(err){if(!signal.aborted){btn.disabled=false;handle(err,msg);}}
    };
    if(executive)mountBatch($(".question-batch"),api,signal,err=>handle(err,$(".list-feedback")));
    if(api.role)void loadPage(false,executive?undefined:initial);
    if(!executive && !targets){
      const status=$("[data-catalogue-status]");
      status.hidden=false;message(status,"Loading public proof targets…");
      catalogueReady.then(index=>{
        if(signal.aborted)return;
        targets=publicTargets(index);
        status.hidden=true;renderFilters();paint();
      },()=>{
        if(signal.aborted)return;
        message(status,"The proof catalogue could not load. Refresh the page to try again. Private briefs are still available with your key.",true);
      });
    }
  }
  async function unlock(sendDraft=false){
    const gate=$(".key-form"),button=gate.querySelector("button"),signal=controller.signal;
    if(button.disabled)return;
    button.disabled=true;message(gate.querySelector('[role="status"]'),"Checking key…");
    try{
      const first=await api.unlock(gate.elements.key.value,signal);if(signal.aborted)return;
      const draft=$(".brief-form")?getDraft($(".brief-form")):null;gate.elements.key.value="";
      unlocked(first,draft);
      if(sendDraft&&!executive)$(".brief-form").requestSubmit();
      else if(route!=="submit"&&!focusId)$('[data-action="lock"]')?.focus({preventScroll:true});
    }catch(err){
      if(signal.aborted)return;button.disabled=false;gate.elements.key.value="";gate.elements.key.focus();
      message(gate.querySelector('[role="status"]'),err.message,true);
    }
  }
  function locked(text="",focus=false){
    reset();
    root.innerHTML=(api.configured?'<section class="research-gate"><div class="gate-copy"><div class="eyebrow"><span class="rule"></span>'+(executive?"Owner access":"Optional access")+'</div><h2>'+
      (executive?"Open the executive desk":"Read private briefs")+'</h2><p>'+
      (executive?"Use your owner research key to post a problem or publish a suggestion.":"Browse public problems below without signing in. Invited contributors can also read private briefs and submit questions for review.")+
      '</p><p class="gate-foot">Your key stays in this tab’s memory. Reloading or locking clears it.</p>'+
      (!executive?'<a class="button btn-dark" href="#research/submit">Submit a question ↓</a>':"")+'</div>'+
      '<form class="key-form"><label>Research access key<input type="password" name="key" required autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="Enter your access key"></label>'+
      '<p class="field-help">'+(executive?"Publishing requires the owner key.":"Enter the research key you received with your invitation.")+'</p>'+submit("Unlock workspace")+feedback+'</form></section>':
      note("The private research service is unavailable on this deployment."))+(!executive?workspace():"");
    const gate=$(".key-form");
    if(gate){
      if(text)message(gate.querySelector('[role="status"]'),text,true);
      if(focus)gate.elements.key.focus();
      gate.onsubmit=event=>{event.preventDefault();void unlock();};
    }
    if(!executive)connectWorkspace();
  }
  function unlocked(initial,draft){
    reset();
    const owner=api.role==="owner";
    root.innerHTML='<div class="session-strip"><span class="session-label"><i></i>'+(owner?"Owner":"Contributor")+
      ' access</span><div class="links">'+(owner&&!executive?'<a href="#executive">Executive desk</a>':
      executive?'<a href="#research/map">Research problems</a>':"")+
      (executive&&owner?'<button type="button" class="button btn-soft" data-setup-github>Connect GitHub sign-in</button>':"")+
      action("lock","Lock workspace","btn-soft")+'</div></div>';
    $('[data-action="lock"]').onclick=()=>{api.lock();locked("",true);};
    if(executive&&!owner){
      root.insertAdjacentHTML("beforeend",note("You have contributor access. To post or publish problems, lock the workspace and enter the owner's research key."));return;
    }
    root.insertAdjacentHTML("beforeend",workspace());connectWorkspace(draft,initial);
  }
  if(api.role)unlocked();else locked();
  return ()=>{reset();root.replaceChildren();};
}
