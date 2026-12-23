import io
import gzip
import json
import zipfile
import unittest
from datetime import datetime, timezone, timedelta
from unittest.mock import patch

import discover
import indexer
from frontier import LASSO, screen, FRONTIER
from observatory import key, scan, summarize
import worker

def fixture(src):
    file=io.BytesIO()
    with zipfile.ZipFile(file,'w') as z:
        z.writestr('project/A.lean',src)
        z.writestr('project/.lake/packages/a/B.lean',src)
        z.writestr('project/lakefile.lean',src)
    return scan(file.getvalue(),'b'*40)

class Observatory(unittest.TestCase):
    def test_registry_and_saved_inventory_survive_empty_search(self):
        registry=json.loads(discover.REGISTRY.read_text())
        self.assertEqual(len(registry),len(set(r.lower() for r in registry)))
        self.assertTrue(all(discover.valid(r) for r in registry))
        self.assertFalse(indexer.REGISTERED & indexer.EXCLUDED)
        saved='sample/previously-seen'
        with patch.object(discover,'QUERIES',[]):
            repos,failed=discover.discover({saved:{}})
        self.assertEqual(failed,[])
        self.assertEqual(set(repos),indexer.REGISTERED|{saved})

    def test_exact_overlap_and_source_locations(self):
        a=fixture('''/- /- theorem empty : False := by sorry -/ -/
theorem foo (x : ℕ) : x = x := by
  sorry
def s := "theorem fake : False := by sorry"
@[simp] lemma foo_solution (n : ℕ) : n = n := by
  rfl -- sorry
axiom free : Nat
lemma missing : False := by admit
''')
        self.assertEqual(len(a['files']),1)
        self.assertEqual(a['entries'][0][2],2)
        stats,total=summarize({'org/repo':a})
        self.assertEqual([total[k] for k in ('bodies','placeholders','covered','gaps','axioms')],[1,2,1,1,1])
        self.assertEqual(indexer.gaps({'org/repo':a})[0]['match']['name'],'foo_solution')
        self.assertEqual(key('∀ (n : ℕ), n = n'),a['entries'][0][4])
        self.assertNotEqual(key('∀ (n : ℕ), 0 = n'),a['entries'][0][4])

    def test_cross_project_hold_and_changed_statement(self):
        r,n,k=LASSO
        a=fixture('theorem foo : True := by sorry')
        a['entries'][0]=[n,0,3,'placeholder',k]
        self.assertEqual(screen({r:a},FRONTIER,False)[0]['lassoCone']['status'],'ready')
        self.assertEqual(screen({r:a},FRONTIER,True)[0]['lassoCone']['status'],'scan incomplete')
        b=fixture('theorem solved : True := by trivial')
        b['entries'][0][-1]=k
        self.assertEqual(screen({r:a,'b/b':b},FRONTIER,False)[0]['lassoCone']['status'],'matched')
        a['entries'][0][-1]='changed'
        self.assertEqual(screen({r:a},FRONTIER,False)[0]['lassoCone']['status'],'source changed')

    def test_gate_before_and_after_lean(self):
        s=worker.fresh()
        now=datetime.now(timezone.utc)
        guard=dict(updated=now.isoformat(),verdicts={'lassoCone':{'status':'ready'}})
        self.assertTrue(worker.authorized(guard,'lassoCone',now))
        self.assertFalse(worker.authorized(guard,'lassoCone',now+timedelta(hours=6)))
        self.assertFalse(worker.authorized(guard,'hat',now))
        with patch.object(worker,'check',return_value={'lassoCone':[]}):
            with self.assertRaises(ValueError):
                worker.record(s,'lassoCone','linarith',lambda:False)
        self.assertNotIn('lassoCone',s['proofs'])
        self.assertEqual(worker.choose(dict.fromkeys(worker.ALL,s),guard),'lassoCone')
        self.assertEqual(worker.request('lassoCone',s)['inferenceConfig']['maxTokens'],2400)

    def test_atomic_rollout_and_retention(self):
        data={'a/b':fixture('lemma one : True := by trivial')}
        m=indexer.snapshot(data,{},[],[],worker.utc())
        writes={}
        indexer.publish(data,m,lambda k,v,c:writes.update({k:json.loads(gzip.decompress(v) if c else v)}),{})
        self.assertEqual(list(writes)[-1],indexer.PREFIX+'index.json')
        self.assertEqual(writes[indexer.PREFIX+m['inventory']],data)
        after=indexer.snapshot(data,m,['a/b'],['economics'],worker.utc())
        self.assertTrue(after['projects'][0]['stale'])
        self.assertEqual(after['projects'][0]['checked'],m['updated'])
        self.assertEqual(after['projects'][0]['delta']['bodies'],0)
        self.assertEqual(len(after['history']),2)

if __name__=='__main__':
    unittest.main()
