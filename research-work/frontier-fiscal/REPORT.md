# frontier-fiscal — Which fiscal paths support the same household budget?

**AI-assisted contribution. Verification:** pinned source and Git ancestry inspected; the report-only artifact path and embedded exact-rational Python fixture checked locally. The general result below is proved on paper; no Lean build, upstream CI verdict, or EconSolve acceptance is claimed.

## Result and model

**Baseline: consumption is nonnegative at both dates under both tax schedules.** The benchmark in issue #539 explicitly uses a budget “with nonnegative consumption and unrestricted borrowing/lending at R.”[5]
With the same purchases, incomes and positive interest factor, early taxes $(3,2)$ and deferred taxes $(1,5)$ both have present value $13/3$. The government issues respectively $0$ and $2$ of debt and repays it at date 1. Without a borrowing floor, the two **entire** feasible sets are identical, not just one chosen allocation. With no borrowing in either regime, the date-0 consumption cap rises from $3$ to $5$. Both tests keep $c_0,c_1\ge0$.

| Test | Nonnegative bundle | Asset purchase under early taxes | Asset purchase under deferred taxes |
|---|---:|---:|---:|
| Unrestricted equality witness | $(4,11/2)$ | $-1$, settles exactly | $1$, settles exactly |
| Binding no-borrowing witness | $(5,4)$ | $-2$ required, prohibited | $0$, settles exactly |

**What depends on nonnegativity.** At the same positive interest factor, $c_1\ge0$ clips the first-date ceiling at present-value resources, and $c_0\ge0$ rules out financing plans that can only afford negative first-date consumption. Neither sign restriction is removed in testing neutrality or its failure. Both witnesses even clear the dated budgets with no free disposal: changing only whether resources may be discarded leaves both comparisons intact. The signed bundles below appear only in a separate diagnostic about redundancy of a credit floor. This addresses the sign-domain concern recorded for the previous revision.[34]

This answers the two-period consumption comparison in the published `frontier-fiscal` brief and catalogue; it is an ungraded, report-only task under the research evidence protocol.[1][2][20]

There is one deterministic consumption good at each date $t=0,1$. The household receives exogenous endowments $y_t$ and pays known, exogenous lump-sum taxes $T_t$; there is no production, investment, labor response, default, or uncertainty. The government purchases a fixed path $g_t$ under both regimes. Initial government debt and household assets are zero; borrowing and lending are settled at date 1 with no terminal debt or bequest. Both sectors face a common, exogenous gross factor $R>0$ across regimes. To make their financial ledgers jointly realizable at that rate, use a small open economy: the household and government can each contract with an external financial sector, so there is no requirement that the household absorb the government bond issue. All taxes and spending are in real units. The benchmark uses nonnegative consumption as in #539.[5]
Free disposal and a quantitative borrowing floor are modeling choices here. The only extra household credit restriction considered is $a\ge A$, where $a$ is the signed date-0 net asset purchase (negative is borrowing). No floor means $a\in\mathbb R$; $A=0$ means no borrowing. The government has no intermediate debt cap in this exercise.

**Government flows.** Let $b$ be date-0 debt issuance, with negative $b$ denoting public saving. Its two equations are $T_0+b=g_0$ and $T_1=g_1+Rb$. Thus $T_0+T_1/R=g_0+g_1/R$. Deferring $h>0$ of the current tax from a schedule $E$ gives $T^D=(T^E_0-h,T^E_1+Rh)$ and $b_D=b_E+h$. The date-1 increase finances exactly the extra debt service; these are two solvent schedules for the same purchases. This uses the primary-surplus stock-flow sign of issue #442, but not that issue's GDP normalization or multi-date bound.[4]

**Household flows.** Write $m_t=y_t-T_t$. For a given $a$, feasibility requires $c_0+a\le m_0$ and $c_1\le m_1+Ra$, in addition to nonnegativity and the floor. These weak inequalities allow unused resources, not terminal default. A bundle is feasible iff the lower bounds $A$ (when present) and $(c_1-m_1)/R$ do not exceed the upper bound $m_0-c_0$. Equivalently, with $W=m_0+m_1/R$ and $K=m_0-A$ (or $+\infty$ without a floor),

$$F(W,K)=\{(c_0,c_1)\in\mathbb R_+^2:\ c_0+c_1/R\le W,\quad c_0\le K\}.$$

The argument proves both directions: adding discounted inequalities and using the floor gives necessity; for sufficiency choose $a=m_0-c_0$, and the two upper bounds on $c_0$ guarantee respectively repayment and compliance with the floor. Substitution from the government yields $W=y_0-g_0+(y_1-g_1)/R$ for every solvent schedule. It does **not** remove $T_0$ from $K$.

## Sharp comparison and implications

For $W<0$ or $K<0$ the set is empty. Otherwise the first-date intercept is $M=\min(W,K)$ and is attained at $(M,0)$; the second-date intercept is $RW$ at $(0,RW)$. Hence, at a common $R$, two **nonempty** feasible sets are equal iff they have the same $W$ and the same $M$: necessity follows from the intercepts and sufficiency from the displayed constraints. Two empty sets are also equal; an empty and a nonempty set are not.

In particular, for debt-financed deferral with the **same** finite floor, $K_D=K_E+h$, so $F_E\subseteq F_D$. When the earlier-tax set is nonempty, this inclusion is strict iff $K_E<W$. Indeed, if $K_E<W$ then $\min(W,K_E+h)>K_E$ and the deferred first-date intercept witnesses strictness. If $K_E\ge W$ then neither floor removes any bundle. If the early set is empty, deferral strictly expands it precisely when the deferred set becomes nonempty. Without a floor both sets coincide. Even a binding floor can preserve equality if it shifts with the tax: $A_D=A_E+h$ leaves $K$ unchanged. Thus a constraint that is exactly binding at a single intercept ($K_E=W$) is not enough to violate neutrality.

### A stricter settlement test: no disposal, still nonnegative consumption

Now require equality in both household flow budgets while leaving taxes, endowments, the rate, each borrowing floor and both nonnegativity restrictions unchanged. The date-0 equation determines $a=m_0-c_0$ uniquely. Substituting into the date-1 equation gives $c_1=R(W-c_0)$. The entire set is therefore the segment

$$\{(x,R(W-x)):0\le x\le \min(W,K)\},$$

with $K=+\infty$ under unrestricted credit and the segment empty when the right endpoint is negative. Equivalently, the feasible asset interval is $[\max(A,-m_1/R),m_0]$, omitting $A$ when unrestricted: the two nonnegative consumption requirements supply **different** bounds on private assets. Under a deferral both nonnegativity bounds shift by $h$; a common fixed credit floor does not move. Hence unrestricted equality, the criterion for a redundant common floor, and strict expansion when $K_E<W$ and the early set is nonempty all survive exact settlement. In the example, the attainable date-1 **minimum along this segment** falls from $7$ to $4$ with no borrowing; the attainable maximum stays $23/2$. These are not lower bounds on date-1 consumption in the free-disposal set.

More generally, if $0\le K_E<W$ and $h>0$, the deferred segment's right endpoint $(M_D,R(W-M_D))$ is a nonnegative separating bundle: $M_D=\min(W,K_E+h)>K_E$, and financing it requires $a_E<A$ at the early taxes. No negative consumption or discarded resources are needed to establish strict inclusion.

### Sensitivity analysis outside the baseline: the role of each dated minimum

Let $D\subseteq\mathbb R^2$ be any common consumption domain, not necessarily an orthant. For any fixed bundle in $D$, its early financing interval before imposing a floor is $[(c_1-m^E_1)/R,\,m^E_0-c_0]$. Both endpoints increase by $h$ under deferral, so the map $a_D=a_E+h$ gives a bijection of financing positions, including empty intervals. It continues to do so with translated floors $A_D=A_E+h$. In particular, **unrestricted neutrality holds on every common domain $D$**, and does not require a sign restriction. It is only a comparison of feasible sets; the existence of an optimum on an arbitrary domain is not implied.

With a common finite floor the same projection on $D$ yields $D\cap\{c_0+c_1/R\le W,\ c_0\le K\}$. Replace the nonnegative orthant by independent minimum requirements $c_0\ge L_0$, $c_1\ge L_1$, common to both schedules. When $L_1$ is finite, put $B=W-L_1/R$. The first-date feasible interval is exactly $[L_0,\min(K,B)]$ for finite $L_0$; for any $c_0$ in that interval the second-date interval is $[L_1,R(W-c_0)]$. Thus the set is empty iff $L_0>\min(K,B)$, with equality giving a feasible boundary. The budget clips the cap at $B$, not necessarily at $W$. If the date-0 lower bound is removed, the first-date interval extends to $-\infty$ but its upper endpoint is unchanged. If only the date-1 lower bound is removed, there is no PV-derived upper bound on $c_0$: the first-date upper endpoint is simply $K$, and with finite $L_0$ the set is empty iff $L_0>K$.

With a nonempty early set and a common finite floor, $K_D=K_E+h$. At finite $L_1$, the increase in the maximum feasible $c_0$ is exactly $\min(h,\max(0,B-K_E))$. If this is zero the two sets are equal because the second-date interval at each feasible $c_0$ is unchanged. With no date-1 lower bound, the increase is $h$ whenever the early set is nonempty. These tests do not require $L_0=0$ or $L_1=0$. In particular, the no-borrowing witness $(5,4)$ below is feasible only under deferral even when **both** sign restrictions are removed: early financing still requires $a\le -2$ while the floor still requires $a\ge0$.

For a boundary comparison, set $A=-14/3$ in the numerical example below. Then $K_E=W=23/3$ and $K_D=W+2$. Holding everything else fixed gives:

| Date-0 minimum | Date-1 minimum | Early maximum $c_0$ | Deferred maximum $c_0$ |
|---|---|---:|---:|
| $0$ | $0$ | $23/3$ | $23/3$ |
| None | $0$ | $23/3$ | $23/3$ |
| $0$ | $-3/2$ | $23/3$ | $26/3$ |
| $0$ | None | $23/3$ | $29/3$ |

Removing the date-0 minimum alone leaves neutrality intact. Removing the date-1 minimum alone destroys it: $(29/3,-3)$ has $c_0>0$, is feasible with deferral, and violates the early cap. The negative second-date entry is a diagnostic, not an admissible consumption prediction. A comparison using only nonnegative bundles is also possible: set $A=-8/3$ and hold it fixed. With a date-1 minimum of $3$ the sets agree (both first-date maxima are $17/3$); at a date-1 minimum of $0$ the maxima are $17/3$ and $23/3$. In the latter comparison $(23/3,0)$ is feasible only under deferral. No negative consumption is needed to show that a weaker future minimum can make the same credit restriction matter.

### Negative control: holding the consumption domain fixed matters

Do not confuse changing the tax path with changing a household's constraints at the same time. For a solvent pair with fixed $R,W$ but possibly different **finite** dated minima $L_{0,j},L_{1,j}$, define $M_j=\min(K_j,W-L_{1,j}/R)$. For two nonempty sets, equality is equivalent to agreement of the three numbers $(L_{0,j},L_{1,j},M_j)$. In fact $(L_{0,j},L_{1,j})$ is feasible and attains both coordinate minima, while $(M_j,L_{1,j})$ attains the first-date maximum. Those extrema are therefore necessary for equality; they are sufficient because at any $c_0\in[L_{0,j},M_j]$ the second-date interval is exactly $[L_{1,j},R(W-c_0)]$.

For an exact negative control, keep the tax paths, both government balances, and the no-borrowing floor $A=0$ from the example. Impose a date-1 minimum of $0$ under early taxes and $7$ under deferral, with $c_0\ge0$ in both regimes. Both maxima of $c_0$ are now $3$, and $(3,7)$ is feasible in both. Yet $(3,0)$ is feasible only under early taxes. With the new minimum, every deferred-feasible bundle also satisfies the early cap, so the inclusion is now strictly in the opposite direction. All consumption in this example is nonnegative. The extra minimum represents an independently changed real constraint, not a consequence of debt finance. This is why the common-domain assumption, rather than the sign of consumption by itself, supports the policy comparison.

## Implications and other maintained assumptions

At fixed consumption the canonical asset purchase $a=m_0-c_0$ rises by $h$ when taxes are deferred; government saving $-b$ falls by $h$. The consolidated net foreign asset position $a-b=y_0-c_0-g_0$ is unchanged, with the same gross payoff at date 1. This offset is conditional on holding consumption fixed. Equal feasible sets preserve all maximizers of any fixed preference objective over consumption (including ties); unequal sets only establish a change in opportunities, not a strict welfare gain for every preference. With different borrowing rates for the government and household, $R_G$ and $R_H$, an $h$ shift financed at $R_G$ changes household wealth by $h(1-R_G/R_H)$ in the simple single-household-rate variant; common discounting is substantive. Fixed spending, income, taxes unrelated to behavior, a credible date-1 payment, and no credit rationing beyond the specified floor also matter. The result is not a closed-economy equilibrium, an empirically estimated effect, or a tax-smoothing optimum.

## Exact witnesses using the same fiscal paths

Use $R=3/2$, income $(6,9)$ and public purchases $(3,2)$. Early taxes $(3,2)$ give debt $b_E=0$ and disposable income $(3,7)$. Deferred taxes $(1,5)$ give $b_D=2$ and disposable income $(5,4)$; $5=2+(3/2)\,2$ at date 1. Both tax schedules have PV $13/3$ and household wealth $23/3$.

| Case | Consumption $(c_0,c_1)$ | Early private assets $a_E$ | Deferred private assets $a_D$ | Result |
|---|---:|---:|---:|---|
| Unrestricted exact equivalence witness | $(4,11/2)$ | $-1$ | $1$ | Both household equations hold with equality: $7+(3/2)(-1)=4+(3/2)(1)=11/2$. In each regime $a-b=-1$. |
| No borrowing, $A=0$ | $(5,4)$ | $-2$ would be needed | $0$ | Deferred is feasible at its binding floor; early fails the first-date cap $3$, even though the bundle is on their common PV frontier. |

The no-borrowing caps are $3$ and $5$, so the early set is a strict subset, not a disjoint set. The example also changes an attained choice: for $u(c_0,c_1)=c_0c_1$, maximizing on the PV frontier amounts to maximizing $R c_0(W-c_0)$ on $[0,M]$. Completing the square yields $c_0^*=\min(M,W/2)$. The early optimum is $(3,7)$, value $21$, where the floor binds; the deferred optimum is $(23/6,23/4)$, value $529/24$, where the floor is slack. A household that wants more current consumption can spend part of the tax relief rather than saving the full $h$.

## Source and coordination audit

- **What backs the assumptions.** MathEconLib lists monetary and fiscal theory in its long-term scope, not as a theorem claim.[3]
  Issue #539 states the nonnegative-consumption, positive common $R$, lump-sum-tax and unrestricted-credit conditions and already gives a simpler no-borrowing counterexample.[5]
  Robert Kirkby's separate LeanEconomics source, at `8dd8e672a5823910a34dcfa8e8893d7e8a4d06ad`, defines `TwoPeriodPlan` with consumption and investment and a PV-inequality `twoPeriodBudgetSet`. It contains `two_period_budgetSet_eq_of_pv_eq`, `two_period_budgetSet_eq_government`, `two_period_optimum_invariant`, `retiming_pv_eq`, and `retiming_saving_date_one`. Its two-date set has no sign or credit restrictions in that definition; `binding_bequest_feasible_ssubset` later concerns a separate dynasty model with nonnegative bequests, not this two-date floor.[11]
  This report specializes to nonnegative consumption with no investment, reconstructs the two flow budgets, and derives the clipped-intercept test for a general floor rather than claiming the neutrality result or the idea of a counterexample as new. Issue #540 and the original `TaxSmoothing.lean` declarations `pv_sq_ge_of_pv_eq` and `constant_tax_optimal` address discounted distortion costs, not this lump-sum timing comparison.[6][12]
- **What is in the lab's MathEconLib pin.** The deployed catalogue dates its coordination to 2026-12-11 UTC. The research workflow fixes `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, which is the source inspected here.[10][20]
  In `MathEconLib.DynamicProgramming`, `FiniteDecisionProblem.feasible` is a nonempty finite menu at each state; `objective`, `bellman`, `exists_bellman_eq` and `bellman_eq_of_isMax` supply one-step maximization, and `bellman_contractingWith`, `valueFunction` and `bellman_valueFunction` give a finite-state discounted fixed point. `Choice.maximizers` and `mem_maximizers_ofUtility` are available at the pin.[7][21]
  The equipment-replacement example has `replacement`, `candidate_fixed`, `valueFunction_eq_candidate`, and `infeasible_reward_excluded`. The last shows how deleting an action can change the maximum, but the example has Boolean equipment states and menus, not a real-valued asset interval or a fiscal budget theorem.[8]
  The pinned DP API is relevant for a finite discretization with nonempty menus, not for the exact continuous feasible-set proof. A source/path search at the pin and the observed upstream `main` (`3e2a9949f02583a2c431e1c140e2fe1e26567a0f`) did not locate this fiscal result; the two starting modules are byte-identical across those revisions.[7][8][9]
- **Issue threads and merged/open work checked on 2026-12-15 UTC.** The live bodies, comments and paginated timelines for #442, #539 and #540 showed all three open, no comments, and design cross-references, not linked implementation merges.[4][5][6]
  The #508/#526 proposals concern trade/autarky and comparative statics with moving rates; #556 cross-references the fiscal proposals for a separate current-account exercise.[22][23][24]
  Issue #459 remained open, but its maintainer thread explicitly separated the approved contraction example from lifetime-policy verification. PR #463 already merged into `main` on 2026-12-09 UTC at `f26d9352463393c3b51fe5f30f4847acbda172d8`; Git ancestry places that merge at both the research pin and observed `main`. Its six paths include the Bellman library, example and test, with their import umbrellas, not fiscal files.[13][14]
  PR #614 was open, not draft, at `89ab6bb1eafdfbe34046f0695a91a8a2bb4d639f`; the live head differs from the dated path snapshot. It changes the Bellman library/example/test for fixed-point action certificates. Open non-draft #494 at `e9331a9ed1aa42f19e46284f74a3d4b1c1b45f9d` changes the supremum-bound library and test plus umbrellas, not the fiscal problem.[15][16]
  The 143 open upstream PRs (66 drafts) were screened by comparing each verified pull head to its recorded base. Related open work covers Bellman refactoring and discount-interval policy certificates, not fiscal budgets.[28][29]
  Other nearby paths were Solow and tax brackets/redistribution, not this result.[25][26][27]
  On December 17 UTC, issues #442, #539 and #540 remained open design threads.[4][5][6]
  Both pinned starting-module blobs still matched upstream main `c3b87cf7ff3919a24c85d295a5600ebcdd6cae15`.[7][8][32]
  The #463 Bellman merge remains an ancestor of the pin and the refreshed upstream main.[10][14][32]
  A fresh recorded-base path scan of 213 upstream open PRs (136 drafts) found related Bellman work at #614, #649 and draft #768, but no fiscal, Ricardian or tax-smoothing implementation path in that scan. #768 adds a discounted-policy certificate, not a dated fiscal constraint.[15][28][33]
- **Downstream overlap (2026-12-15 UTC, before opening the work log).** Lab `main` was `af2f796ff0ba73793333ebf3413a71ddf1e180a8` and the public records ref was `43731a830bb0ee6bf386483f9f80ae85975710c8`. The main tree, acceptance register, and public research index had no `frontier-fiscal` artifact, acceptance, or activity match. Exact-ID issue and PR search found none, and the paginated audit of all 41 lab PRs, including drafts and closed PRs, found no `research-work/frontier-fiscal/` artifact path.[17][18][19]
  This is an audit of public records, not an assertion about unpublished drafts.
  For the earlier dated-minima revision, the sweep of 49 lab PRs found only this PR's exact artifact path.[19][30]
  On December 17 UTC, the paginated changed-path sweep of all 50 lab PRs (including drafts and closed PRs) again found only this PR's exact artifact path. The acceptance register was empty; the market linked the current revision request to this same PR at `f8395a3230cba810c85bb7b2b83748c8c02aebb0`.[17][19][31]

- **Refresh for this revision (December 18 UTC).** The exact-head path sweep found this PR as the only lab submission touching `research-work/frontier-fiscal/`; the historical acceptance register was empty and the market published the sign-domain revision request for `996d2dbcf2c406f61be9d8e22b30b4346ca32b2b`.[17][19][34]
  The cited fiscal issues remain open, and the two starting modules are unchanged from the research pin at the refreshed official default-branch snapshot.[4][5][6]
  The refreshed upstream main retains the #463 Bellman merge, not a fiscal theorem from that PR.[14][35]
  A recorded-base sweep of 216 upstream open PRs, including 140 drafts, found the same relevant Bellman/example paths at #614, #649 and #768 and no fiscal, Ricardian or tax-smoothing implementation path.[15][28][33]

## Reproduce the exact checks

Run the block with Python 3 (standard library only). It reconstructs both period budgets from primitives and independently compares the existence of a financing position with the projected feasible set. It checks the non-grid optimum, shifted-floor equality, redundant floors, and empty-set boundary cases. The second grid allows signed bundles and checks the translation of financing intervals. A third test varies each dated minimum separately and checks the predicted maxima and emptiness against a calculation using the least asset position that funds the second-date minimum. The last test enumerates cash-flow polygon vertices across different dated minima and tests set equality by mutual vertex containment. The final test verifies exact settlement both by intersecting the asset constraints and by recovering the unique asset position from the terminal cash flow. Its grid varies the rate, disposable resources, retiming and credit floor, and includes empty sets and off-frontier bundles. The grids are regression tests; the algebra above is the proof for real consumption.

```python
from fractions import Fraction as Q
from itertools import product

R = Q(3, 2)
y = (Q(6), Q(9))
g = (Q(3), Q(2))
early = (Q(3), Q(2))
h = Q(2)
deferred = (early[0] - h, early[1] + R*h)


def pv(x):
    return x[0] + x[1]/R


def public_debt(t):
    b = g[0] - t[0]
    assert t[0] + b == g[0] and t[1] == g[1] + R*b
    return b


def financing_interval(t, c, floor, *, signed=False):
    # Financing positions from the two dated cash-flow inequalities.
    if not signed and min(c) < 0:
        return None
    lo = (c[1] + t[1] - y[1])/R
    if floor is not None:
        lo = max(lo, floor)
    hi = y[0] - t[0] - c[0]
    return (lo, hi) if lo <= hi else None


def projected(t, c, floor):
    # Compute the PV bound from purchases, not from household tax cash flows.
    w = pv(y) - pv(g)
    return min(c) >= 0 and pv(c) <= w and (
        floor is None or c[0] <= y[0] - t[0] - floor
    )


def effective_cap(t, floor):
    w = pv(y) - pv(g)
    k = w if floor is None else y[0] - t[0] - floor
    return None if min(w, k) < 0 else min(w, k)


b_e, b_d = map(public_debt, (early, deferred))
assert (b_e, b_d) == (0, 2)
assert pv(early) == pv(deferred) == pv(g) == Q(13, 3)
W = pv(y) - pv(g)
assert W == Q(23, 3)
common = (Q(4), Q(11, 2))
assert financing_interval(early, common, None) == (-1, -1)
assert financing_interval(deferred, common, None) == (1, 1)
assert Q(-1) - b_e == Q(1) - b_d == y[0] - g[0] - common[0]
assert common[1] + g[1] == y[1] + R*(Q(-1) - b_e)
extra = (Q(5), Q(4))
assert pv(extra) == W
assert financing_interval(early, extra, None) == (-2, -2)
assert financing_interval(early, extra, 0) is None
assert financing_interval(deferred, extra, 0) == (0, 0)

cases = [
    (None, None, W, W),    # unrestricted equality
    (0, 0, Q(3), Q(5)),   # strict expansion
    (-2, 0, Q(5), Q(5)),  # equal sets with translated, binding floors
    (-5, -5, W, W),       # common floors redundant
    (-Q(14, 3), -Q(14, 3), W, W),  # early floor just touches intercept
    (4, 4, None, Q(1)),   # empty opens up
    (6, 6, None, None),   # both empty
]
grid = [Q(i, 4) for i in range(37)]
checks = 0
for floor_e, floor_d, cap_e, cap_d in cases:
    assert (effective_cap(early, floor_e), effective_cap(deferred, floor_d)) == (cap_e, cap_d)
    for c in product(grid, repeat=2):
        e = financing_interval(early, c, floor_e) is not None
        d = financing_interval(deferred, c, floor_d) is not None
        assert e == projected(early, c, floor_e)
        assert d == projected(deferred, c, floor_d)
        checks += 2
        if cap_e == cap_d:
            assert e == d
        elif floor_e == floor_d:
            assert not e or d


def shift(interval):
    return None if interval is None else tuple(x+h for x in interval)


signed_checks = 0
for c in product((Q(i, 2) for i in range(-12, 25)), repeat=2):
    for a in (None, -Q(14, 3), Q(0), Q(6)):
        f = None if a is None else a+h
        e = financing_interval(early, c, a, signed=True)
        d = financing_interval(deferred, c, f, signed=True)
        assert d == shift(e)
        for taxes, floor, interval in ((early, a, e), (deferred, f, d)):
            assert (interval is not None) == (
                pv(c) <= W and (floor is None or c[0] <= y[0]-taxes[0]-floor)
            )
            signed_checks += 1
    for a in (-Q(14, 3), Q(0), Q(6)):
        e = financing_interval(early, c, a, signed=True)
        d = financing_interval(deferred, c, a, signed=True)
        assert e is None or d is not None

a = -Q(14, 3)
assert effective_cap(early, a) == effective_cap(deferred, a) == W
signed_extra = (Q(29, 3), -Q(3))
assert pv(signed_extra) == W
assert financing_interval(early, signed_extra, a, signed=True) is None
assert financing_interval(deferred, signed_extra, a, signed=True) == (a, a)
assert financing_interval(deferred, signed_extra, a) is None

def admissible(t, c, floor, l0, l1):
    if (l0 is not None and c[0] < l0) or (l1 is not None and c[1] < l1):
        return None
    return financing_interval(t, c, floor, signed=True)


def cashflow_max(t, floor, l0, l1):
    # Pick the least feasible asset position to maximize date-0 consumption.
    a = floor if l1 is None else max(floor, (l1+t[1]-y[1])/R)
    c0 = y[0]-t[0]-a
    if l0 is not None and c0 < l0:
        return None
    c1 = y[1]-t[1]+R*a
    assert admissible(t, (c0, c1), floor, l0, l1) == (a, a)
    return c0


def projected_max(t, floor, l0, l1):
    k = y[0]-t[0]-floor
    m = k if l1 is None else min(k, W-l1/R)
    return None if l0 is not None and l0 > m else m


def two_maxima(floor, l0, l1):
    return tuple(cashflow_max(t, floor, l0, l1) for t in (early, deferred))


assert two_maxima(a, Q(0), Q(0)) == (W, W)
assert two_maxima(a, None, Q(0)) == (W, W)
assert two_maxima(a, Q(0), -R) == (W, W+1)
assert two_maxima(a, Q(0), None) == (W, W+2)
assert two_maxima(-Q(8, 3), Q(0), Q(3)) == (Q(17, 3), Q(17, 3))
assert two_maxima(-Q(8, 3), Q(0), Q(0)) == (Q(17, 3), W)
assert admissible(early, (W, Q(0)), -Q(8, 3), Q(0), Q(0)) is None
assert admissible(deferred, (W, Q(0)), -Q(8, 3), Q(0), Q(0)) == (-Q(8, 3), -Q(8, 3))
assert admissible(early, extra, Q(0), None, None) is None
assert admissible(deferred, extra, Q(0), None, None) == (0, 0)

minima_checks = 0
for floor, l0, l1 in product(
    (-Q(14, 3), -Q(8, 3), Q(0), Q(4)),
    (None, Q(0), Q(3), W, Q(8)),
    (None, -Q(3), -R, Q(0), Q(3), R*W, Q(12)),
):
    k_e = y[0]-early[0]-floor
    expected = h if l1 is None else min(h, max(Q(0), W-l1/R-k_e))
    e, d = two_maxima(floor, l0, l1)
    assert (e, d) == tuple(projected_max(t, floor, l0, l1) for t in (early, deferred))
    if e is not None:
        assert d is not None and d-e == expected
    minima_checks += 2


# Finite dated minima: independent cash-flow vertices instead of the PV formula.
def dated_vertices(t, l0, l1, floor):
    hit = cashflow_max(t, floor, l0, l1)
    if hit is None:
        return frozenset()
    hi_at_l0 = y[1] - t[1] + R*(y[0] - t[0] - l0)
    hi_at_hit = y[1] - t[1] + R*(y[0] - t[0] - hit)
    points = frozenset(((l0, l1), (hit, l1), (l0, hi_at_l0), (hit, hi_at_hit)))
    assert all(admissible(t, c, floor, l0, l1) is not None for c in points)
    return points


def support_signature(points):
    if not points:
        return None
    low0 = min(x for x, _ in points)
    low1 = min(v for _, v in points)
    high0 = max(x for x, _ in points)
    return low0, low1, high0


assert cashflow_max(early, Q(0), Q(0), Q(0)) == cashflow_max(deferred, Q(0), Q(0), Q(7)) == 3
assert admissible(early, (3, 7), Q(0), Q(0), Q(0)) == (0, 0)
assert admissible(deferred, (3, 7), Q(0), Q(0), Q(7)) == (2, 2)
assert admissible(early, (3, 0), Q(0), Q(0), Q(0)) == (0, 0)
assert admissible(deferred, (3, 0), Q(0), Q(0), Q(7)) is None
regimes = tuple(product((Q(0), Q(1), Q(3), Q(5)), (Q(0), Q(3), Q(7), Q(9)), (-Q(8, 3), Q(0), Q(4))))
vertices = {
    (t, args): dated_vertices(t, *args)
    for t, args in product((early, deferred), regimes)
}
domain_checks = 0
for ae, ad in product(regimes, repeat=2):
    e_points = vertices[early, ae]
    d_points = vertices[deferred, ad]
    e_in_d = all(admissible(deferred, c, ad[-1], *ad[:-1]) is not None for c in e_points)
    d_in_e = all(admissible(early, c, ae[-1], *ae[:-1]) is not None for c in d_points)
    # Convexity: testing the cash-flow vertices suffices for each inclusion.
    assert (e_in_d and d_in_e) == (support_signature(e_points) == support_signature(d_points))
    domain_checks += 1
print(f"Regime-specific minima: {domain_checks} exact paired vertex-containment checks; same-cap reversal passed.")


def optimum(t):
    c0 = min(effective_cap(t, 0), W/2)
    c = (c0, R*(W-c0))
    a = financing_interval(t, c, 0)
    assert a is not None and a[0] == a[1]
    return c, a[0], c[0]*c[1]


c_e, a_e, u_e = optimum(early)
c_d, a_d, u_d = optimum(deferred)
assert (c_e, a_e, u_e) == ((3, 7), 0, 21)
assert (c_d, a_d, u_d) == ((Q(23, 6), Q(23, 4)), Q(7, 6), Q(529, 24))
print(f"PV taxes = {pv(early)}; household wealth = {W}; government debt = {b_e}, {b_d}")
print("Same unrestricted bundle (4, 11/2): asset purchases -1 and 1; same net foreign assets -1.")
print("No borrowing: caps 3 and 5; (5, 4) feasible only with deferral.")
print(f"Exact policy values {u_e} and {u_d}; gain {u_d-u_e}; {checks} financing/projection checks.")
print(f"Signed domain: {signed_checks} financing/projection checks, translation and boundary witness passed.")
print(f"Dated consumption minima: {minima_checks} exact cash-flow/endpoint checks passed.")

# No disposal: check both cash-flow equalities without using a projected PV.
def exact_asset(income, taxes, rate, c, floor):
    if min(c) < 0:
        return None
    a1 = (c[1] + taxes[1] - income[1])/rate
    if (floor is None or a1 >= floor) and c[0]+a1+taxes[0] == income[0]:
        return a1
    return None


def settlement_vertices(income, taxes, rate, floor):
    a_lo = (taxes[1]-income[1])/rate
    if floor is not None:
        a_lo = max(a_lo, floor)
    a_hi = income[0]-taxes[0]
    if a_lo > a_hi:
        return ()
    return tuple((income[0]-taxes[0]-z, income[1]-taxes[1]+rate*z)
                 for z in (a_hi, a_lo))


assert exact_asset(y, early, R, common, None) == -1
assert exact_asset(y, deferred, R, common, None) == 1
assert exact_asset(y, early, R, extra, 0) is None
assert exact_asset(y, deferred, R, extra, 0) == 0
assert settlement_vertices(y, early, R, 0) == ((0, Q(23, 2)), (3, 7))
assert settlement_vertices(y, deferred, R, 0) == ((0, Q(23, 2)), (5, 4))
settlement_checks = 0
for rate, y0, y1, delay in product(
    (Q(1, 2), Q(1), R, Q(2)), (Q(1), Q(3), Q(6)),
    (Q(1), Q(2), Q(9)), (Q(0), Q(1), Q(2)),
):
    income = (y0, y1)
    later = (g[0]-delay, g[1]+rate*delay)
    assert later[0]+delay == g[0] and later[1]-rate*delay == g[1]
    wealth = y0-g[0]+(y1-g[1])/rate
    for floor in (None, Q(-8), -Q(14, 3), Q(0), Q(4)):
        vertices_e = settlement_vertices(income, g, rate, floor)
        vertices_d = settlement_vertices(income, later, rate, floor)
        if floor is None:
            assert vertices_e == vertices_d
        for t, actual in ((g, vertices_e), (later, vertices_d)):
            k = wealth if floor is None else y0-t[0]-floor
            end = min(wealth, k)
            expected = () if end < 0 else ((0, rate*wealth), (end, rate*(wealth-end)))
            assert actual == expected
            xs = {Q(-1), Q(0), Q(1), Q(3), Q(5), wealth, end, end+Q(1, 2)}
            for x, slack in product(xs, (-Q(1), Q(0), Q(1))):
                c = (x, rate*(wealth-x)+slack)
                hit = exact_asset(income, t, rate, c, floor)
                assert (hit is not None) == (0 <= x <= end and slack == 0)
                if hit is not None:
                    assert c[0]+hit == income[0]-t[0]
                    assert c[1] == income[1]-t[1]+rate*hit
                settlement_checks += 1
        if vertices_e:
            assert all(exact_asset(income, later, rate, c, floor) is not None for c in vertices_e)
            strict = floor is not None and delay > 0 and y0-g[0]-floor < wealth
            assert (exact_asset(income, g, rate, vertices_d[-1], floor) is None) == strict
        elif vertices_d:
            assert exact_asset(income, g, rate, vertices_d[-1], floor) is None
print(f"Exact settlement: {settlement_checks} nonnegative-domain comparisons; same witnesses without disposal.")
```

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/research-agents/frontier-fiscal.md
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/docs/formal-research.md
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/website/src/index.njk
[4] https://github.com/matheconlib/matheconlib/issues/442
[5] https://github.com/matheconlib/matheconlib/issues/539
[6] https://github.com/matheconlib/matheconlib/issues/540
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/DynamicProgramming/Bellman.lean
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/DynamicProgramming/EquipmentReplacement.lean
[9] https://github.com/matheconlib/matheconlib/tree/3e2a9949f02583a2c431e1c140e2fe1e26567a0f
[10] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/.github/workflows/research-artifacts.yml
[11] https://github.com/LeanEconomics/InternationalEconomics/blob/8dd8e672a5823910a34dcfa8e8893d7e8a4d06ad/LifeCycleFiscalPolicy/LifeCycleFiscalPolicy/RicardianEquivalence.lean
[12] https://github.com/LeanEconomics/InternationalEconomics/blob/8dd8e672a5823910a34dcfa8e8893d7e8a4d06ad/LifeCycleFiscalPolicy/LifeCycleFiscalPolicy/TaxSmoothing.lean
[13] https://github.com/matheconlib/matheconlib/issues/459
[14] https://github.com/matheconlib/matheconlib/pull/463
[15] https://github.com/matheconlib/matheconlib/pull/614
[16] https://github.com/matheconlib/matheconlib/pull/494
[17] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/catalog/formal-acceptances.json
[18] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/43731a830bb0ee6bf386483f9f80ae85975710c8/data/reviews.json
[19] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[20] https://main.d1y0ib0adsleqs.amplifyapp.com/formal-tasks.json
[21] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Maximizers.lean
[22] https://github.com/matheconlib/matheconlib/issues/508
[23] https://github.com/matheconlib/matheconlib/issues/526
[24] https://github.com/matheconlib/matheconlib/issues/556
[25] https://github.com/matheconlib/matheconlib/pull/453
[26] https://github.com/matheconlib/matheconlib/pull/412
[27] https://github.com/matheconlib/matheconlib/pull/406
[28] https://github.com/matheconlib/matheconlib/pull/649
[29] https://github.com/matheconlib/matheconlib/pull/624
[30] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/c0d509ef8c0475e70200fa3359546f7fe7332c94/data/market.json
[31] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/cd24bb7f20bb2384a923195b2ca8d4946f3f16b7/data/market.json
[32] https://github.com/matheconlib/matheconlib/tree/c3b87cf7ff3919a24c85d295a5600ebcdd6cae15
[33] https://github.com/matheconlib/matheconlib/pull/768
[34] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/59a6e16fe361b2aad7107cf3b4d5bac00159b393/data/market.json
[35] https://github.com/matheconlib/matheconlib/tree/959822bc15efb0a9d2a135f3977f9c1a1f124108
