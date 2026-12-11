"""Check one reviewed research-work layout and audit a named theorem in isolation."""
import argparse, json, os, re, subprocess, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ID=re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,120}")
ALLOWED={"propext","Classical.choice","Quot.sound"}
def check(files,ids):
    if not files or len(files)>2:raise ValueError("Submit one research task per PR with only Proof.lean and/or REPORT.md.")
    paths=[p["filename"].split("/") for p in files]
    if any(len(p)!=3 or p[0]!="research-work" or not ID.fullmatch(p[1]) or p[1] not in ids or p[2] not in ("Proof.lean","REPORT.md") for p in paths) or len({p[1] for p in paths})!=1 or any(p.get("status") not in ("added","modified") for p in files):
        raise ValueError("The PR must contain only the deliverable for one listed task.")
    return paths[0][1],any(p[2]=="Proof.lean" for p in paths)
def audit(output):
    good="\u0027EconSolveResearch.result\u0027 does not depend on any axioms"
    if output.strip()==good:return
    match=re.fullmatch(r"'EconSolveResearch\.result' depends on axioms:\s*\[([^\]]*)\]",output.strip())
    if not match or not {s.strip() for s in match[1].split(",")}<=ALLOWED:raise ValueError("Unexpected axioms or audit output.")
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--prepare",action="store_true")
    opts=parser.parse_args()
    if opts.prepare:
        event=json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
        repo="econman-aristotle/matheconlib-ai-lab";n=int(event["inputs"]["pr"]);commit=event["inputs"]["commit"]
        if n<=0 or not re.fullmatch("[a-f0-9]{40}",commit):raise ValueError("Invalid PR or commit")
        pr=json.loads(subprocess.check_output(["gh","api",f"repos/{repo}/pulls/{n}"],timeout=30))
        if not pr["merged"] or pr["merge_commit_sha"]!=commit or pr["base"]["repo"]["full_name"]!=repo or pr["base"]["ref"]!="main" or pr["changed_files"]>2:raise ValueError("Expected a reviewed, merged research PR at the supplied commit.")
        raw=subprocess.check_output(["gh","api",f"repos/{repo}/pulls/{int(pr['number'])}/files?per_page=3"],timeout=30)
        files=json.loads(raw)
        if len(files)!=pr["changed_files"]:raise ValueError("Incomplete PR files.")
        agenda=json.loads((ROOT/"web/formal-tasks.json").read_text())
        task,proof=check(files,{t["id"] for t in agenda["tasks"] if not t.get("proofTarget")})
        if not proof:raise ValueError("This checker is for Lean deliverables. Reports use substantive maintainer review.")
        with open(os.environ["GITHUB_OUTPUT"],"a",encoding="utf-8") as f:
            f.write(f"id={task}\nproof={str(proof).lower()}\ncommit={commit}\n")
        return
    task=os.environ["RESEARCH_TASK"]
    if not ID.fullmatch(task):raise ValueError("Invalid task ID")
    upstream=Path(os.environ["UPSTREAM_ROOT"]).resolve()
    src=Path(os.environ["SUBMISSION_ROOT"]).resolve()/"research-work"/task/"Proof.lean"
    if any(p.is_symlink() for p in [src,src.parent,src.parent.parent]) or not src.is_file() or src.stat().st_size>250000:raise ValueError("Expected a regular Lean proof file.")
    with tempfile.TemporaryDirectory() as name:
        work=Path(name);(work/"ResearchSubmission.lean").write_bytes(src.read_bytes())
        # The proof sees no GitHub credentials. Lean produces an importable module.
        env={k:v for k,v in os.environ.items() if k in ("PATH","HOME","ELAN_HOME","TMPDIR","LANG")}
        env["ELAN_TOOLCHAIN"]=(upstream/"lean-toolchain").read_text().strip()
        dep=subprocess.check_output(["lake","env","printenv","LEAN_PATH"],cwd=upstream,env=env,text=True).strip().split(os.pathsep)
        env["LEAN_PATH"]=os.pathsep.join([str(work)]+[str((upstream/p).resolve()) for p in dep if p])
        subprocess.run(["lean","-DwarningAsError=true","-o","ResearchSubmission.olean","ResearchSubmission.lean"],cwd=work,env=env,check=True,timeout=480)
        (work/"Audit.lean").write_text("import Lean\nimport ResearchSubmission\nopen Lean Elab Command in\nrun_cmd\n  match (← getEnv).find? `EconSolveResearch.result with\n  | some (.thmInfo _) => pure ()\n  | _ => throwError \"Expected a theorem named EconSolveResearch.result\"\n#print axioms EconSolveResearch.result\n",encoding="utf-8")
        out=subprocess.check_output(["lean","-DwarningAsError=true","Audit.lean"],cwd=work,env=env,text=True,timeout=90)
        audit(out)
if __name__=="__main__":main()
