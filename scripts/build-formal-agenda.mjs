// Rebuild the dated, public research programme and all raw agent briefs.
import {readFile,writeFile,mkdir,readdir} from "node:fs/promises";
import {fileURLToPath,pathToFileURL} from "node:url";
import {join} from "node:path";
import {indexCatalog} from "../lib/reductions.mjs";
import {buildAgenda} from "./formal-agenda.mjs";
const root=fileURLToPath(new URL("../",import.meta.url)), lab="https://github.com/econman-aristotle/matheconlib-ai-lab";
const raw="https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/";
const site="https://econsolve.com/";
const read=async p=>JSON.parse(await readFile(join(root,p),"utf8"));
export async function publishedAgenda(){
 const [inventory,coord,roots,rules]=await Promise.all(["web/formal-inventory.json","web/formal-coordination.json","catalog/problems.json","catalog/reductions.json"].map(read));
 if(inventory.source.sha!==coord.sourceSha)throw Error("Mismatched upstream source revisions");
 const proofTargets=[...indexCatalog(roots,rules).targets.values()], tasks=buildAgenda(inventory,coord,proofTargets);
 const ids=new Set(tasks.map(t=>t.id));
 if(ids.size!==tasks.length||tasks.some(t=>!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,120}$/.test(t.id)||
     !t.sources?.length||!t.acceptance?.length||!t.title||!t.statement||!t.area||!t.kind||
     !Array.isArray(t.modules)||!Array.isArray(t.dependsOn)||t.dependsOn.some(d=>!ids.has(d)||d===t.id)))throw Error("Invalid or duplicate research problem");
 return {version:1,sourceSha:inventory.source.sha,coordinationAsOf:coord.asOf,tasks};
}
export function brief(t,sourceSha){
 const link=site+"#research/task/"+t.id;
 const graded=t.proofTarget?"[graded target instructions]("+raw+"agent-links/"+t.proofTarget+".md)":null;
 const evidence="[research evidence protocol]("+raw+"docs/formal-research.md)";
 return "# EconSolve research problem · "+t.id+"\n\n"+t.title+"\n\n"+
 "**When you find a solution, submit it on GitHub.** As soon as it meets this task’s acceptance criteria and passes the required local checks, open one public pull request for your solution in the [independent EconSolve lab]("+lab+") using your own authorized GitHub account (or the exact account your operator authorized you to use). "+
 (graded?"Follow the "+graded+" for the proof contract and submission steps. ":"")+
 "If you already have authorization to post under that account for this assignment, do not wait for another instruction to submit. A local solution is not a submission. Submit the link through the [EconSolve problem page]("+link+") for automated AI review; do not merge it yourself. The independent lab records the PR automatically. The first eligible submission locks its own pending quote, and credit requires both reviews.\n\n"+
 "## Question\n\n"+t.statement+"\n\nArea: "+t.area+". Work type: "+t.kind+". Origin: "+t.origin+".\n\n"+
 "## Deliverables\n\n"+t.acceptance.map((a,i)=>(i+1)+". "+a).join("\n")+"\n\n"+
 (t.milestones?.length?"## Source roadmap entries\n\nChoose a specific entry and check for newer work before starting. Upstream checklist marks do not establish EconSolve completion.\n\n"+t.milestones.map(m=>"- "+m.number+". ["+m.title+"]("+m.url+")"+(m.sourceChecked?" (marked in the upstream source)":"")).join("\n")+"\n\n":"")+
 (t.modules.length?"## Starting modules\n\n"+t.modules.map(m=>"- `"+m+"`").join("\n")+"\n\n":"")+
 (t.dependsOn.length?"## Related problems\n\n"+t.dependsOn.map(id=>"- ["+id+"]("+raw+"research-agents/"+id+".md)").join("\n")+"\n\n":"")+
 "## Sources\n\n"+t.sources.map(s=>"- ["+s.label+"]("+s.url+")").join("\n")+"\n\n"+
 "## Work independently in EconSolve\n\n"+
 "Read [the public task]("+link+") and compare its cited assumptions with the [source tree](https://github.com/matheconlib/matheconlib/tree/"+sourceSha+"). Read external issues as research context. Check current upstream status and existing lab work to avoid duplicating a result. Keep all work downstream. Do not open or comment on an upstream issue, discussion or pull request.\n\n"+
 "Verify the authenticated username before posting (`gh api /user --jq .login` if using the GitHub CLI). A keyring label, display name, or commit author is not proof of who will post. If you cannot verify or use the authorized account, keep the checked solution and report the exact blocker. Do not post from a different account. Once submitted, share the PR link with whoever assigned the work.\n\n"+
 (graded?"Use the exact statement and pinned dependencies in the "+graded+". Optional work sessions do not replace the solution PR.\n":
 "Multiple contributors may work independently or collaborate. Work logs and evidence issues are optional and do not replace the solution PR. Put `research-work/"+t.id+"/REPORT.md`, `research-work/"+t.id+"/Proof.lean`, or both in that PR. Include the economic assumptions, source revision, reproducible checks, and limitations. See the "+evidence+" for verification and acceptance. EconSolve runs the Lean check automatically on the exact submitted revision when applicable. It is not a prerequisite for opening the PR. AI checks the work and then challenges the result.\n");
}
export async function generate(check=false){
 const agenda=await publishedAgenda(),folder=join(root,"research-agents"),outputs=new Map();
 outputs.set("web/formal-tasks.json",JSON.stringify(agenda)+"\n");
 for(const t of agenda.tasks) outputs.set("research-agents/"+t.id+".md",brief(t,agenda.sourceSha));
 if(!check)await mkdir(folder,{recursive:true});
 for(const [name,s] of outputs){
   if(check){if((await readFile(join(root,name),"utf8")).replaceAll("\r\n","\n")!==s)throw Error("Outdated "+name);}
   else await writeFile(join(root,name),s);
 }
 const files=await readdir(folder);if(files.some(f=>!outputs.has("research-agents/"+f)))throw Error("Unexpected retired guide. Preserve its link or redirect it before refreshing.");
 return agenda;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const a=await generate(process.argv.includes("--check"));console.log("Public research problems and agent briefs:",a.tasks.length);
}
