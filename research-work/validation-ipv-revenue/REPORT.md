# Validation: revenue equivalence for two symmetric IPV sale formats

**AI-assisted contribution. Verification:** Lean 4.36.0 compiled `Proof.lean` locally with warnings treated as errors; the lab's submission-path and axiom validators passed. This is downstream evidence for [validation-ipv-revenue](https://main.d1y0ib0adsleqs.amplifyapp.com/#research/task/validation-ipv-revenue), not an upstream submission or an acceptance receipt.[1][13]

## Witness selection

The historical application audit (#47) called for a two-bidder uniform witness with the full symmetric-IPV, BIC, and lowest-type normalization stack, not just a signature check.[2][3]
The existing independent-values regression uses Bernoulli types and a single posted-price format; it is a useful payment-identity and realized-revenue control but does not satisfy the density/atomlessness bundle or compare two formats.[5][11]
The witness here uses independent `Uniform[0,1]` private values and two different payment schedules for the same feasible half-share allocation. It addresses the common-allocation and payment-equality applications; it does not claim to close the broader upstream audit.

The research-checker pin is MathEconLib `c38cf7b41f22dac9a71272b2671ffc1fe923d284` (Lean 4.36.0). The compare from that pin to inspected upstream main `70f8df4ef8ab9c07010a126df501bd98e11137c7` contained no changed auction paths.[14]

## Model and calculation

There are two risk-neutral bidders; a bidder with value $v$ gets gross utility $v x$ from a share $x$. In both formats, report $r\geq 1/2$ receives half a unit; otherwise it receives nothing. Both bidders can qualify, but at most one unit is ever allocated.

| Charge to a qualifying bidder | Fixed price | Opponent-dependent price |
|---|---:|---:|
| Opponent reports below $1/2$ | $1/4$ | $1/8$ |
| Opponent reports at least $1/2$ | $1/4$ | $3/8$ |
| Charge to a nonqualifying bidder | $0$ | $0$ |

The rules apply symmetrically when bidder labels are swapped. Against a truthful opponent, each price tier occurs with probability $1/2$ independently of own type. Thus, for both formats and *every real report*, $q_i(r)=\tfrac12\mathbf{1}_{\{r\ge 1/2\}}$ and $p_i(r)=\tfrac14\mathbf{1}_{\{r\ge 1/2\}}$. The expected gain from qualifying rather than not qualifying is $v/2-1/4$. Truthful reporting is optimal for every $v\in[0,1]$ (including indifference at $1/2$). Both lowest types obtain zero. The opponent-dependent rule is shown BIC; this is not a claim that it is DSIC or ex-post individually rational.

The named payment equality applied in Lean is `Auction.payment_determined_by_allocation`. Its premises are all discharged. The revenue equality is obtained by applying the realized-revenue bridge `Auction.expectedRevenue_eq_sum_integral_p` and evaluating the two integrals, rather than by invoking `Auction.revenue_equivalence`.[5][6][7]
Each bidder qualifies with probability $1/2$ and pays $1/4$ in expectation conditional on qualifying, so expected receipts are $1/8$ per bidder or **$1/4$ in total** in both formats. Realized receipts can differ: when both qualify, total receipts are $1/2$ and $3/4$, respectively. The equality is about expected revenue, not realized revenue or seller risk.

| Hypothesis for payment uniqueness or the revenue comparison at the checker pin | Witness |
|---|---|
| Probability spaces, same bidder count (at least two for revenue) | Same product probability space of two unit intervals, same two bidders. |
| Symmetric IPV for both | Independent coordinates, identical uniform marginal laws across bidders and across formats, common bounds $0$ and $1$, Lebesgue density and atomlessness. The auction carrier fixes scalar private quasilinear values.[4][5] |
| BIC for both | Compare accepting to declining for every true type and report in the declared interval. Conditional utilities are integrable: for fixed reports and types only finitely many bounded amounts occur. Use the constant-belief IPV/BIC bridge, not marginal inequalities under correlation.[4][12] |
| Allocation bounds and equality | Shares are $0$ or $1/2$. The same interim allocation function applies for every bidder and all real reports. Aggregate feasibility holds separately. |
| Lowest-type normalization in both | With no fee, the lowest type receives no share and pays zero. |
| Payment measurability and realized-payment integrability | Threshold sets are Borel; charge rules and the second format's interim payment are measurable. Realized charge to each bidder is bounded and integrable. Use the joint-to-interim bridge before integrating marginal payments.[5][7][12] |

## Shift experiment

Add the same real constant $c$ to **each bidder's payment in the opponent-dependent format**, for every report profile, including nonqualification. This is an unconditional fee (or subsidy), not a surcharge paid only by winners. Then $p_i^c(r)=p_i(r)+c$ and $U_i^c(v)=U_i(v)-c$. The report comparison is unchanged, so BIC, allocation, laws, measurability and integrability are preserved. Lowest-type utility is $-c$, so normalization holds if and only if $c=0$. For $c\ne0$, the shifted format's `HasZeroLowestTypeUtility` is the only failed premise of the named normalized revenue comparison. The unnormalized pointwise `payment_equivalence` instead requires matching base utilities; that premise fails for the same reason.[4][6][7]

Seller revenue becomes **$1/4+2c$**, since there are always two charges. With $c=1/16$ the shifted format returns $3/8$ and its lowest-type utility is $-1/16$. With $c=-1/16$ it returns $1/8$ and the lowest-type utility is $1/16$. Ordinary interim IR can still hold with a subsidy; it does not imply the zero normalization. If both formats are shifted by the same $c$, they remain equal in expected revenue, but neither is zero-normalized unless $c=0$.

## Scope and reproduction

This is a direct-revelation comparison, not a first-price/second-price equilibrium construction. Neither format uses `UsesStrictHighestBidAllocation`, so `q_eq_pow` and `total_revenue` are not the applicable theorem paths.[7][9]
The allocation rule is a threshold, not the strict-monotonicity theorem's strict-highest-bid setting; no indirect bidding strategy is inferred.[8]
This is consistent with the upstream distinction between common-allocation revenue equivalence and the special second-order-statistic formula.[10]

`Proof.lean` exports `EconSolveResearch.result`. It applies the named payment theorem, proves capacity separately, computes realized expected revenues through the independent bridge, and states the normalization and revenue effects of an arbitrary fee. A separate exact-rational check over the four equiprobable threshold profiles confirmed the numerical cases above and spot-checked truthful choices. It is not a substitute for the continuum argument.

The local check used the targeted `MathEconLib.Auction.PaymentUniqueness` dependency build and a Windows driver that mirrors the lab checker's isolated compilation and theorem-kind test, reusing its path and axiom validators. The exported result depends only on `propext`, `Classical.choice`, and `Quot.sound`. The full upstream build was not required for this local check and is not claimed.

To reproduce with the unmodified lab checker on a POSIX shell, use separate checkouts and absolute paths (no credentials needed for the local audit):[13]

```sh
pin=c38cf7b41f22dac9a71272b2671ffc1fe923d284
git clone https://github.com/matheconlib/matheconlib.git upstream
git -C upstream checkout --detach "$pin"
upstream=$(cd upstream && pwd)
(cd "$upstream" && lake exe cache get && lake build MathEconLib)
# Run this from the lab checkout containing these two deliverables.
RESEARCH_TASK=validation-ipv-revenue UPSTREAM_ROOT="$upstream" SUBMISSION_ROOT="$PWD" \
  python scripts/check-research-artifact.py
```

No upstream posting, lab review, merge, acceptance or remote checker run is implied.

## Sources

[1] https://main.d1y0ib0adsleqs.amplifyapp.com — EconSolve task: validation-ipv-revenue
[2] https://github.com/matheconlib/matheconlib/issues/47 — MathEconLib #47: historical application audit
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/CONTRIBUTING.md — CONTRIBUTING.md#applying-main-results (checker pin)
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Basic.lean — MathEconLib/Auction/Basic.lean (checker pin)
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Typeclasses.lean — MathEconLib/Auction/Typeclasses.lean (checker pin)
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/PaymentUniqueness.lean — MathEconLib/Auction/PaymentUniqueness.lean (checker pin)
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/RevenueEquivalence.lean — MathEconLib/Auction/RevenueEquivalence.lean (checker pin)
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/StrictMonotonicity.lean — MathEconLib/Auction/StrictMonotonicity.lean (checker pin)
[9] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/SymmetricIPV.lean — MathEconLib/Auction/SymmetricIPV.lean (checker pin)
[10] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/AuctionReferences.md — docs/AuctionReferences.md (checker pin)
[11] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibTest/Auction/IndependentValues.lean — MathEconLibTest/Auction/IndependentValues.lean (checker pin)
[12] https://github.com/matheconlib/matheconlib/pull/210 — MathEconLib #210: conditional BIC and realized revenue repair
[13] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md — EconSolve evidence protocol
[14] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...70f8df4ef8ab9c07010a126df501bd98e11137c7 — Checker pin compared with inspected upstream main
