"""Rebuild the public source index from pinned Git trees. Never run upstream code."""
from pathlib import Path
import concurrent.futures
import subprocess
import sys
import re
import json

INDEX = Path(__file__).resolve().parents[1] / "web" / "sources.json"


def inspect(record):
    repo = record["repo"]
    path = Path(sys.argv[1]) / repo.replace("/", "_")
    def git(*args):
        return subprocess.check_output(["git", "-C", path, *args], text=True)
    sha = record.get("rev") or git("rev-parse", "HEAD").strip()
    files = [p for p in git("ls-tree", "--name-only", "-r", sha).splitlines()
             if p.endswith(".lean") and ".lake/" not in p and not p.endswith("lakefile.lean")]
    if not files:
        raise ValueError(repo)
    keywords = record["search"].split()
    def rank(p):
        return sum((len(keywords) - i) * (k.lower() in p.lower()) for i,k in enumerate(keywords))
    chosen = sorted(files, key=rank, reverse=True)[:4]
    examples = []
    for p in chosen:
        code = git("show", sha + ":" + p)
        names = re.findall(r"^(?:theorem|lemma|def|structure)\s+([\w.']+)",code,re.M)
        if names:
            examples.append(dict(path=p, declarations=names[:6]))
        if len(examples) == 2:
            break
    return {**record, "rev":sha, "leanFiles":len(files), "examples":examples or [{"path":chosen[0],"declarations":[]}]}


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        output = list(pool.map(inspect,json.loads(INDEX.read_text())))
    INDEX.write_text(json.dumps(output,ensure_ascii=False,indent=2)+"\n")
