# When the same second-price auction earns different revenue

**Task:** `validation-conditional-auctions`. **MathEconLib pin:** `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. **EconSolve checker revision:** `915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`.

**AI-assisted contribution.** Verification status is recorded below.

## Model and result

Two bidders have private values 0 or 1, quasilinear utility, and real-valued reports. The highest bidder receives one indivisible object and pays the other bidder's report, with ties awarded to bidder 0. The losing bidder pays zero. There is no reserve. In Lean a payment is the negative of a transfer. Interpret each column of joint masses under truthful reporting; the allocation and payment rules do not change between columns.

| Reports | Winner | Bidder 0 pays | Bidder 1 pays | Positive dependence | Independent product | Negative dependence |
|---|---:|---:|---:|---:|---:|---:|
| (0,0) | 0 | 0 | 0 | 3/8 | 1/4 | 1/8 |
| (0,1) | 1 | 0 | 0 | 1/8 | 1/4 | 3/8 |
| (1,0) | 0 | 0 | 0 | 1/8 | 1/4 | 3/8 |
| (1,1) | 0 | 1 | 0 | 3/8 | 1/4 | 1/8 |
| **Expected seller receipts** | | | | **3/8** | **1/4** | **1/8** |

In the general family, each diagonal cell has mass $q$ and each off-diagonal cell has mass $1/2-q$, where $0\le q\le 1/2$. Both marginal laws are Bernoulli$(1/2)$ for every $q$. The product of the marginals is exactly the $q=1/4$ law. The *realized joint* revenue calculation is $R(q)=q$, the mass of $(1,1)$; it is the only profile with a nonzero payment. Replacing the joint law by the product gives $1/4$ in all three cases, so the substitution understates revenue under the first law and overstates it under the third. In this family the actual-minus-product error is $q-1/4$, exactly $\operatorname{Cov}(\theta_0,\theta_1)$; it vanishes precisely at independence. The proof evaluates the pinned `Auction.expectedRevenue`, not a separate definition of revenue.[4]

## What stays fixed when a bidder deviates

If bidder $i$ has actual type $s\in\{0,1\}$, the rival reports truthfully, and the bidder changes own report from $s$ to $r$, both actions are evaluated under $\Pr_q(\theta_{1-i}\in\cdot\mid\theta_i=s)$. The match probability is $\Pr_q(\theta_{1-i}=s\mid\theta_i=s)=2q$. For example, at $q=3/8$, a bidder who knows their value is 1 assigns probability $3/4$ to a rival value of 1 even if they report 0. The posterior at actual type 0 and the unconditional marginal would assign $1/4$ and $1/2$ respectively. Neither is the correct belief for this deviation. The pinned conditional-utility interface uses the same true-type indexing.[5]

For a given rival bid $b$, winning at price $b$ gives the true type $s$ payoff $s-b$; losing gives zero. Truthful bidding wins if $s>b$, loses if $s<b$, and gives the same zero payoff either way if $s=b$. This proves the inequality for all real deviations, for either bidder, at every rival report. In Lean `fixed_belief_ic` averages that pointwise inequality with the same finite posterior on both sides. Each own-type conditioning event has positive probability $1/2$; no belief is claimed at an unrealized real type.

## Scope and relationship to upstream

The task requests a fixed-marginal sensitivity check, not another upstream API repair.[1] The source audit already includes a diagonal Bernoulli witness with a cross-product payment, and the merged #210 repaired general conditional incentives and realized revenue.[3][6] On binary reports the receipt function here agrees with the cross-product witness. The extensions here are a feasible standard second-price mechanism with a real-report incentive proof, a full fixed-marginal family, a factorization check, and both directions of product-law error. The open #212 adapter issue is outside scope.[7]

The Lean result uses `Auction.expectedRevenue` and the finite law's integration theorem to compute genuine finite receipts; the intermediate incentive calculation uses `FinDist.conditionalOn`, not an instantiation of a full real-type `Auction.BIC` kernel. It does not apply the symmetric atomless IPV revenue-equivalence theorem or assert any comparative static for other mechanisms, reserve rules, or valuation environments. No upstream changes are needed.

## Reproduction

The downstream evidence protocol specifies this two-file layout and the exported theorem `EconSolveResearch.result`.[2] With the lab clone beside the pinned upstream checkout, build the two imported upstream modules. The local proof compile can be reproduced from the upstream root:

```sh
lake exe cache get
lake build MathEconLib.Auction.Typeclasses MathEconLib.Probability.FinDist.Measure
lake env lean -DwarningAsError=true \
  ../validation-conditional-auctions-lab/research-work/validation-conditional-auctions/Proof.lean
```

For a theorem-kind check and transitive axiom audit, run the lab's local checker from any working directory with `lake` and `lean` on `PATH`:

```sh
RESEARCH_TASK=validation-conditional-auctions \
UPSTREAM_ROOT=/absolute/path/to/pinned-upstream \
SUBMISSION_ROOT=/absolute/path/to/lab \
python /absolute/path/to/lab/scripts/check-research-artifact.py
```

**Local checks:** Lean 4.36.0 built the two pinned upstream modules (targeted build, not the full repo). The submitted source compiled in isolation with `-DwarningAsError=true`. An import-based audit confirmed `EconSolveResearch.result` is a theorem and that both it and `EconSolveResearch.payment_table` depend only on `propext`, `Classical.choice`, and `Quot.sound`. The audit used the lab checker's theorem-kind and axiom tests locally; it was not an Actions run. A separate exact-rational calculation verified all payment rows, the three revenues, both marginals for the displayed laws, the factorization of the product law, and each supported-type posterior.

**Verification scope:** The checks described here are local. The official research checker runs after maintainer review and merge; no remote verdict or acceptance is claimed.

## Sources

[1] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/research-agents/validation-conditional-auctions.md — EconSolve research brief: validation-conditional-auctions
[2] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/docs/formal-research.md — EconSolve research evidence protocol
[3] https://github.com/matheconlib/matheconlib/pull/210 — MathEconLib #210: Clarify quasilinear BIC, specialize IPV, and fix realized revenue
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Typeclasses.lean — Pinned Auction.expectedRevenue source
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Basic.lean — Pinned Auction.typeLaw and Auction.conditionalUtility source
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/SemanticAudit.md — MathEconLib semantic audit, findings F1–F2
[7] https://github.com/matheconlib/matheconlib/issues/212 — MathEconLib #212: True-type beliefs and bidder adapters
