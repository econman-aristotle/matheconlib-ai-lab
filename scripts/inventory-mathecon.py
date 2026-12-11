#!/usr/bin/env python3
"""Generate the EconSolve source map using only the public repository's Git objects.

Example: python scripts/inventory-mathecon.py ../official --output web/formal-inventory.json
Use --revision <commit> to reproduce an older commit. No packages or network are required.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
from collections import Counter
from pathlib import Path, PurePosixPath
from urllib.parse import quote

REPO = "matheconlib/matheconlib"
BASE = f"https://github.com/{REPO}"
RELEASE = "c38cf7b41f22dac9a71272b2671ffc1fe923d284"
SIGNATURES = "https://mathecon.dev/docs/signatures/README.md"
DOCS_REVISION = "d47f8f32bfc5e80769a8d651b881aa18de13c0c7"
ARTIFACT = Path(__file__).resolve().parents[1] / "web/formal-inventory.json"
FIXTURE = "scripts/tests/fixtures/"
DOCS_FIXTURE = FIXTURE + "docs-e2e/"
CHECKER = "scripts/CheckProofIntegrity.lean"

# The evidence is keyed by the exact Git commit. Unknown commits require a fresh CI citation.
CI_JOB = BASE + "/actions/runs/48725061310/job/149780447257"
CI_EVIDENCE = {
    RELEASE: {
        "name": "Lean Action CI", "level": "upstream-ci", "sha": RELEASE,
        "conclusion": "success", "url": CI_JOB,
        "steps": [
            {"name": "Build default targets and all project sources", "number": 12,
             "conclusion": "success", "url": CI_JOB + "#step:12:1"},
            {"name": "Check project proof integrity", "number": 19,
             "conclusion": "success", "url": CI_JOB + "#step:19:1"},
        ],
        "excludedPaths": [CHECKER, FIXTURE],
        "scope": "Upstream project build and integrity audit. The checker source and test fixtures are outside the source audit."
    }
}

# Qualified names are source-level names. Lean generates further declarations during elaboration.
SEG = r"(?:«[^»\n]+»|[^\W\d][\w'!?]*)"
ID = re.compile(SEG + r"(?:\." + SEG + r")*")
PREFIX = r"(?:(?:private|protected|noncomputable|public|unsafe|partial|nonrec|local|scoped|meta|nonempty|nonopaque)\s+)*"
DECL = re.compile(r"^" + PREFIX +
    r"(theorem|lemma|def|abbrev|structure|class(?:\s+inductive)?|inductive|coinductive|axiom|opaque|instance|example|alias)\b")
SCOPES = re.compile(r"^" + PREFIX + r"(namespace|section|end)\b(?:\s+(" + ID.pattern + r"))?")
IMPORT = re.compile(r"^(?:(?:private|public|meta)\s+)*import\s+(?:all\s+)?(" + ID.pattern + r")")
HOLE = re.compile(r"(?<![\w'.])(?:sorryAx|sorry|admit)(?![\w'!?])|(?<![\w'])_root_\.sorryAx(?![\w'!?])")
RAW = re.compile(r'r(#+)?"')
CHAR = re.compile(r"'(?:\\u[0-9a-fA-F]{4}|\\.|[^'\\\n])'")
ATTR = re.compile(r"^@\[(?:[^\[\]]|\[[^\[\]]*\])*\]\s*")


def git(root, *args, data=None):
    return subprocess.run(["git", "-C", str(root), *args], input=data, check=True,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout


def read_tree(root, sha):
    entries = []
    for record in git(root, "ls-tree", "-r", "-z", sha).split(b"\0"):
        if not record:
            continue
        metadata, path = record.split(b"\t", 1)
        mode, typ, oid = metadata.decode("ascii").split()
        entries.append((path.decode("utf-8"), mode, typ, oid))
    return sorted(entries)


def read_blobs(root, oids):
    oids = list(dict.fromkeys(oids))
    raw = git(root, "cat-file", "--batch", data=("\n".join(oids) + "\n").encode("ascii"))
    result = {}
    offset = 0
    for oid in oids:
        boundary = raw.index(b"\n", offset)
        obj, kind, size = raw[offset:boundary].decode("ascii").split()
        if obj != oid or kind != "blob":
            raise ValueError(f"Expected a Git blob for {oid}")
        start = boundary + 1
        end = start + int(size)
        result[oid] = raw[start:end].decode("utf-8-sig")
        offset = end + 1
    return result


def masked(text, *, names=False):
    """Mask non-code syntax while retaining line breaks and interpolation expressions."""
    chars = list(text)
    size = len(chars)
    pairs = {"(": ")", "[": "]", "{": "}"}

    def blank(start, end):
        for pos in range(start, end):
            if chars[pos] != "\n":
                chars[pos] = " "

    def interpolates(pos):
        # Comments in this prefix were already masked by the scanner.
        cursor = pos - 1
        while cursor >= 0 and chars[cursor].isspace():
            cursor -= 1
        end = cursor + 1
        while cursor >= 0 and (chars[cursor].isalnum() or chars[cursor] in "_!"):
            cursor -= 1
        marker = "".join(chars[cursor+1:end])
        return marker.endswith("!") or marker in {"dbg_trace", "trace"}

    def quoted_string(start):
        interpolation = interpolates(start)
        segment = start
        i = start + 1
        while i < size:
            if text[i] == "\\":
                i = min(size, i+2)
            elif text[i] == '"':
                blank(segment, i+1)
                return i+1
            elif interpolation and text.startswith("{{", i):
                i += 2
            elif interpolation and text[i] == "{":
                blank(segment, i+1)
                i = scan(i+1, "}")
                blank(i-1, i)
                segment = i
            else:
                i += 1
        blank(segment, size)
        return size

    def scan(i, closing=None):
        while i < size:
            start, char = i, text[i]
            if closing and char == closing:
                return i+1
            if text.startswith("--", i):
                end = text.find("\n", i+2)
                i = size if end == -1 else end
            elif text.startswith("/-", i):
                depth = 1
                i += 2
                while i < size and depth > 0:
                    if text.startswith("/-", i):
                        depth += 1
                        i += 2
                    elif text.startswith("-/", i):
                        depth -= 1
                        i += 2
                    else:
                        i += 1
            elif char == "«":
                end = text.find("»", i+1)
                i = size if end == -1 else end+1
                if names:
                    continue
            elif char == "r" and (raw := RAW.match(text, i)):
                delimiter = '"' + (raw[1] or "")
                end = text.find(delimiter, raw.end())
                i = size if end == -1 else end+len(delimiter)
            elif char == '"':
                i = quoted_string(i)
                continue
            elif char == "'" and (quoted := CHAR.match(text, i)):
                i = quoted.end()
            elif char == "\x60" and i+1 < size and text[i+1] in pairs:
                i = scan(i+2, pairs[text[i+1]])
            elif closing and char in pairs:
                i = scan(i+1, pairs[char])
                continue
            else:
                i += 1
                continue
            blank(start, i)
        return i

    scan(0)
    return "".join(chars)


def strip_attributes(line):
    line = line.strip()
    while (match := ATTR.match(line)):
        line = line[match.end():].lstrip()
    return line


def declared_names(kind, tail):
    tail = tail.lstrip()
    if kind == "example":
        return [None]
    if kind == "instance":
        tail = re.sub(r"^\(priority\s*:=\s*[^)]+\)\s*", "", tail)
        return [m[0] if (m := ID.match(tail)) else None]
    if kind == "alias" and tail.startswith("⟨"):
        return [n.strip() for n in tail.partition("⟩")[0][1:].split(",") if n.strip() != "_"]
    name = ID.match(tail)
    return [name[0]] if name else []


def qualify(name, scopes):
    if name.startswith("_root_."):
        return name.removeprefix("_root_.")
    return ".".join([scope for typ, scope in scopes if typ == "namespace"] + [name])


def source_records(text):
    text = text.replace("\r\n", "\n")
    code = masked(text, names=True)
    tokens = masked(text).splitlines()
    lines = code.splitlines()
    imports, declarations, gaps, scopes = [], [], [], []
    pure_index = True
    for i, raw_line in enumerate(lines):
        line = strip_attributes(raw_line)
        if not line:
            continue
        imp = IMPORT.match(line)
        if imp:
            if imp[1] not in imports:
                imports.append(imp[1])
        elif line != "module" and not line.startswith("prelude"):
            pure_index = False
        if scope := SCOPES.match(line):
            kind, scope_name = scope.groups()
            if kind == "end":
                if scopes:
                    scopes.pop()
            else:
                scopes.append((kind, scope_name or ""))
        if match := DECL.match(line):
            kind = match[1]
            tail = line[match.end():]
            if not tail.strip() and i + 1 < len(lines):
                tail = lines[i+1]
            for name in declared_names(kind, tail):
                item = {"name": qualify(name, scopes) if name else f"({kind} at line {i+1})",
                        "kind": kind, "line": i+1}
                if not name:
                    item["anonymous"] = True
                declarations.append(item)
        for hole in HOLE.finditer(tokens[i]):
            before = tokens[i][:hole.start()]
            if before.endswith("\x60") or re.search(r"#(?:check|print|eval)\s*$", before):
                continue
            gaps.append({"kind": hole[0].split(".")[-1], "line": i+1})
    return imports, declarations, gaps, bool(imports) and pure_index


def file_type(path, mode, git_type):
    if mode == "120000":
        return "symlink"
    if git_type == "commit":
        return "submodule"
    ext = PurePosixPath(path).suffix.lower()
    return {".lean":"lean", ".md":"markdown", ".py":"python", ".sh":"shell",
            ".js":"javascript", ".cjs":"javascript", ".json":"json",
            ".jsonc":"jsonc", ".toml":"toml", ".yml":"yaml", ".yaml":"yaml",
            ".njk":"template", ".css":"css", ".svg":"svg", ".txt":"text"}.get(ext, ext[1:] or "text")


def role_for(path):
    lower = path.lower()
    if path.startswith(FIXTURE):
        return "fixture"
    if any(stem in {"bench", "benchmarks", "benchmark"} for stem in lower.split("/")):
        return "benchmark"
    if path == "ApiStability.lean":
        return "api-stability"
    if path.startswith("MathEconLibTest"):
        return "test"
    if path.startswith("MathEconLibExamples"):
        return "example"
    if path.startswith("MathEconLib"):
        return "library"
    if path.startswith("docs/") or path.endswith(".md"):
        return "documentation"
    if path.startswith("website/"):
        return "website"
    if path.startswith(".github/"):
        return "ci"
    if path.startswith("scripts/"):
        return "tooling"
    if path == "LICENSE":
        return "license"
    return "configuration"


def module_record(path, role, url, text):
    imports, decls, gaps, pure_index = source_records(text)
    relative = path.removeprefix(DOCS_FIXTURE)
    name = ".".join(PurePosixPath(relative).with_suffix("").parts)
    parts = PurePosixPath(path).with_suffix("").parts
    in_package = parts[0].startswith("MathEconLib")
    area = parts[1] if in_package and len(parts)>1 else "Overview"
    if role in {"tooling", "fixture", "benchmark"}:
        area = "Tooling"
    return {"name": name, "path": path, "area": area,
            "role": "index" if in_package and pure_index else role,
            "url": url, "imports": imports, "declarations": decls, "gaps": gaps,
            "auditScope": "outside-project-audit" if path == CHECKER or path.startswith(FIXTURE)
                          else "upstream-project"}


def generate(root, revision):
    sha = git(root, "rev-parse", f"{revision}^{{commit}}").decode().strip()
    entries = read_tree(root, sha)
    if sha == git(root, "rev-parse", "HEAD").decode().strip():
        tracked = {path.decode() for path in git(root, "ls-files", "-z").split(b"\0") if path}
        if tracked != {path for path, *_ in entries}:
            raise ValueError("The Git index differs from HEAD. Use a clean index to verify the census.")
    relevant = {oid for path, mode, _, oid in entries if path.endswith(".lean") or path == "lean-toolchain"}
    blobs = read_blobs(root, relevant)
    files, modules = [], []
    for path, mode, typ, oid in entries:
        url = f"{BASE}/blob/{sha}/{quote(path, safe='/')}"
        role = role_for(path)
        if path.endswith(".lean"):
            module = module_record(path, role, url, blobs[oid])
            modules.append(module)
            role = module["role"]
        files.append({"path": path, "type": file_type(path, mode, typ),
                      "role": role, "url": url, "oid": oid})
    declarations = [d for m in modules for d in m["declarations"]]
    production = [m for m in modules if m["name"] == "MathEconLib" or m["name"].startswith("MathEconLib.")]
    gap_count = sum(len(m["gaps"]) for m in modules)
    toolchain = blobs[next(oid for path, _, _, oid in entries if path == "lean-toolchain")].strip()
    return {
        "version": 1,
        "source": {"repo": REPO, "sha": sha, "url": BASE + "/tree/" + sha,
                   "committedAt": git(root, "show", "-s", "--format=%cI", sha).decode().strip(),
                   "toolchain": toolchain,
                   "designUrl": f"{BASE}/blob/{sha}/DESIGN.md",
                   "signatureIndexUrl": SIGNATURES,
                   "auditScriptUrl": f"{BASE}/blob/{sha}/scripts/check-proof-integrity.py",
                   "signatureToolUrl": f"{BASE}/blob/{sha}/scripts/extract_signatures.py"},
        "method": {
            "paths":"Git tree blobs at the cited commit, including symlinks. At HEAD the generator verifies exact path equality with git ls-files.",
            "modules":"Every tracked .lean file. Imports and explicit source declarations use their original line numbers. Names follow source namespaces. Compiler-generated auxiliaries, projections and expanded macros are outside this source-level index.",
            "gaps":"Explicit sorry, admit and sorryAx occurrences in executable Lean source. Comments, string text, quoted tactic syntax and name literals are excluded. Semantic coverage and completeness of economic theory require separate review.",
            "declarationLinks":"Append #L and the line number to the module URL.",
            "build":"Repository-level evidence comes from the upstream CI run recorded for the exact commit; individual declaration entries are source observations."
        },
        "buildEvidence": CI_EVIDENCE.get(sha, {"level":"unobserved", "sha":sha, "steps":[]}),
        "signatureComparison": {
            "url": SIGNATURES, "sourceSha": DOCS_REVISION,
            "compareUrl": f"{BASE}/compare/{DOCS_REVISION}...{RELEASE}",
            "modules": 229, "renderedDeclarations": 2902, "matchingExplicitNames": 2818,
            "scope": "The published index covers the production library. Three documentation-only commits separate its source from this census. Of 2,902 rendered signatures, 2,818 have a matching explicit name in the same source module. The other entries include generated lemmas, constructors, syntax and automatically named instances."
        } if sha == RELEASE else None,
        "counts": {"files":len(files),"modules":len(modules),"declarations":len(declarations),
                   "productionModules":len(production),
                   "productionDeclarations":sum(len(m["declarations"]) for m in production),
                   "namedDeclarations":sum(not d.get("anonymous", False) for d in declarations),
                   "gaps":gap_count,
                   "projectGaps":sum(len(m["gaps"]) for m in modules if m["auditScope"]=="upstream-project"),
                   "moduleRoles":dict(sorted(Counter(m["role"] for m in modules).items())),
                   "declarationKinds":dict(sorted(Counter(d["kind"] for d in declarations).items()))},
        "areas": sorted({m["area"] for m in modules}), "files": files, "modules": modules
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repository", type=Path)
    parser.add_argument("--revision", default="HEAD")
    parser.add_argument("--output", type=Path, default=ARTIFACT)
    args = parser.parse_args()
    data = generate(args.repository, args.revision)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, separators=(",",":")) + "\n",
                           encoding="utf-8", newline="\n")
    print(json.dumps(data["counts"], ensure_ascii=False))


if __name__ == "__main__":
    main()
