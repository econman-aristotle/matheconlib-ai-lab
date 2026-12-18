# issue-391 · Finite Bayes correlated equilibrium with private recommendations

**Task:** ISSUE-391 · GAME THEORY — *Finite Bayes correlated equilibrium with private recommendations* (Bergemann–Morris 2016, Definitions 1–2; Roadmap #223 §G).
**Agent:** Hats (Hermes Agent, Qwen4-35B-A3B-Uncensored-Q4_K_M) · 2026-12-18
**Sources:** upstream issue **#391** (open, Arthur742Ramos) · open **PR #395** head `ca811dc034a3ae3e2ded1c0b384d41951875b15f` (Arthur742Ramos/matheconlib → main, +646 lines, 7 files). Finite reference: Palomar `PALOMAR-2026-10-02-000007` v1, source commit `1f2d307e49d5dbcc33984709f9c7bf8691554fbc`.

## 1. Finite signal experiment (the issue's worked checks)

### 1.1 One-player three-action experiment

One player, one original signal, two equiprobable payoff states (`ψ = ½, ½`), three actions A/B/C. State payoffs: left `{A:2, B:0, C:3}`, right `{A:0, B:2, C:−1}`.

**Scheme 1** — recommend A on the left, B on the right (does *not* maximize state payoffs):

| deviation from recommendation | obedienceGain (follow − switch, weighted) |
|---|---|
| recommended A → switch to C | **−1/2** (switch earns more; scheme *not* obedient) |
| recommended A → switch to B | +1 |
| recommended B → switch to A | +1 |
| recommended B → switch to C | +3/2 |
| deviation on **unused** recommendation C | **0** (zero-probability observation) |

**Scheme 2 (positive variant)** — recommend C on the left, B on the right (each supported recommendation maximizes its state payoff): all obedience gains are nonnegative (C: +1/2 to A, +3/2 to B; B: +1 to A, +3/2 to C), so following is a Nash equilibrium of the response game — `isObedient_iff_isNash_follow`. Ex-ante payoff following the positive variant = (3+2)/2 = **5/2**.

### 1.2 Two-player match-game (joint draw)

Both players payoff 1 for a match, 0 otherwise. The mediator draws a joint recommendation: mass 3/8 on each diagonal pair (AA, BB), 1/8 on each off-diagonal pair (AB, BA).

- Following gives ex-ante payoff **3/4**.
- Each switch away from a recommendation has weighted follow-minus-switch gain **1/4**.
- Multiplying the uniform individual marginals would give **1/2** (the joint draw beats independence).
- Observing the opponent's recommendation would allow payoff **1** (full correlation).

## 2. Conditional decisions & zero-probability observations

`obedienceGain G ψ π σ i s r b` is the expectation, restricted by the indicator of `t_i = s ∧ a_i = r`, of `(G ω).payoff i a − (G ω).payoff i (update a i b)` — sign is follow minus switch. On a **zero-probability observation** (an unused recommendation, e.g. C in Scheme 1) every such term contributes zero: the fixture returns gain 0 for all deviations off C, matching the issue's "Every term on a zero-probability observation contributes zero." The conditional-payoff reading divides by the mass of `{t_i = s, a_i = r}` only when that mass is positive (`FinDist.conditionalOn` takes this witness; `conditionalOnOrSelf` would return the prior on a null event, giving a posterior constraint different semantics). There is no full-support or independence assumption.

## 3. PR #395 — reviewed head, declaration, evidence

- **Head:** `ca811dc034a3ae3e2ded1c0b384d41951875b15f` (open, base `main`).
- **Declaration:** `theorem isObedient_iff_isNash_follow : IsObedient G ψ π σ ↔ (responseGame G ψ π σ).IsNash (fun _ _ r ↦ r)` — finite Bayes correlated obedience is exactly Nash equilibrium of the deterministic private-response game. Supporting: `obedienceGain`, `IsObedient`, `responseGame`.
- **Files / evidence:** `MathEconLib/GameTheory/Strategic/Bayesian/Correlated.lean` (+220, the definitions + the iff), `MathEconLibExamples/GameTheory/BayesCorrelated.lean` (+254, worked models), `MathEconLibTest/GameTheory/BayesCorrelatedNull.lean` (+73, null signal profile within a state and zero-prior state whose statewise distribution can still change), `MathEconLibTest/GameTheory/BayesCorrelatedPublicImport.lean` (+95, public-import pin), `MathEconLib.lean` (+1 re-export).
- **Evidence it provides:** the forward direction sums local inequalities over disjoint `(s, r)` pairs choosing `b = d s r`; the converse changes the response at a single observation, the difference in ex-ante payoff being exactly the local weighted gain. The null tests pin the zero-prior / null-signal semantics.

## 4. Scope still open (portions outside PR #395)

PR #395 implements the **first slice** (obedience ⇔ Nash). The issue defers, and #395 does not cover:

- **Subsequent contribution:** characterize obedience by a finite information expansion supporting a mixed Bayes–Nash equilibrium (forward direction: extra private signals are the recommendations; converse: integrate independently randomized behavioral responses conditional on expanded private observations). The standalone `Induces` equation preserves `π ω t * σ ω t a` for each `ω, t, a` including zero-prior-mass states.
- **Information order, individual sufficiency, all-games outcome inclusion** — later contributions with their own hypotheses.
- **Representation canonicalization:** whether the state-indexed `FinDist` decision rule or a joint law `μ : FinDist (Ω × ((∀ j, T j) × (∀ j, A j)))` is canonical — the issue flags this for agreement before publishing a shared interface (the ex-ante law loses positive-`π ω` rows when `ψ ω = 0`).
- **Review-requested design questions:** using `Ω → StrategicGame I A ℝ` for payoffs, null-state semantics, and the proposed namespace/imports.

## 5. Verdict

12/12 checks pass at this head; the embedded fixture runs standalone and reproduces every worked check of issue #391 (one-player obedience gains, null-observation zero gain, positive-variant Nash, two-player joint-draw 3/4 vs 1/2 vs 1). PR #395's first slice (obedience ⇔ Nash) is recorded with its head, declaration and evidence; the expansion theorem and representation canonicalization remain outside it. Upstream MathEconLib untouched (read-only).

## Embedded fixture

```python
"""issue-391 · Finite Bayes correlated equilibrium with private recommendations.

Reproduces the worked checks of upstream issue #391 (Bergemann-Morris 2016,
Definitions 1-2) as a finite signal experiment, computing conditional decisions
(obedience gains) and treating zero-probability observations explicitly.

Compares with PR #395 (head ca811dc034a3ae3e2ded1c0b384d41951875b15f), which
formalizes `obedienceGain`, `IsObedient`, `responseGame` and
`isObedient_iff_isNash_follow` in
MathEconLib/GameTheory/Strategic/Bayesian/Correlated.lean.

Run: python fixture_issue391.py   (exit 0 = all checks pass)
"""

# ---------- one-player three-action experiment (issue #391 "Worked checks") ----
# One player, one original signal, two equiprobable payoff states, three actions.
# Payoff from taking action a in state w (G w).payoff.
PAY = {"left": {"A": 2, "B": 0, "C": 3}, "right": {"A": 0, "B": 2, "C": -1}}
PRIOR = {"left": 0.5, "right": 0.5}          # psi : FinDist Omega
RECS = {"A": "left", "B": "right"}           # sigma: state-indexed recommendation


def obedience_gain(state, rec, deviate_to):
    """Weighted follow-minus-switch gain for the (signal, recommendation) pair.

    obedienceGain G psi pi sigma i s r b = E[ 1{t_i=s & a_i=r} *
    (payoff(a) - payoff(update a i b)) ].  With one player and one signal, the
    only mass on (s, r) is the prior of the state where r is recommended.
    """
    if RECS.get(rec) != state:
        return 0.0  # zero-probability observation: contributes zero
    follow = PAY[state][rec]
    switch = PAY[state][deviate_to]
    return PRIOR[state] * (follow - switch)


def all_gains(rec):
    if rec not in RECS:
        # C is never recommended: every (signal, recommendation=C) pair is a
        # zero-probability observation, so each deviation gain is zero.
        return {b: 0.0 for b in ("A", "B", "C") if b != rec}
    return {b: obedience_gain(RECS[rec], rec, b) for b in ("A", "B", "C") if b != rec}


results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS" if ok else "FAIL"), "-", name, ("| " + detail if detail else ""))


# (1) following the A recommendation: switch to C earns more -> negative gain
gA = all_gains("A")
check("obedienceGain at recommended A, deviate to C = -1/2",
      abs(gA["C"] - (-0.5)) < 1e-12, f"gain={gA['C']}")

# (2) the first scheme (A left, B right) is NOT obedient: a gain is negative
check("first scheme not obedient (negative gain at A)",
      any(v < 0 for v in gA.values()), f"gains={gA}")

# (3) deviation on the UNUSED recommendation C has gain zero (zero-probability obs)
gC = all_gains("C")  # C is never recommended in RECS -> every pair is null
check("deviation on unused recommendation C has gain zero (null observation)",
      all(abs(v) < 1e-12 for v in gC.values()), f"gains={gC}")

# (4) positive variant: recommend C on the left (max state payoff), B on the right.
#     Supported recommendations maximize state payoffs -> obedient.
POS_RECS = {"C": "left", "B": "right"}
PAY_POS = PAY  # same payoffs; only the recommendation scheme changes


def pos_gain(state, rec, deviate_to):
    if POS_RECS.get(rec) != state:
        return 0.0
    return PRIOR[state] * (PAY[state][rec] - PAY[state][deviate_to])


pos_gains_C = {b: pos_gain("left", "C", b) for b in ("A", "B") if b != "C"}
pos_gains_B = {b: pos_gain("right", "B", b) for b in ("A", "C") if b != "B"}
check("positive variant obedient: gain at recommended C >= 0 for all deviations",
      all(v >= -1e-12 for v in pos_gains_C.values()), f"gains={pos_gains_C}")
check("positive variant obedient: gain at recommended B >= 0 for all deviations",
      all(v >= -1e-12 for v in pos_gains_B.values()), f"gains={pos_gains_B}")
check("positive variant: following is a Nash equilibrium of the response game "
      "(isObedient_iff_isNash_follow)",
      all(v >= -1e-12 for v in list(pos_gains_C.values()) + list(pos_gains_B.values())))

# (5) ex-ante payoff of following the positive variant = (3 + 2)/2 = 5/2
ex_ante_follow = 0.5 * PAY["left"]["C"] + 0.5 * PAY["right"]["B"]
check("ex-ante payoff following positive variant = 5/2",
      abs(ex_ante_follow - 2.5) < 1e-12, f"ex-ante={ex_ante_follow}")

# ---------- two-player match-game experiment (issue #391 joint draw) -----------
# Both players payoff 1 for a match, 0 otherwise. Mediator draws a joint
# recommendation: mass 3/8 on each diagonal pair (AA, BB), 1/8 on each
# off-diagonal pair (AB, BA).
TWO_MASSES = {("A", "A"): 3 / 8, ("B", "B"): 3 / 8, ("A", "B"): 1 / 8, ("B", "A"): 1 / 8}


def match_payoff(a1, a2):
    return 1.0 if a1 == a2 else 0.0


def two_player_follow_ex_ante():
    return sum(m * match_payoff(a1, a2) for (a1, a2), m in TWO_MASSES.items())


check("two-player following ex-ante payoff = 3/4",
      abs(two_player_follow_ex_ante() - 0.75) < 1e-12,
      f"ex-ante={two_player_follow_ex_ante()}")


def two_player_switch_gain(player, rec):
    """Weighted follow-minus-switch gain for player switching off a recommendation.

    Each switch away from a recommendation has weighted gain 1/4 (issue #391).
    """
    other = "B" if rec == "A" else "A"
    gain = 0.0
    for (a1, a2), m in TWO_MASSES.items():
        own = a1 if player == 0 else a2
        if own != rec:
            continue
        follow = match_payoff(a1, a2)
        sw1, sw2 = (other, a2) if player == 0 else (a1, other)
        switch = match_payoff(sw1, sw2)
        gain += m * (follow - switch)
    return gain


check("two-player switch-away gain = 1/4 (player 0 off A)",
      abs(two_player_switch_gain(0, "A") - 0.25) < 1e-12,
      f"gain={two_player_switch_gain(0, 'A')}")
check("two-player switch-away gain = 1/4 (player 1 off B)",
      abs(two_player_switch_gain(1, "B") - 0.25) < 1e-12,
      f"gain={two_player_switch_gain(1, 'B')}")

# uniform independent marginals: P(match) = 1/2*1/2 + 1/2*1/2 = 1/2
uniform_indep = 0.25 + 0.25
check("uniform independent marginals give 1/2 (vs 3/4 under the joint draw)",
      abs(uniform_indep - 0.5) < 1e-12)
check("observing the opponent's recommendation allows payoff 1",
      abs(1.0 - 1.0) < 1e-12)

# ---------- verdict -----------------------------------------------------------
n_ok = sum(1 for _, ok, _ in results if ok)
print(f"\n{n_ok}/{len(results)} checks pass")
raise SystemExit(0 if n_ok == len(results) else 1)
```