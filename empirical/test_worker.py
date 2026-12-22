import unittest
from unittest.mock import patch
import worker

class TestWorker(unittest.TestCase):
    def test_untrusted(self):
        for bad in ('sorry','exact (by admit)','exact sorryAx','native_decide','exact (by run_tac foo)',
                    'linarith\naxiom x : False','simp\n  #eval foo','exact rfl\n  /-','set_option x true','','exact (by\n  sorry)'):
            with self.assertRaises(ValueError):
                worker.validate(bad)

    def test_axioms_fail_closed(self):
        for line in ('',"'econ_diff' depends on axioms: [sorryAx]","'econ_other' depends on axioms: [Quot.sound]"):
            with self.assertRaises(ValueError):
                worker.audit(['diff'],line)

    def test_feedback_not_a_skill(self):
        state=worker.fresh()
        with patch.object(worker,'check',side_effect=ValueError('bad proof')):
            with self.assertRaises(ValueError):
                worker.record(state,'center','ring')
        self.assertNotIn('center',state['proofs'])
        state['attempts']['center']=1
        self.assertNotEqual('center',worker.pending(state)[0])
        with patch.object(worker,'check',return_value={'center':[]}):
            worker.record(state,'center','ring')
        self.assertIn('center',worker.select_skills('translate',state['proofs']))
        self.assertNotIn('center',worker.pending(state))
        self.assertGreater(worker.request('translate',state)['inferenceConfig']['maxTokens'],0)

    def test_source(self):
        self.assertEqual(worker.source(worker.fresh()['proofs']),(worker.ROOT/'Launch.lean').read_text())

if __name__=='__main__':
    unittest.main()
