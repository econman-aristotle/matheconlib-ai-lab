import {esc as e} from "./model.mjs";

export const safeLogin = value => typeof value==="string" && value.trim()===value && /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(value);
const sessionKey="econsolve.github.session", verifyKey="econsolve.github.verifier";
const read = key => { try { return sessionStorage.getItem(key); } catch { return null; } };
const save = (key,value) => {
  try { if(value) sessionStorage.setItem(key,value); else sessionStorage.removeItem(key); }
  catch { if(value) throw Error("Allow session storage to sign in with GitHub."); }
};
export function githubAddress(input,kind) {
  const url=new URL(input);
  if(url.origin!=="https://github.com" || url.username || url.password ||
     url.pathname!==(kind==="app"?"/settings/apps/new":"/login/oauth/authorize")) throw Error("Unexpected GitHub destination.");
  return url.href;
}

export function accounts(api,changed) {
  let player=null, logins=[], ready=false, oauth=false, flash="", challenge=null, loading=true, expiry;
  const clean=api && /^https:\/\/[^/]+\/?$/.test(api)?api.replace(/\/$/,""):"";
  async function request(path,body,token) {
    if (!clean) throw Error("Sign-in is available on the live EconSolve website.");
    const headers={};
    if (token) headers.Authorization="Bearer "+token;
    if (body!==undefined) headers["Content-Type"]="application/json";
    const response=await fetch(clean+path,{method:body===undefined?"GET":"POST",headers,
      body:body===undefined?undefined:JSON.stringify(body),credentials:"omit",redirect:"error",
      cache:"no-store",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(15000)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw Object.assign(Error(
      response.status===429?"Too many attempts. Please wait a minute and retry.":
      path.endsWith("/verify")?"Could not match this Gist. Check the GitHub author, exact filename and text, or start a fresh verification.":
      response.status===401?"Your login has expired. Please sign in again.":"GitHub sign-in could not finish. Please try again."),{status:response.status});
    return data;
  }
  async function roster() {
    if (!clean) return;
    const found=new Set(), seen=new Set();
    let cursor="";
    do {
      if(seen.has(cursor)) throw Error("Repeated player cursor");
      seen.add(cursor);
      const p=await request("/players"+(cursor?"?cursor="+encodeURIComponent(cursor):""));
      for (const row of p.items) if(safeLogin(row.login))found.add(row.login);
      cursor=p.nextCursor;
    } while(cursor);
    if (player) found.add(player.login);
    logins=[...found];
  }
  function identify(data) {
    if(!safeLogin(data.player?.login)) throw Error("No verified GitHub account was returned.");
    if (data.sessionToken) save(sessionKey,data.sessionToken);
    const remaining=Date.parse(data.expiresAt)-Date.now();
    if(!Number.isFinite(remaining)||remaining<=0) {save(sessionKey,null); throw Error("Your session has expired. Please sign in again.");}
    clearTimeout(expiry);
    expiry=setTimeout(()=>{
      player=null;save(sessionKey,null);flash="Your session has expired. Please sign in again.";changed();
    },Math.min(7200000,remaining));
    player={login:data.player.login};
    challenge=null;
    if(!logins.includes(player.login)) logins.push(player.login);
  }
  async function start() {
    const callback=location.hash.startsWith("#signin?");
    const params=new URLSearchParams(callback?location.hash.split("?")[1]:"");
    if(callback) history.replaceState(null,"",location.pathname+location.search+"#signin");
    if (!clean) {loading=false; changed(); return;}
    const publicInfo=Promise.allSettled([
      request("/auth/status").then(data=>{oauth=data.oauth===true;ready=data.gist===true||oauth;}),
      roster()
    ]);
    try {
      if (params.has("ticket")) {
        const verifier=read(verifyKey); save(verifyKey,null);
        if(!verifier) throw Error("The sign-in tab changed. Please start again in this tab.");
        identify(await request("/auth/complete",{ticket:params.get("ticket"),verifier}));
      } else if (read(sessionKey)) {
        identify(await request("/auth/session",undefined,read(sessionKey)));
      }
      if(params.get("setup")==="success") flash="GitHub is connected. You can sign in below.";
      if(params.has("error")) flash="GitHub did not finish this request. Please try again.";
    } catch(err) {if(err.status===401||callback) save(sessionKey,null); flash=err.message;}
    await publicInfo; loading=false; changed();
  }
  function paint(root) {
    const wrap=(title,content)=>'<section class="shell identity-wrap"><div class="identity-panel"><div class="eyebrow"><span class="rule"></span>Contributor account</div><h1>'+title+'</h1>'+content+'</div></section>';
    if(loading) {root.innerHTML=wrap("Sign in with GitHub",'<p role="status">Checking GitHub sign-in…</p>');return;}
    const note=flash?'<p class="notice" role="status">'+e(flash)+'</p>':"";
    const footer='<p class="identity-error" role="alert"></p>';
    if(player) {
      root.innerHTML=wrap("@"+e(player.login),note+'<p>Your verified GitHub account is on the leaderboard. Claim work and submit evidence with the same account.</p><div class="links"><a class="button btn-dark" href="#rankings/'+e(player.login)+'">My points</a><a class="button btn-soft" href="#desk">Find work</a></div><button type="button" class="text-action" data-act="logout">Sign out</button>'+footer);
    } else if(!ready) {
      root.innerHTML=wrap("Sign in with GitHub",note+'<p>'+(clean?"The sign-in service could not be reached.":"The offline preview has sign-in disabled.")+'</p>'+(clean?'<button class="button btn-dark" data-act="retry">Retry</button>':"")+'<p><a href="#rankings">Browse contributors</a></p>'+footer);
    } else if(challenge) {
      const c=challenge;
      root.innerHTML=wrap("Verify @"+e(c.login),'<p>Create a new <strong>secret Gist</strong> while signed into this GitHub account. Use the filename and single line below. This challenge expires in 10 minutes.</p>'+
        [["Filename",c.filename],["File contents",c.proof]].map(([label,value])=>'<div class="proof-copy"><label>'+label+'<input type="text" readonly value="'+e(value)+'"></label><button type="button" class="button btn-soft" data-act="copy">Copy</button></div>').join("")+
        '<p><a class="button btn-soft" href="https://gist.github.com/" target="_blank" rel="noopener noreferrer">Create Gist on GitHub ↗</a></p><form data-act="verify"><label>Paste the Gist URL<input type="url" name="gist" placeholder="https://gist.github.com/…" maxlength="240" required></label><button class="button btn-dark">Verify and sign in</button></form><p class="muted">You can delete the Gist after verification. Never include a password or access token.</p><button class="text-action" data-act="reset">Start over</button>'+footer);
    } else {
      root.innerHTML=wrap("Sign in with GitHub",note+'<p>Join the lab and track your contributions. Signing in lists your GitHub username on the public player roster, even at zero points.</p>'+
        (oauth?'<button type="button" class="button btn-dark" data-act="oauth">Continue with GitHub ↗</button><details><summary>Verify with a GitHub Gist instead</summary>':'<p>Verify your account with a one-time GitHub Gist. No password or access token is needed here.</p>')+
        '<form data-act="challenge"><label>GitHub username<input autocomplete="username" name="login" placeholder="Your GitHub handle" maxlength="40" required></label><button class="button '+(oauth?"btn-soft":"btn-dark")+'">Get verification text</button></form>'+(oauth?'</details>':'')+footer+
        '<p class="muted">You can browse EconSolve without signing in. Private briefs require a separate research key.</p>');
    }
    for(const control of root.querySelectorAll("[data-act]")) {
      control.addEventListener(control.tagName==="FORM"?"submit":"click",async event=>{
        event.preventDefault();
        const button=control.tagName==="FORM"?control.querySelector("button"):control;
        const err=root.querySelector(".identity-error"); if(err)err.textContent="";
        button.disabled=true;
        try {
          switch(control.dataset.act) {
            case "retry": loading=true;paint(root);await start();break;
            case "logout": {
              const token=read(sessionKey);
              try { if(token) await request("/auth/logout",{},token); flash="Signed out."; }
              catch {flash="Signed out on this tab. The server could not confirm session revocation.";}
              clearTimeout(expiry);save(sessionKey,null); player=null; changed(); break;
            }
            case "oauth": {
              const {url,verifier}=await request("/auth/github/start",{consent:true});
              if(!verifier) throw Error("Missing sign-in verifier.");
              save(verifyKey,verifier);location.assign(githubAddress(url));break;
            }
            case "challenge": {
              const login=control.elements.login.value.trim().replace(/^@/,"");
              if(!safeLogin(login)) throw Error("Enter a GitHub username.");
              const c=await request("/auth/gist/start",{login,consent:true});
              if(!c.challengeId || !c.proof || !c.filename)throw Error("The verification could not be started.");
              challenge={...c,login};if(root.isConnected)paint(root);break;
            }
            case "verify": {
              const gistUrl=control.elements.gist.value.trim();
              identify(await request("/auth/gist/verify",{challengeId:challenge.challengeId,gistUrl}));
              flash="GitHub account verified.";changed();break;
            }
            case "reset": challenge=null;flash="";paint(root);break;
            case "copy": {
              const field=button.closest(".proof-copy").querySelector("input");
              field.select();
              try {await navigator.clipboard.writeText(field.value);button.textContent="Copied";}
              catch {button.textContent="Selected";}break;
            }
          }
        } catch(error) {if(err)err.textContent=error.message||"Try signing in again.";}
        finally {button.disabled=false;}
      });
    }
  }
  return {start,paint,roster,get login(){return player?.login||"";},get joined(){return [...logins];},get oauth(){return oauth;}};
}

export async function setupGitHub(button,api) {
  button.disabled=true;
  try {
    const {action,manifest}=await api.registerGithub();
    const form=document.createElement("form"), input=document.createElement("input");
    form.method="POST";form.action=githubAddress(action,"app");
    input.type="hidden";input.name="manifest";input.value=JSON.stringify(manifest);
    form.append(input);document.body.append(form);form.submit();
  } catch {
    button.disabled=false;
    button.textContent="Setup failed · retry GitHub connection";
  }
}
