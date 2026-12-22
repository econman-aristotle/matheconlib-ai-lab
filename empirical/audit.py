"""Rebuild the public proof bundle using the trusted local catalog and Lean installation."""
import json
from pathlib import Path
import hashlib
import sys
from worker import DIGEST, GOALS, SYLLABUS, check, source, utc


def verify(data):
    if data['digest']!=DIGEST or data['version']!=SYLLABUS['version'] or data['total']!=len(GOALS):
        raise ValueError("Syllabus mismatch")
    proofs = {p['id']:p['proof'] for p in data['proofs']}
    if len(proofs)!=data['verified'] or len(proofs)!=len(data['proofs']) or not proofs.keys()<=GOALS.keys():
        raise ValueError("Duplicate, missing or unknown goals")
    axioms = check(proofs)
    if any(sorted(p['axioms'])!=sorted(axioms[p['id']]) for p in data['proofs']):
        raise ValueError("Axiom evidence mismatch")
    return proofs

def census(filename):
    raw = Path(filename).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SYLLABUS['data']['sha256']:
        raise ValueError("Census release has changed")
    data = json.loads(raw)
    by_tract = {r[0]:dict(zip(data['columns'],r)) for r in data['rows']}
    fields = 'B23025_003E B23025_004E B23025_005E B25002_001E B25002_003E B19013_001E B19013_001M'.split()
    values = [[by_tract[t][f] for f in fields] for t in SYLLABUS['data']['tracts']]
    if values!=[[477,477,0,600,87,47868,12999],[859,835,24,944,71,51763,14455]]:
        raise ValueError('Source cells differ from the reviewed tract inputs')

if __name__=='__main__':
    data=json.loads(Path(sys.argv[1]).read_text())
    census(sys.argv[2])
    proofs=verify(data)
    out=Path(sys.argv[3])
    out.mkdir(exist_ok=True,parents=True)
    src=source(proofs)
    (out/'Replay.lean').write_text(src)
    result=dict(at=utc(),digest=DIGEST,asOf=data['updated'],verified=len(proofs),
                ids=list(proofs),total=len(GOALS),calls=data['calls'],
                sha256=hashlib.sha256(src.encode()).hexdigest())
    (out/'audit.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result))
