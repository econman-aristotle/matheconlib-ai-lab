"""The trusted v1 statement list. Edit here, review, then generate web/syllabus.json."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'web'
sources = json.loads((root/'sources.json').read_text())
topics = []

def topic(title, refs, aims):
    topics.append(dict(title=title, sources=[sources[i]['repo'] for i in refs], aims=aims, goals=[]))

def goal(key, title, statement):
    topics[-1]['goals'].append(dict(id=key,title=title,statement=statement))

topic("Sampling and moments",[8,18,23],"Connect finite samples to population quantities under explicit sampling assumptions.")
goal("center","Centered observations sum to zero","∀ (n : ℕ) (x : Fin n → ℝ) (m : ℝ), ∑ i, x i = n * m → ∑ i, (x i - m) = 0")
goal("translate","Translation of the sample total","∀ (n : ℕ) (x : Fin n → ℝ) (a : ℝ), ∑ i, (x i + a) = ∑ i, x i + n * a")
goal("anova","Within and between sums of squares","∀ (n : ℕ) (x : Fin n → ℝ) (m a : ℝ), ∑ i, (x i - m) = 0 → ∑ i, (x i - a)^2 = ∑ i, (x i - m)^2 + n * (m - a)^2")
goal("moment","Variance from raw moments","∀ (n : ℕ) (x : Fin n → ℝ) (m : ℝ), ∑ i, x i = n * m → ∑ i, (x i - m)^2 = ∑ i, (x i)^2 - n*m^2")
goal("mixture","Two-stratum variance decomposition","∀ p a b v w : ℝ, p*(v+a^2)+(1-p)*(w+b^2)-(p*a+(1-p)*b)^2 = p*v+(1-p)*w+p*(1-p)*(a-b)^2")
goal("population","Linearity of population means","∀ {Ω : Type} [MeasurableSpace Ω] (μ : Measure Ω) (x y : Ω → ℝ), Integrable x μ → Integrable y μ → (∫ i, (x i - y i) ∂μ) = (∫ i, x i ∂μ) - (∫ i, y i ∂μ)")

topic("Linear regression",[0,4,13],"Derive least squares and partial regression from orthogonality and rank.")
goal("normal","Least squares normal equation","∀ (n : ℕ) (x y : Fin n → ℝ) (b : ℝ), ∑ i, x i * y i = b * ∑ i, (x i)^2 → ∑ i, x i * (y i - b*x i) = 0")
goal("ols","Global least squares optimality","∀ (n : ℕ) (x y : Fin n → ℝ) (b c : ℝ), ∑ i, x i * (y i - b*x i) = 0 → ∑ i, (y i - b*x i)^2 ≤ ∑ i, (y i - c*x i)^2")
goal("rank","Full rank identifies the coefficient","∀ (n : ℕ) (A : Matrix (Fin n) (Fin n) ℝ) (b c : Fin n → ℝ), IsUnit A.det → A.mulVec b = A.mulVec c → b = c")
goal("projection","An idempotent projection kills its residual","∀ (n : ℕ) (P : Matrix (Fin n) (Fin n) ℝ), P*P = P → P*(1-P) = 0")
goal("fwl","Partial regression with two covariates","∀ a b c d e u v : ℝ, a ≠ 0 → a*c - b^2 ≠ 0 → d = a*u+b*v → e = b*u+c*v → v = (e-b*d/a)/(c-b^2/a)")
goal("ovb","Omitted-variable bias","∀ xx xy xz b c : ℝ, xx ≠ 0 → xy = xx*b+xz*c → xy/xx - b = c*(xz/xx)")
goal("attenuation","Classical measurement error attenuates slopes","∀ b v w : ℝ, 0 ≤ b → 0 < v → 0 ≤ w → 0 ≤ b*v/(v+w) ∧ b*v/(v+w) ≤ b")

topic("Identification and instrumental variables",[2,12,16,17],"Separate instrument relevance, exclusion, and monotonicity.")
goal("iv","Just-identified IV moment","∀ zy zx b : ℝ, zx ≠ 0 → zy - b*zx = 0 → zy/zx = b")
goal("exclusion","Bounded exclusion sensitivity","∀ zy zx b ε : ℝ, 0 < zx → |zy - b*zx| ≤ ε → |zy/zx - b| ≤ ε/zx")
goal("weak","Weak first stages amplify deviations","∀ a b ε : ℝ, 0 < a → a ≤ b → 0 ≤ ε → ε/b ≤ ε/a")
goal("late","Wald ratio for a complier mixture","∀ p a n ya yn y₁ y₀ : ℝ, 0 < p → ((a*ya+n*yn+p*y₁)-(a*ya+n*yn+p*y₀))/((a+p)-a) = y₁-y₀")
goal("defiers","Defiers and Wald extrapolation","∀ p q t d : ℝ, 0 < q → q < p → d < t → t < (p*t-q*d)/(p-q)")
goal("bounds","Worst-case bounds for missing outcomes","∀ p m u : ℝ, 0 ≤ p → p ≤ 1 → 0 ≤ u → u ≤ 1 → p*m ≤ p*m+(1-p)*u ∧ p*m+(1-p)*u ≤ p*m+1-p")

topic("Treatment effects and experiments",[11,12,16,23],"Relate observable contrasts to counterfactual means.")
goal("selection","Selection bias decomposition","∀ t c u : ℝ, t-c = (t-u)+(u-c)")
goal("ate","ATE as a mixture of ATT and ATU","∀ p a b c d : ℝ, (p*a+(1-p)*b)-(p*c+(1-p)*d) = p*(a-c)+(1-p)*(b-d)")
goal("ipw","Inverse propensity weighting in a stratum","∀ p t c : ℝ, 0 < p → p < 1 → p*t/p - (1-p)*c/(1-p) = t-c")
goal("doubleRobust","Doubly robust mean in a stratum","∀ p q m u : ℝ, q ≠ 0 → (q = p ∨ m = u) → m + p*(u-m)/q = u")
goal("contrast","Treatment contrast with bounded error","∀ t c a b ε : ℝ, |a-t| ≤ ε → |b-c| ≤ ε → |(a-b)-(t-c)| ≤ 2*ε")
goal("contamination","Cross-treatment contamination in a residualized coefficient","∀ w t u a b : ℝ, w*t+(1-w)*u+a*b-t = (1-w)*(u-t)+a*b")
goal("rerank","Negative weights can reverse a treatment ranking","∀ t u v w : ℝ, u < t → t < v → (v-u)/(t-u) < w → v < w*t+(1-w)*u")

topic("Panel data and policy evaluation",[2,14,11],"Study fixed effects, staggered adoption and violations of parallel trends.")
goal("diff","First differences remove unit effects","∀ a b x₀ x₁ e₀ e₁ y₀ y₁ : ℝ, y₀ = a + b*x₀ + e₀ → y₁ = a + b*x₁ + e₁ → y₁-y₀ = b*(x₁-x₀)+(e₁-e₀)")
goal("within","Within transformation for a balanced panel","∀ (n : ℕ) (x : Fin n → ℝ) (a : ℝ) (i : Fin n), (a+x i) - (∑ j, (a+x j))/n = x i - (∑ j, x j)/n")
goal("did","Parallel trends identify the treated effect","∀ t₀ t₁ u₁ c₀ c₁ : ℝ, u₁-t₀ = c₁-c₀ → (t₁-t₀)-(c₁-c₀) = t₁-u₁")
goal("pretrend","Sensitivity to differential trends","∀ t₀ t₁ u₁ c₀ c₁ δ : ℝ, |(u₁-t₀)-(c₁-c₀)| ≤ δ → |((t₁-t₀)-(c₁-c₀))-(t₁-u₁)| ≤ δ")
goal("staggered","Already-treated control bias","∀ a b g early late now : ℝ, ((b+g+now)-b)-((a+g+late)-(a+early)) = now-(late-early)")
goal("synth","Synthetic control balances affine outcomes","∀ x y z a b w : ℝ, x = w*y+(1-w)*z → a+b*x = w*(a+b*y)+(1-w)*(a+b*z)")
goal("rd","Sharp discontinuity under continuity of the baseline","∀ r l d u : ℝ, r = u+d → l = u → r-l = d")

topic("Moments, likelihood and estimation",[0,3,4],"Connect sample criteria to identification and optimization.")
goal("gmm","Two-moment GMM first-order condition","∀ a b x y t w : ℝ, a^2+w*b^2 ≠ 0 → a*(x-a*t)+w*b*(y-b*t)=0 → t=(a*x+w*b*y)/(a^2+w*b^2)")
goal("gmmMin","Global optimum of a linear GMM criterion","∀ a b x y t s w : ℝ, 0 ≤ w → a*(x-a*t)+w*b*(y-b*t)=0 → (x-a*t)^2+w*(y-b*t)^2 ≤ (x-a*s)^2+w*(y-b*s)^2")
goal("sandwich","Scalar sandwich invariance to rescaling","∀ d v a : ℝ, a ≠ 0 → d ≠ 0 → (a^2*v)/(a*d)^2 = v/d^2")
goal("score","Bernoulli likelihood score identifies the sample proportion","∀ k n p : ℝ, 0 < n → 0 < p → p < 1 → k/p-(n-k)/(1-p)=0 → p = k/n")
goal("ridge","Ridge shrinkage with orthogonal regressors","∀ x y r : ℝ, 0 < x → 0 ≤ y → 0 ≤ r → y/(x+r) ≤ y/x")
goal("quantile","Median minimizes two-point absolute loss","∀ a b m x : ℝ, a ≤ m → m ≤ b → |a-m|+|b-m| ≤ |a-x|+|b-x|")

topic("Asymptotics and uncertainty",[3,8,15,18],"State limits precisely and track the assumptions behind inference.")
goal("slutsky","Ratio consistency along convergent sequences","∀ (x y : ℕ → ℝ) (a b : ℝ), Tendsto x atTop (𝓝 a) → Tendsto y atTop (𝓝 b) → b ≠ 0 → Tendsto (fun n => x n / y n) atTop (𝓝 (a/b))")
goal("delta","Quadratic delta expansion","∀ t h : ℝ, (t+h)^2-t^2-2*t*h = h^2")
goal("remainder","Vanishing scaled remainder","∀ (a b : ℕ → ℝ) (c : ℝ), Tendsto a atTop (𝓝 c) → Tendsto b atTop (𝓝 0) → Tendsto (fun n => a n * b n) atTop (𝓝 0)")
goal("concentration","Chebyshev bound from a second-moment inequality","∀ p v ε : ℝ, 0 < ε → p*ε^2 ≤ v → p ≤ v/ε^2")
goal("ci","Confidence interval inversion","∀ x m s z : ℝ, 0 < s → (|(x-m)/s| ≤ z ↔ x-z*s ≤ m ∧ m ≤ x+z*s)")
goal("cluster","Within-cluster score cross term","∀ a b : ℝ, (a+b)^2 = a^2+b^2+2*a*b")
goal("jackknife","Leave-one-out mean influence","∀ n x m : ℝ, 1 < n → (n-1)*(m-(n*m-x)/(n-1)) = x-m")

topic("Time series and forecasting",[5,7,22],"Link dynamic policy models to forecasts, shocks and loss.")
goal("ar","AR(1) two-step forecast error","∀ r y u v : ℝ, r*(r*y+u)+v - r^2*y = r*u+v")
goal("stationary","AR(1) stationary mean","∀ m a r : ℝ, r ≠ 1 → m = a+r*m → m=a/(1-r)")
goal("impulse","Geometric decay of a stable impulse response","∀ r : ℝ, |r| < 1 → Tendsto (fun n : ℕ => r^n) atTop (𝓝 0)")
goal("forecast","Forecast risk with an orthogonal error","∀ e v d : ℝ, e=0 → 0 ≤ v → v ≤ v+2*d*e+d^2")
goal("revision","Forecast revision under a Kalman gain","∀ p r y x : ℝ, 0 < p → 0 < r → x ≤ y → x ≤ x+p/(p+r)*(y-x) ∧ x+p/(p+r)*(y-x) ≤ y")
goal("growth","Chain real output growth rates","∀ a b c : ℝ, a ≠ 0 → b ≠ 0 → (1+(b-a)/a)*(1+(c-b)/b)-1 = (c-a)/a")

topic("Structural and behavioral applications",[1,6,9,10,19,20,21,24,25],"Test implications of preference, market and decision models on observations.")
goal("warp","Strict revealed-preference cycles contradict rationalization","∀ (A : Type) (u : A → ℝ) (x y : A), u x > u y → ¬ u y ≥ u x")
goal("choice","A strict choice pins down a taste bound","∀ p q x y b : ℝ, y < x → b*x-p > b*y-q → (p-q)/(x-y) < b")
goal("demand","Linear demand elasticity at positive quantity","∀ a b p : ℝ, 0 < b → 0 < p → b*p < a → -(b*p)/(a-b*p) < 0")
goal("markup","Recover marginal cost from a markup condition","∀ p c e : ℝ, 0 < p → 1 < e → (p-c)/p = 1/e → c = p*(1-1/e)")
goal("welfare","Welfare weights respect dominance","∀ a b c d w : ℝ, 0 ≤ w → w ≤ 1 → a ≤ c → b ≤ d → w*a+(1-w)*b ≤ w*c+(1-w)*d")
goal("gravity","Gravity trade ratio cancels common costs","∀ a b c : ℝ, b ≠ 0 → c ≠ 0 → (a*c)/(b*c)=a/b")

topic("Empirical lab · Cabell County, WV",[8,17],"Reproduce tract estimates from the 2020–2024 American Community Survey. Checks cover arithmetic on published estimates, without causal claims.")
goal("civilian","Tract 102 civilian labor force equals employed plus unemployed","(835 : ℝ) + 24 = 859")
goal("jobless","Tract 102 unemployment rate lies between 2.7% and 2.8%","(2.7 : ℝ) < 100*24/859 ∧ (100 : ℝ)*24/859 < 2.8")
goal("pooled","Pooled unemployment across tracts 101 and 102","(100 : ℝ)*(0+24)/(477+859) = 300/167")
goal("vacancy","Compare estimated vacancy rates in tracts 101 and 102","(87 : ℝ)/600 > (71 : ℝ)/944")
goal("income","Median household income estimate gap in dollars","(51763 : ℝ) - 47868 = 3895")
goal("overlap","The two reported household income intervals overlap","(51763 : ℝ)-14455 ≤ 47868+12999 ∧ (47868 : ℝ)-12999 ≤ 51763+14455")

topic("Probability and sampling theory",[18,3,0,23],"Use probability measures and random variables to formalize uncertainty and limit laws.")
rv = "∀ {Ω : Type} [MeasurableSpace Ω] (μ : Measure Ω) [IsProbabilityMeasure μ] "
goal("populationVariance","Variance as the second central moment",rv+"(X : Ω → ℝ), MemLp X 2 μ → variance X μ = (∫ ω, X ω ^ 2 ∂μ) - (∫ ω, X ω ∂μ)^2")
goal("chebyshev","Chebyshev probability bound",rv+"(X : Ω → ℝ) (c : ℝ), MemLp X 2 μ → 0 < c → μ {ω | c ≤ |X ω - (∫ i, X i ∂μ)|} ≤ ENNReal.ofReal (variance X μ / c^2)")
goal("varianceSum","Additivity for independent samples",rv+"(X Y : Ω → ℝ), MemLp X 2 μ → MemLp Y 2 μ → IndepFun X Y μ → variance (X+Y) μ = variance X μ + variance Y μ")
goal("varianceMean","Variance of a pairwise independent sample mean",rv+"(X : ℕ → Ω → ℝ) (n : ℕ) (v : ℝ), 0 < n → (∀ i, MemLp (X i) 2 μ) → (∀ i, variance (X i) μ = v) → Pairwise (fun i j => IndepFun (X i) (X j) μ) → variance (fun ω => (∑ i ∈ Finset.range n, X i ω) / n) μ = v / n")
goal("lln","Strong law for the sample mean",rv+"(X : ℕ → Ω → ℝ), Integrable (X 0) μ → Pairwise (fun i j => IndepFun (X i) (X j) μ) → (∀ i, IdentDistrib (X i) (X 0) μ μ) → ∀ᵐ ω ∂μ, Tendsto (fun n : ℕ => (∑ i ∈ Finset.range n, X i ω) / n) atTop (𝓝 (∫ i, X 0 i ∂μ))")
goal("clt","Central limit theorem for centered sums",rv+"(X : ℕ → Ω → ℝ) (Y : Ω → ℝ), HasLaw Y (gaussianReal 0 (variance (X 0) μ).toNNReal) μ → MemLp (X 0) 2 μ → iIndepFun X μ → (∀ i, IdentDistrib (X i) (X 0) μ μ) → TendstoInDistribution (fun (n : ℕ) ω => (Real.sqrt n)⁻¹ * ((∑ k ∈ Finset.range n, X k ω) - n * (∫ i, X 0 i ∂μ))) atTop Y (fun _ => μ) μ")
goal("squareRisk","Unbiased estimator risk equals variance",rv+"(X : Ω → ℝ) (θ : ℝ), MemLp X 2 μ → (∫ i, X i ∂μ) = θ → (∫ i, (X i-θ)^2 ∂μ) = variance X μ")
goal("sampleCov","Independent regressors have zero covariance",rv+"(X Y : Ω → ℝ), MemLp X 2 μ → MemLp Y 2 μ → IndepFun X Y μ → (∫ i, X i * Y i ∂μ) = (∫ i, X i ∂μ) * (∫ i, Y i ∂μ)")
goal("markov","Markov inequality for a nonnegative outcome",rv+"(X : Ω → ℝ) (c : ℝ), Integrable X μ → (∀ i, 0 ≤ X i) → 0 < c → μ {ω | c ≤ X ω} ≤ ENNReal.ofReal ((∫ i, X i ∂μ)/c)")

topic("Projection, instruments and consistency",[0,3,4,13],"Prove sample-to-population results and matrix projection identities.")
goal("hat","Hat matrix is idempotent","∀ {n p : ℕ} (X : Matrix (Fin n) (Fin p) ℝ), IsUnit (X.transpose * X).det → let H := X * (X.transpose * X)⁻¹ * X.transpose; H*H = H")
goal("matrixNormal","Normal equations for a full rank design","∀ {n p : ℕ} (X : Matrix (Fin n) (Fin p) ℝ) (y : Fin n → ℝ), IsUnit (X.transpose * X).det → let b := ((X.transpose * X)⁻¹).mulVec (X.transpose.mulVec y); X.transpose.mulVec (y-X.mulVec b) = 0")
goal("residual","Annihilator is symmetric and idempotent","∀ {n : ℕ} (P : Matrix (Fin n) (Fin n) ℝ), P.transpose = P → P * P = P → (1-P).transpose = 1-P ∧ (1-P)*(1-P) = 1-P")
goal("weightedFit","Weighted least squares optimum","∀ (n : ℕ) (x y w : Fin n → ℝ) (b c : ℝ), (∀ i, 0 ≤ w i) → (∑ i, w i * x i * (y i - b*x i)) = 0 → (∑ i, w i * (y i - b*x i)^2) ≤ ∑ i, w i * (y i - c*x i)^2")
goal("ivConsistency","Almost sure convergence of a just-identified IV slope",rv+"(xy xx : ℕ → Ω → ℝ) (a b : ℝ), b ≠ 0 → (∀ᵐ ω ∂μ, Tendsto (fun n => xy n ω) atTop (𝓝 a)) → (∀ᵐ ω ∂μ, Tendsto (fun n => xx n ω) atTop (𝓝 b)) → ∀ᵐ ω ∂μ, Tendsto (fun n => xy n ω / xx n ω) atTop (𝓝 (a/b))")
goal("gmmConsistency","Consistency from two sample cross moments","∀ (x y : ℕ → ℝ) (a b θ w : ℝ), 0 < w → a ≠ 0 → Tendsto x atTop (𝓝 (a*θ)) → Tendsto y atTop (𝓝 (b*θ)) → Tendsto (fun n => (a*x n + w*b*y n)/(a^2+w*b^2)) atTop (𝓝 θ)")
goal("argmin","Uniform criterion error controls excess population loss","∀ (A : Type) (Q R : A → ℝ) (x y : A) (ε : ℝ), (∀ a, |Q a - R a| ≤ ε) → (∀ a, R x ≤ R a) → Q x ≤ Q y + 2*ε")
goal("curvature","Quadratic growth gives an estimator error bound","∀ (Q R : ℝ → ℝ) (x y ε c : ℝ), 0 < c → (∀ a, |Q a - R a| ≤ ε) → (∀ a, R x ≤ R a) → (∀ a, c*(a-y)^2 ≤ Q a - Q y) → (x-y)^2 ≤ 2*ε/c")
goal("linearization","First-order expansion of the inverse moment","∀ x y : ℝ, x ≠ 0 → y ≠ 0 → 1/x-1/y+(x-y)/y^2 = (x-y)^2/(x*y^2)")

topic("Design-based causal inference",[11,12,16,17],"Formalize heterogeneous treatments, partial identification, and estimands over finite populations.")
goal("finiteATE","Average unit effects equal the difference of potential outcome means","∀ (n : ℕ) (t c : Fin n → ℝ), (∑ i, (t i-c i))/n = (∑ i, t i)/n - (∑ i, c i)/n")
goal("standardize","Nonnegative standardization weights bound the estimand","∀ (n : ℕ) (w t : Fin n → ℝ) (l u : ℝ), (∑ i, w i)=1 → (∀ i, 0 ≤ w i) → (∀ i, l ≤ t i ∧ t i ≤ u) → l ≤ (∑ i, w i*t i) ∧ (∑ i, w i*t i) ≤ u")
goal("balance","Balance eliminates linear confounding","∀ (n : ℕ) (p q x : Fin n → ℝ) (a b : ℝ), (∑ i, p i) = ∑ i, q i → (∑ i, p i*x i) = ∑ i, q i*x i → (∑ i, p i*(a+b*x i)) = ∑ i, q i*(a+b*x i)")
goal("manski","Sharp missing-response interval by constructing a completion","∀ p m y : ℝ, 0 ≤ p → p < 1 → p*m ≤ y → y ≤ p*m+1-p → ∃ u : ℝ, 0 ≤ u ∧ u ≤ 1 ∧ y = p*m+(1-p)*u")
goal("aipw","Exact product remainder for augmented propensity weighting","∀ p q m u : ℝ, q ≠ 0 → m+p*(u-m)/q-u = (q-p)*(m-u)/q")
goal("trimming","Overlap bounds the inverse propensity weight","∀ (n : ℕ) (p y : Fin n → ℝ) (δ M : ℝ), 0 < δ → (∀ i, δ ≤ p i) → (∀ i, |y i| ≤ M) → |∑ i, y i / p i| ≤ n * (M/δ)")
goal("fuzzyRD","Fuzzy discontinuity from limiting outcomes and take-up","∀ (y d : ℕ → ℝ) (a b c e : ℝ), b ≠ e → Tendsto y atTop (𝓝 a) → Tendsto d atTop (𝓝 b) → Tendsto (fun n => (y n-c)/(d n-e)) atTop (𝓝 ((a-c)/(b-e)))")
goal("twfe","Two-way demeaning removes additive effects","∀ (m n : ℕ) (a : Fin m → ℝ) (b : Fin n → ℝ) (i : Fin m) (j : Fin n), a i+b j - (∑ k, (a i+b k))/n - (∑ k, (a k+b j))/m + (∑ k, ∑ l, (a k+b l))/(m*n : ℝ) = 0")
goal("itt","Noncompliance bounds the intent-to-treat effect","∀ (n : ℕ) (w d t : Fin n → ℝ) (B : ℝ), (∀ i, 0 ≤ w i) → (∀ i, 0 ≤ d i) → (∀ i, |t i| ≤ B) → |∑ i, w i*d i*t i| ≤ B * ∑ i, w i*d i")

topic("Inference, learning and dynamics",[15,8,7,22],"Check convergence and finite-sample guarantees used in empirical models.")
goal("deltaMethod","Scalar delta method along a deterministic sequence","∀ (f : ℝ → ℝ) (x r : ℕ → ℝ) (a b d : ℝ), HasDerivAt f d a → Tendsto x atTop (𝓝 a) → (∀ n, x n ≠ a) → Tendsto (fun n => r n*(x n-a)) atTop (𝓝 b) → Tendsto (fun n => r n*(f (x n)-f a)) atTop (𝓝 (d*b))")
goal("ridgeLimit","Vanishing ridge penalty preserves coefficient limits","∀ (x y r : ℕ → ℝ) (a b : ℝ), a ≠ 0 → Tendsto x atTop (𝓝 a) → Tendsto y atTop (𝓝 b) → Tendsto r atTop (𝓝 0) → Tendsto (fun n => y n/(x n+r n)) atTop (𝓝 (b/a))")
goal("forecastRisk","Population squared risk decomposes around the mean",rv+"(X : Ω → ℝ) (a : ℝ), MemLp X 2 μ → (∫ i, (X i-a)^2 ∂μ) = variance X μ + ((∫ i, X i ∂μ)-a)^2")
goal("bonferroni","Familywise error under Bonferroni testing",rv+"(n : ℕ) (A : Fin n → Set Ω) (α : ℝ), 0 < n → 0 ≤ α → (∀ i, μ (A i) ≤ ENNReal.ofReal (α/n)) → μ (⋃ i, A i) ≤ ENNReal.ofReal α")
goal("auc","Pairwise classification loss is bounded","∀ (n : ℕ) (x y : Fin n → ℝ), (∑ i, ∑ j, if x i ≤ y j then (1 : ℝ) else 0) ≤ (n : ℝ)^2")
goal("crossFit","Cross-product remainders obey a finite Cauchy bound","∀ (n : ℕ) (x y : Fin n → ℝ), (∑ i, x i*y i)^2 ≤ (∑ i, x i^2)*(∑ i, y i^2)")
goal("arLimit","Stable recursive forecasts converge to the long-run mean","∀ (x : ℕ → ℝ) (a b : ℝ), |b| < 1 → (∀ n, x (n+1)=a+b*x n) → Tendsto x atTop (𝓝 (a/(1-b)))")
goal("hac","Bartlett weights are nonnegative within the lag window","∀ (m : ℕ) (r : ℕ → ℝ), (∀ i, 0 ≤ r i) → 0 ≤ ∑ i ∈ Finset.range (m+1), (1 - (i : ℝ)/(m+1))*r i")
goal("contraction","Uniqueness of an estimated contraction fixed point","∀ (f : ℝ → ℝ) (r x y : ℝ), 0 ≤ r → r < 1 → (∀ a b, |f a-f b| ≤ r*|a-b|) → f x=x → f y=y → x=y")

if __name__ == '__main__':
    data = dict(version="2.0", topics=topics, data=dict(url="https://econsolve.com/atlas-data/county/54011.json",
        sha256="89e55be66f215677ceaf2cedd955a762a325d894df322590d72d1e70b71c1fda",
        tracts=["54011000101","54011000102"], tables=["B23025","B25002","B19013"]))
    (root/'syllabus.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
