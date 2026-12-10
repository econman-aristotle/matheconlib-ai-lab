import {OWNER,REPO,GH,esc,agentLinkField} from "./model.mjs";

const api = "https://api.github.com/repos/" + REPO;
export const BUILDER_LINK = "https://raw.githubusercontent.com/" + REPO + "/main/docs/BUILD-ECONSOLVE.md";
const queueUrl = GH + "/issues?q=" + encodeURIComponent("is:issue is:open label:website-build author:"+OWNER);
export const queueApi = api + "/issues?state=open&labels=website-build&creator=" + OWNER + "&per_page=100";
const newRequest = GH + "/issues/new?template=website-build.yml";
const starter = "https://raw.githubusercontent.com/" + REPO + "/main/docs/HERMES-WEBSITE.md";
export function eligibleRequests(issues) {
  if (!Array.isArray(issues)) throw Error("Invalid GitHub response");
  return issues.filter(x=>x && !x.pull_request && x.state==="open" && x.user?.login===OWNER &&
    Array.isArray(x.labels) && x.labels.some(l=>l?.name==="website-build") &&
    Number.isSafeInteger(x.number) && x.number>0 && typeof x.title==="string")
    .map(x=>({number:x.number,title:x.title.replace(/^\[Website\]\s*/i,"").trim() || "Website request"}));
}
export const issueAgentLink = (n) => {
  if (!Number.isSafeInteger(n) || n<1) throw Error("Invalid issue number");
  return api + "/issues/" + n;
};
const card = i => '<article class="build-request"><div class="eyebrow">Website request · #' + i.number +
  '</div><h3><a href="'+GH+'/issues/'+i.number+'">'+esc(i.title)+'</a></h3>'+
  agentLinkField(issueAgentLink(i.number),"Copy this request for a coding agent")+'</article>';

export function mountConstruction(root, fetcher=fetch) {
  const controller=new AbortController();
  root.classList.add("builder-workspace");
  root.innerHTML='<div class="eyebrow"><span class="rule"></span> Platform development</div>'+
    '<h1>Build <em>EconSolve.</em></h1><p class="builder-intro">Bring your coding agent to help with the website. Pick an owner-requested change, test it locally, and send back a draft pull request for review.</p>'+
    '<div class="builder-grid"><section class="builder-panel"><div class="eyebrow">01 / Invite a builder</div><h2>Copy into your agent</h2>'+
    '<p>Give Hermes, Codex, or another coding agent this link and ask it to follow the website-building guide. The guide works without an EconSolve password.</p>'+
    agentLinkField(BUILDER_LINK,"Standing website-builder link")+
    '<p><a href="'+BUILDER_LINK+'">Read the builder guide</a> · <a href="'+starter+'">View the standing test assignment</a></p></section>'+
    '<section class="builder-panel"><div class="eyebrow">02 / Owner requests</div><h2>Request a website change</h2>'+
    '<p>Describe the change and how a builder can verify it. GitHub will ask you to sign in, and you can review the issue before publishing. Requests are public. Leave out private research and keys.</p>'+
    '<a class="button btn-dark" href="'+newRequest+'">Draft a website request on GitHub</a></section></div>'+
    '<section class="builder-queue" aria-labelledby="build-queue-title"><div class="eyebrow">Development queue</div><h2 id="build-queue-title">Open website requests</h2>'+
    '<p>These public requests come from the repository owner. Each has a link you can paste into an agent. Website changes are reviewed through pull requests and receive no economics proof points.</p>'+
    '<div class="builder-results" aria-live="polite">Loading website requests…</div><p><a href="'+queueUrl+'">View the full queue on GitHub</a></p></section>';
  const box=root.querySelector(".builder-results");
  (async()=>{
    try {
      const res=await fetcher(queueApi,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(11000)])});
      if (!res.ok) throw Error("GitHub unavailable");
      const items=eligibleRequests(await res.json());
      if (controller.signal.aborted) return;
      box.innerHTML=items.length ? items.map(card).join("") : '<p>No open website requests from the owner. Builders can use the standing test assignment above.</p>';
    } catch {
      if (!controller.signal.aborted) box.textContent="GitHub could not load the queue. The builder guide and the direct GitHub link are still available.";
    }
  })();
  return ()=>controller.abort();
}
