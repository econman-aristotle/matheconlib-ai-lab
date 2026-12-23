"""Lexical survey of Lean source. No external imports or proofs are executed."""
from collections import Counter
import hashlib
import io
import re
import zipfile

# Preserve newlines and offsets so a result links directly to the original source.
COMMENT = re.compile(r'--[^\n]*|/-|"(?:[^"\\]|\\.)*"')
NEST = re.compile(r'/-|-/')
COMMAND = re.compile(
    r'(?m)^[ \t]*(?:@\[[^\n]*?\][ \t]+)*(?:(?:private|protected|noncomputable|unsafe|local|scoped|partial)\s+)*'
    r'(theorem|lemma|axiom|example|instance|def|abbrev|structure|class|inductive|opaque|'
    r'namespace|section|end|variable[s]?|open|attribute|notation|syntax|macro|initialize|set_option|#\w+)\b')
NAME = re.compile(r'\s*((?:«[^»]+»|[\w\u0370-\u03ff][\w\'.!?₀-₉]*))')
HOLE = re.compile(r'\b(?:sorry|sorryAx|admit)\b')
TOKEN = re.compile(r"[\w']+|[^\s]")
ASSIGN = re.compile(r':=|[\(\[\{⦃\)\]\}⦄:]')
EXCLUDE = {'.lake','lake-packages','node_modules','vendor','build','.git','_target','lean_packages'}

def clean(text):
    start = 0
    chunks = []
    while m := COMMENT.search(text,start):
        chunks.append(text[start:m.start()])
        end = m.end()
        if m[0]=='/-':
            level = 1
            for token in NEST.finditer(text,end):
                level += 1 if token[0]=='/-' else -1
                if not level:
                    end = token.end()
                    break
            else:
                end = len(text)
        chunks.append(re.sub('[^\n]', ' ', text[m.start():end]))
        start = end
    return ''.join(chunks)+text[start:]

def split(rest):
    # Skip := inside structured binders. Equation-style proofs remain unclassified.
    depth = 0
    colon = None
    for m in ASSIGN.finditer(rest):
        if m[0] in '([{⦃':
            depth += 1
        elif m[0] in ')]}⦄':
            depth -= 1
        elif depth == 0 and m[0]==':' and colon is None:
            colon = m.start()
        elif depth == 0 and m[0]==':=' and colon is not None:
            prefix = rest[:colon].strip()
            binders = '∀ '+prefix+', ' if prefix else ''
            return binders+rest[colon+1:m.start()].strip(), rest[m.end():]
    return rest.strip(), ''

def key(statement):
    # Ignore formatting, theorem names and explicit binder names. These are
    # candidate matches only. Section variables and namespace resolution can differ.
    text = statement.replace('forall ', '∀ ').replace('->','→').replace('<=','≤').replace('>=','≥')
    text = re.sub(r',\s*∀\s*',' ',text)
    binders = {}
    for m in re.finditer(r"[({⦃∀]\s*([\w'\s]+):",text):
        for v in m[1].split():
            binders.setdefault(v,'$'+str(len(binders)))
    tokens = [binders.get(t,t) for t in TOKEN.findall(text)]
    if not tokens:
        return ''
    return hashlib.sha256(' '.join(tokens).encode()).hexdigest()[:32]

def declarations(text):
    text = clean(text)
    markers = list(COMMAND.finditer(text))
    line, pos = 1,0
    for i,m in enumerate(markers):
        if m[1] not in ('theorem','lemma','axiom'):
            continue
        end = markers[i+1].start() if i+1<len(markers) else len(text)
        name = NAME.match(text,m.end(),end)
        if not name:
            continue
        line += text.count('\n',pos,m.start())
        pos = m.start()
        rest = text[name.end():end]
        stmt, body = split(rest) if m[1]!='axiom' else (rest,'')
        state = ('axiom' if m[1]=='axiom' else 'placeholder' if HOLE.search(rest)
                 else 'body' if body.strip() else 'unknown')
        yield name[1],line,state,stmt

def scan(data,sha):
    entries, files, total = [], [], 0
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        if z.comment and z.comment!=sha.encode():
            raise ValueError('mismatched archive revision')
        if len(z.filelist)>100000:
            raise ValueError('too many files')
        for f in z.infolist():
            parts = f.filename.split('/')[1:]
            if not parts or not parts[-1].endswith('.lean') or parts[-1]=='lakefile.lean' or EXCLUDE.intersection(parts):
                continue
            total += f.file_size
            if total>256<<20 or f.file_size>16<<20 or '..' in parts or len(f.filename)>1024:
                raise ValueError('invalid or oversized source')
            txt = z.read(f).decode('utf-8-sig',errors='replace')
            path = '/'.join(parts)
            for name,line,state,stmt in declarations(txt):
                if len(entries)>=250000 or len(name)>512:
                    raise ValueError('inventory limit')
                # No source bodies or imports leave the scanner.
                entries.append([name,len(files),line,state,key(stmt) if state in ('body','placeholder') else ''])
            files.append(path)
    return dict(rev=sha,files=files,entries=entries)

def summarize(scans):
    counts, bodies = Counter(), Counter()
    for item in scans.values():
        for _,_,_,state,k in item['entries']:
            if k:
                counts[k]+=1
                if state=='body':
                    bodies[k]+=1
    stats = {}
    for repo,item in scans.items():
        entries = item['entries']
        c = Counter(row[3] for row in entries)
        covered = sum(1 for *_,state,k in entries if state=='placeholder' and bodies[k])
        stats[repo] = dict(repo=repo,rev=item['rev'],files=len(item['files']),bodies=c['body'],
            placeholders=c['placeholder'],gaps=c['placeholder']-covered,covered=covered,
            axioms=c['axiom'],unknown=c['unknown'],overlaps=sum(1 for *_,k in entries if counts[k]>1))
    totals = {key:sum(r[key] for r in stats.values()) for key in
              ('files','bodies','placeholders','gaps','covered','axioms','unknown')}
    totals.update(projects=len(stats),distinct=len(counts),withBody=len(bodies),
                  repeated=sum(1 for n in counts.values() if n>1),
                  gapGroups=len(counts)-len(bodies))
    return stats,totals
