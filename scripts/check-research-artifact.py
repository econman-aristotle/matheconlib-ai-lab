"""Bind a research proof to its GitHub blob and audit the exported theorem."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
REPO = "econman-aristotle/matheconlib-ai-lab"
ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,120}")
SHA = re.compile(r"[a-f0-9]{40}")
MODULE = re.compile(r"(?:MathEconLib(?:Examples)?|Mathlib)(?:\.[A-Za-z_][A-Za-z_0-9]*)*")
ALLOWED = {"propext", "Classical.choice", "Quot.sound"}
LIMIT = 250_000
AUDIT = """import Lean
import ResearchSubmission
open Lean Elab Command in
run_cmd
  match (← getEnv).find? `EconSolveResearch.result with
  | some (.thmInfo _) => pure ()
  | _ => throwError "Expected a theorem named EconSolveResearch.result"
#print axioms EconSolveResearch.result
"""


def require(ok, why):
    if not ok:
        raise ValueError(why)


def check(files, ids):
    require(1 <= len(files) <= 2, "Submit one task with only Proof.lean and/or REPORT.md.")
    paths = [p["filename"].split("/") for p in files]
    require(all(len(p) == 3 and p[0] == "research-work" and ID.fullmatch(p[1])
                and p[1] in ids and p[2] in ("Proof.lean", "REPORT.md") for p in paths)
            and len({p[1] for p in paths}) == 1
            and len({p[2] for p in paths}) == len(paths)
            and all(p.get("status") in ("added", "modified") for p in files),
            "The PR must contain only the deliverable for one listed task.")
    return paths[0][1], any(p[2] == "Proof.lean" for p in paths)


def audit(output):
    if output.strip() == "'EconSolveResearch.result' does not depend on any axioms":
        return
    match = re.fullmatch(r"'EconSolveResearch\.result' depends on axioms:\s*\[([^\]]*)\]", output.strip())
    require(match and {s.strip() for s in match[1].split(",")} <= ALLOWED, "Unexpected axioms or audit output.")


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{REPO}/{path}"], timeout=45))


def blob_id(data):
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


def prepare(inputs, ids, read=api):
    """Open-PR mode requires an exact blob. Omitting it is restricted to historical merges."""
    number, commit, expected = str(inputs["pr"]), inputs["commit"], inputs.get("blob", "")
    require(re.fullmatch(r"[1-9][0-9]{0,11}", number) and SHA.fullmatch(commit)
            and (expected == "" or SHA.fullmatch(expected)), "Invalid PR, revision or blob.")
    link = f"pulls/{number}"

    def confirm():
        pr = read(link)
        require(pr["number"] == int(number) and pr["base"]["repo"]["full_name"] == REPO
                and pr["base"]["ref"] == "main" and 1 <= pr["changed_files"] <= 2
                and SHA.fullmatch(pr["head"]["sha"]), "Invalid research PR.")
        if expected:
            require(pr["state"] == "open" and not pr["merged"] and not pr["draft"]
                    and pr["head"]["sha"] == commit, "Expected the open, ready PR at the supplied head.")
        else:
            require(pr["merged"] and pr["merge_commit_sha"] == commit,
                    "Without a proof blob, only the exact historical merge is accepted.")
        return pr["head"]["sha"], pr["changed_files"]

    head, count = confirm()
    files = read(link + "/files?per_page=3")
    require(len(files) == count, "Incomplete PR files.")
    task, proof = check(files, ids)
    require(proof, "Reports use AI review. This checker requires Proof.lean.")
    path = f"research-work/{task}/Proof.lean"
    blob = next(p["sha"] for p in files if p["filename"] == path)
    require(SHA.fullmatch(blob) and (not expected or blob == expected), "Wrong proof blob.")
    # Fetch a file as data, without checking out the fork, reading its workflow or running git hooks.
    for ref in dict.fromkeys([head, commit]):
        item = read(f"contents/{path}?ref={ref}")
        require(item["type"] == "file" and item["path"] == path and item["sha"] == blob
                and item["encoding"] == "base64" and 0 < item["size"] <= LIMIT, "Invalid proof file.")
        data = base64.b64decode("".join(item["content"].split()), validate=True)
        require(len(data) == item["size"] and blob_id(data) == blob, "Wrong proof bytes.")
    require(confirm() == (head, count), "PR changed during preparation.")
    return task, data, blob


def targets(data, inventory):
    """Build only pinned modules and mathlib dependencies, including example imports."""
    listed = {m["name"] for m in inventory["modules"]}
    imports = []
    for line in data.decode("utf-8-sig").splitlines():
        match = re.fullmatch(r"\s*(?:public\s+)?import\s+([^\s]+)\s*(?:--.*)?", line)
        if not match:
            continue
        name = match[1]
        require(MODULE.fullmatch(name) and (name.startswith("Mathlib.") or name == "Mathlib"
                                           or name in listed), "Import outside the pinned library and Mathlib.")
        if name not in imports:
            imports.append(name)
    require(len(imports) <= 64, "Too many imports.")
    return imports


def sandbox(toolchain, upstream, work, paths, compile_proof):
    # The checker uses the pinned toolchain on read-only mounts. The fresh audit
    # process can read the previous output but cannot alter that output or the audit.
    image = os.environ["RESEARCH_IMAGE"]
    require(re.fullmatch(r"sha256:[0-9a-f]{64}", image), "Unidentified container image.")
    args = ["docker", "run", "--rm", "--pull=never", "--network=none", "--read-only",
            "--user", f"{os.getuid()}:{os.getgid()}", "--cap-drop=ALL",
            "--security-opt=no-new-privileges", "--pids-limit=256", "--memory=8g",
            "--ulimit", "fsize=268435456:268435456", "--tmpfs", "/tmp:rw,nosuid,nodev,size=512m",
            "--env", "HOME=/tmp", "--env", "LEAN_PATH=/obj:" + ":".join(paths),
            "--volume", f"{toolchain}:{toolchain}:ro",
            "--volume", f"{upstream}/.lake:{upstream}/.lake:ro",
            "--volume", f"{work}/source:/src:ro",
            "--volume", f"{work}/obj:/obj:" + ("rw" if compile_proof else "ro"),
            "--workdir", "/src", image, str(toolchain / "bin/lean"), "-DwarningAsError=true"]
    if compile_proof:
        return args + ["-o", "/obj/ResearchSubmission.olean", "ResearchSubmission.lean"]
    return args + ["Audit.lean"]


def compile_and_audit(upstream, data, isolated):
    # No GitHub token, action command files, or cloud configuration are inherited.
    env = {k: v for k, v in os.environ.items() if k in (
        "PATH", "HOME", "ELAN_HOME", "TMPDIR", "LANG", "USERPROFILE", "SystemRoot", "LOCALAPPDATA", "TEMP", "TMP")}
    env["ELAN_TOOLCHAIN"] = (upstream / "lean-toolchain").read_text().strip()
    dep = subprocess.check_output(["lake", "env", "printenv", "LEAN_PATH"], cwd=upstream,
                                  env=env, text=True, timeout=120).strip().split(os.pathsep)
    paths = [str((upstream / p).resolve()) for p in dep if p]
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        source, obj = work / "source", work / "obj"
        source.mkdir()
        obj.mkdir()
        (source / "ResearchSubmission.lean").write_bytes(data)
        (source / "Audit.lean").write_text(AUDIT, encoding="utf-8")
        if isolated:
            toolchain = Path(subprocess.check_output(["lean", "--print-prefix"], env=env,
                                                     cwd=upstream, text=True, timeout=30).strip()).resolve()
            commands = [sandbox(toolchain, upstream, work, paths, flag) for flag in (True, False)]
        else:
            # Only the trusted fixture in lab-self-test uses this path in CI.
            env["LEAN_PATH"] = os.pathsep.join([str(obj)] + paths)
            commands = [["lean", "-DwarningAsError=true", "-o", str(obj / "ResearchSubmission.olean"),
                         "ResearchSubmission.lean"], ["lean", "-DwarningAsError=true", "Audit.lean"]]
        for step, command in enumerate(commands):
            # Never interpret compiler output from submitted files as runner commands.
            with tempfile.TemporaryFile() as log:
                result = subprocess.run(command, env=env, cwd=source, timeout=(480, 120)[step],
                                        stdout=log, stderr=subprocess.STDOUT)
                log.seek(0)
                output = log.read(8193).decode("utf-8", "replace")
                if result.returncode:
                    for line in output.splitlines()[:24]:
                        print("Lean diagnostic | " + line[:300])
                    raise ValueError("Research compilation or theorem audit failed.")
                if step == 1:
                    require(len(output) < 8193, "Oversized audit output.")
                    audit(output)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--prepare", action="store_true")
    parser.add_argument("--build", action="store_true")
    opts = parser.parse_args()
    root = Path(os.environ["SUBMISSION_ROOT"]).resolve()
    if opts.prepare:
        event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
        agenda = json.loads((ROOT / "web/formal-tasks.json").read_text(encoding="utf-8"))
        task, data, blob = prepare(event["inputs"], {t["id"] for t in agenda["tasks"] if not t.get("proofTarget")})
        folder = root / "research-work" / task
        folder.mkdir(parents=True, exist_ok=False)
        (folder / "Proof.lean").write_bytes(data)
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
            out.write(f"id={task}\nproof=true\nblob={blob}\n")
        return
    task = os.environ["RESEARCH_TASK"]
    require(ID.fullmatch(task), "Invalid task ID.")
    upstream = Path(os.environ["UPSTREAM_ROOT"]).resolve()
    src = root / "research-work" / task / "Proof.lean"
    require(all(not p.is_symlink() for p in [src, src.parent, src.parent.parent])
            and src.is_file() and 0 < src.stat().st_size <= LIMIT, "Expected a regular Lean proof file.")
    data, blob = src.read_bytes(), os.environ.get("RESEARCH_BLOB")
    if "RESEARCH_BLOB" in os.environ or opts.build:
        require(blob and blob_id(data) == blob, "The submitted proof changed.")
    if opts.build:
        inventory = json.loads((ROOT / "web/formal-inventory.json").read_text(encoding="utf-8"))
        revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=upstream, text=True).strip()
        require(revision == inventory["source"]["sha"], "Wrong pinned library revision.")
        imports = targets(data, inventory)
        if imports:
            subprocess.run(["lake", "exe", "cache", "get", *imports], cwd=upstream, check=True, timeout=1200)
            subprocess.run(["lake", "build", *("+" + x for x in imports)], cwd=upstream, check=True, timeout=1800)
        return
    compile_and_audit(upstream, data, isolated=bool(blob))


if __name__ == "__main__":
    main()
