"""Build the offline launch snapshot only after Lean verifies the exact catalog."""
from worker import WEB, validate_catalog, fresh, check, utc, report, source
import json

if __name__ == "__main__":
    validate_catalog()
    state=fresh()
    state['axioms']=check(state['proofs'])
    state.update(lastReplay=utc(),bundle=None)
    (WEB/'launch.json').write_text(json.dumps(report(state,'snapshot'),ensure_ascii=False,indent=2)+'\n')
    (WEB.parent/'empirical'/'Launch.lean').write_text(source(state['proofs']))
