import Lab.Targets

/-!
# Reducing the contrast error bound

The two children of MEL-008 use disjoint pairs of hypotheses. Neither bound
alone establishes the parent. The checked closure combines the two proofs.
-/

namespace Lab.Reductions

/-- MEL-801. Lower side of the treatment contrast bound. -/
def mel801 : Prop :=
  ∀ (t c tHat cHat ε : ℝ),
    t - ε ≤ tHat → cHat ≤ c + ε → (t - c) - 2 * ε ≤ tHat - cHat

/-- MEL-802. Upper side of the treatment contrast bound. -/
def mel802 : Prop :=
  ∀ (t c tHat cHat ε : ℝ),
    tHat ≤ t + ε → c - ε ≤ cHat → tHat - cHat ≤ (t - c) + 2 * ε

/-- RED-001. Combine both one-sided bounds to recover the full target. -/
theorem mel008FromBounds (lower : mel801) (upper : mel802) : Lab.Targets.mel008 := by
  intro t c tHat cHat ε htLower htUpper hcLower hcUpper
  exact ⟨lower t c tHat cHat ε htLower hcUpper, upper t c tHat cHat ε htUpper hcLower⟩

end Lab.Reductions
