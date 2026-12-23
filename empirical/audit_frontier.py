"""Recheck a public work snapshot against the separately versioned local targets."""
import hashlib
import json
from pathlib import Path
import sys
from worker import check, source, FRONTIER_DIGEST, FRONTIER, utc

def replay(data):
    goals={g['id']:g for g in data['goals']}
    if data['revision']!=FRONTIER_DIGEST or goals.keys()!=FRONTIER.keys() or len(goals)!=len(data['goals']):
        raise ValueError('Gap registry mismatch')
    if any(g['statement']!=FRONTIER[k]['statement'] for k,g in goals.items()):
        raise ValueError('Statement changed')
    proofs={k:g['proof'] for k,g in goals.items() if g['proof'] is not None}
    if len(proofs)!=data['verified']:
        raise ValueError('Incorrect checked count')
    axioms=check(proofs)
    if any(sorted(axioms[k])!=sorted(goals[k]['axioms']) for k in proofs):
        raise ValueError('Axiom evidence mismatch')
    return proofs

if __name__=='__main__':
    data=json.loads(Path(sys.argv[1]).read_text())
    proofs=replay(data)
    out=Path(sys.argv[2])
    out.mkdir(parents=True,exist_ok=True)
    src=source(proofs)
    (out/'Frontier.lean').write_text(src)
    report=dict(at=utc(),asOf=data['updated'],revision=FRONTIER_DIGEST,verified=len(proofs),
                ids=list(proofs),total=len(FRONTIER),calls=data['calls'],sha256=hashlib.sha256(src.encode()).hexdigest())
    (out/'frontier.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report))
