"""Fixed, reviewed subgoals. Never send GitHub contents to a prover or a model."""
import re
from urllib.parse import quote

from observatory import key

# Repository, declaration and normalized fingerprint must still point at an
# unmatched placeholder on the latest scan. Treat upstream corrections separately.
LASSO = ('statopia/statlean4', 'sqrt_lasso_oracle_bound', '2727b1bce2115c50b4c8d6a7d1354764')
EFX = ('gametheoryinlean/EconCSLib','efxExistence','afd789af2e163fa7f591431a9c6470f7')
SIGNAL = ('formal-economics/formal-economics','valuable_of_informative','6cc9f64d89e3e056a4b5632593e635bd')
BENNETT = ('athanor-ai/pythia','bennett','0bc38689ac2fca7906085ad08e92591a')
FINE = ('formal-economics/formal-economics','expectedFine_lt_meterCost_of_bothGroupsNonempty','58fa27e487906b8c423501f0948c8f42')
HOEFFDING = ('athanor-ai/pythia','hoeffding_iid','96cc59f6a90a554e506738032918162f')

def goal(anchor,title,stmt):
    return dict(anchor=anchor, title=title, statement=stmt, topic='Cross-project subgoals',
                refs=[anchor[0]] if anchor[0]!='athanor-ai/pythia' else ['statopia/statlean4'])

FRONTIER = {
 'lassoCone': goal(LASSO, 'Square-root Lasso · cone bound from the basic inequality',
   '∀ (lam off on err score : ℝ), 0 < lam → err ≥ 0 → score ≤ (lam / 2) * (off + on) → err + lam * (off - on) ≤ score → off ≤ 3 * on'),
 'lassoPrediction': goal(LASSO, 'Square-root Lasso · prediction bound under restricted curvature',
   '∀ (r M lam k s : ℝ), 0 < k → 0 ≤ M → 0 ≤ lam → 0 ≤ s → k * |r| ≤ 4*M*lam*Real.sqrt s → r^2 ≤ 16*M^2*lam^2*s/k^2'),
 'lassoNoise': goal(LASSO, 'Square-root Lasso · empirical error decomposition',
   '∀ (n : ℕ) (y fit truth : Fin n → ℝ), (∑ i, (y i - fit i)^2) - (∑ i, (y i - truth i)^2) = (∑ i, (fit i - truth i)^2) - 2 * ∑ i, (y i - truth i) * (fit i - truth i)'),
 'lassoSupport': goal(LASSO, 'Square-root Lasso · off-support penalty',
   '∀ (n : ℕ) (b d : Fin n → ℝ) (S : Finset (Fin n)), (∀ i ∉ S, b i = 0) → (∑ i ∈ Sᶜ, (|b i + d i| - |b i|)) = ∑ i ∈ Sᶜ, |d i|'),
 'efxTwo': goal(EFX,'Fair division · two agents with a common additive valuation',
   '∀ (x y m : ℝ), 0 ≤ m → x ≤ y → y - x ≤ m → ∀ v : ℝ, m ≤ v → x ≥ y - v ∧ y ≥ x - v'),
 'efxTransfer': goal(EFX,'Fair division · transfer of the least valuable good reduces imbalance',
   '∀ (x y v : ℝ), 0 < v → x < y - v → |(y-v)-(x+v)| < |y-x|'),
 'signalGain': goal(SIGNAL,'Incentives · strict gain from conditioning a two-state payoff',
   '∀ (p a b : ℝ), 0 < p → p < 1 → a ≠ b → p*a^2 + (1-p)*b^2 > (p*a + (1-p)*b)^2'),
 'signalFloor': goal(SIGNAL,'Incentives · value of a binary signal under costly action',
   '∀ (p hi lo cost : ℝ), 0 < p → p < 1 → lo < cost → cost < hi → max 0 (p*hi + (1-p)*lo-cost) < p*(hi-cost)'),
 'hoeffdingScale': goal(HOEFFDING,'Bounded means · exponential rate after rescaling',
   '∀ (n : ℕ) (a b t : ℝ), 0 < n → a < b → -2 * ((n:ℝ)*t)^2 / ((n:ℝ)*(b-a)^2) = -2*(n:ℝ)*t^2/(b-a)^2'),
 'hoeffdingIID': goal(HOEFFDING,'Independent bounded variables · Hoeffding tail inequality',
   '∀ {Ω : Type*} {mΩ : MeasurableSpace Ω} {μ : Measure Ω} [IsProbabilityMeasure μ] {X : ℕ → Ω → ℝ} {a b : ℝ} (hab : a < b) (hX_meas : ∀ i, Measurable (X i)) (h_indep : iIndepFun X μ) (h_bounded : ∀ i, ∀ᵐ ω ∂μ, a ≤ X i ω ∧ X i ω ≤ b) (h_zero_mean : ∀ i, ∫ ω, X i ω ∂μ = 0) (n : ℕ) (hn : 0 < n) (t : ℝ) (ht : 0 < t), μ {ω | (Finset.range n).sum (fun i => X i ω) ≥ t} ≤ ENNReal.ofReal (Real.exp (-2 * t ^ 2 / (↑n * (b - a) ^ 2)))'),
}

def link(repo,item,row):
    name,idx,line,state,k = row
    return dict(repo=repo,name=name,url='https://github.com/'+repo+'/blob/'+item['rev']+'/'+quote(item['files'][idx])+'#L'+str(line))

def norm(n):
    return re.sub('[^a-z0-9]','',n.split('.')[-1].lower())

def screen(scans,goals,stale):
    # Index just the fingerprints relevant to the reviewed queue.
    keys = {key(g['statement']) for g in goals.values()}
    anchors = {g['anchor'] for g in FRONTIER.values()}|{FINE,BENNETT}
    keys.update(a[2] for a in anchors)
    names = {norm(n) for n in [*goals,*(a[1] for a in anchors),'bennett_iid']}
    bodies,holes,related = {},{},{}
    for r,item in scans.items():
        for row in item['entries']:
            n,_,_,s,k=row
            if s=='body':
                if k in keys:
                    bodies[k]=link(r,item,row)
                name=norm(n)
                if name in names:
                    related[name]=link(r,item,row)
            if s=='placeholder' and (r,n,k) in anchors:
                holes[r,n,k]=link(r,item,row)
    verdicts={}
    for id,g in goals.items():
        anchor=g.get('anchor')
        k=key(g['statement'])
        exact=bodies.get(k) or (anchor and bodies.get(anchor[2]))
        likely=related.get(norm(id)) if len(norm(id))>=8 else None
        # Reviewed name collisions. A profit residual differs from a projection
        # matrix. Statlean proves convergence in law, not a deterministic limit.
        if likely and (id,likely['repo']) in {
            ('residual','EverSkyward/The-Living-Labour-Project'), ('deltaMethod','statopia/statlean4')
        }:
            likely=None
        if anchor:
            likely=related.get(norm(anchor[1])) or likely
        status=('matched' if exact else 'review' if likely else
               'source changed' if anchor and anchor not in holes else
               'scan incomplete' if stale else 'ready')
        verdicts[id]=dict(status=status,source=holes.get(anchor),match=exact or likely)
    flags=[]
    if FINE in holes:
        flags.append(dict(source=holes[FINE],reason='Upstream documents a counterexample at zero return.'))
    if BENNETT in holes and 'bennettiid' in related:
        flags.append(dict(source=holes[BENNETT],match=related['bennettiid'],
                          reason='Likely equivalent Bennett bound with a named rate function.'))
    return verdicts,flags
