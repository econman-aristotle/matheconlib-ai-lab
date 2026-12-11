import issueContext from '../catalog/formal-priorities.json' with {type: 'json'}

const official = 'https://github.com/matheconlib/matheconlib'
const lab = 'https://github.com/econman-aristotle/matheconlib-ai-lab'
const proposal = 'EconSolve downstream validation proposal'

// Each row is one independently checkable project spanning a small family of
// modules. A leading @ selects the worked example namespace. A trailing .* is
// a complete directory component, never a substring match.
const projects = [
  ['conditional-auctions', 'Which revenue calculation survives correlated bidder types?', 'Auction.Basic Auction.Typeclasses Auction.IdenticalTypes Auction.ValueDistribution',
    'Construct a two-type joint law with correlated coordinates and compute payments on each joint report. Then run the same payment rule under the product of its marginals.',
    'Prove both expected receipts in Lean and identify which conditional belief is held fixed in a deviation.', 'Change the joint law while holding the marginals fixed and exhibit the changed quantity.', 'docs/SemanticAudit.md'],
  ['ipv-revenue', 'Check when two symmetric auction formats have the same expected revenue', 'Auction.SymmetricIPV Auction.StrictMonotonicity Auction.PaymentUniqueness Auction.RevenueEquivalence',
    'Work through the allocation, symmetry, incentive and lowest-type normalization hypotheses for a concrete pair of interim payment rules. Inspect the historical application audit before choosing a witness.',
    'Apply a named payment or revenue equality to the model and report every outstanding hypothesis if the application fails.', 'Shift all payments by a constant and calculate what happens to normalization.', 'docs/AuctionReferences.md'],
  ['affiliation', 'Measure selection on winning under affiliated signals', 'Auction.Affiliation.*',
    'Build a small joint signal table with positive weights and compare conditional valuations on winning and on the original information set. Use the module’s order and monotonicity hypotheses.',
    'Derive the two conditional averages from the entries and prove the applicable inequality.', 'Supply an independent control and identify the positive conditioning mass in each calculation.', 'docs/SemanticAudit.md'],
  ['all-purchase-ledger', 'Reconcile all-purchase payments and seller receipts', 'Mechanism.Auctions.AllPurchase.Spec Auction.AllPurchase.Basic Auction.AllPurchase.BidderModel Auction.AllPurchase.RevenueDecomposition @AllPurchase.Basic',
    'Track two bidders’ purchases, gross transfers, resale and net costs at one explicit bid profile. Compare the monetary mechanism to its scalar bidder adapter.',
    'Calculate realized receipts two ways and prove the bidder utility agreement for the chosen profile.', 'Show exactly which entries change when one bidder buys no editions.', 'docs/AllPurchaseAccounting.md'],
  ['all-purchase-prices', 'Reproduce an interior edition price and test its domain', 'Auction.AllPurchase.ExplicitSolutions Auction.AllPurchase.LinearScarcity Auction.AllPurchase.OptimalPricing Auction.AllPurchase.UniformDistribution @AllPurchase.UniformProbability @AllPurchase.UniformTwoBidder',
    'Change one scale parameter in the uniform two-bidder example and compute the strategy, edition quantity and seller profit at an admissible interior price.',
    'Prove the domain and strategy conditions before applying the interior result.', 'Evaluate an endpoint separately and state which interior conclusion still has a proof.', 'docs/AuctionReferences.md'],
  ['all-purchase-welfare', 'Separate expected edition welfare from its variance correction', 'Auction.AllPurchase.WelfareDecomposition @AllPurchase.Welfare',
    'Compare two finite purchase distributions with the same mean and different variability. Apply the edition-welfare decomposition to both.',
    'Calculate both moments and the sign of the difference for a specified welfare coefficient.', 'Include the deterministic profile where the variance term vanishes.', 'docs/AllPurchaseAccounting.md'],
  ['bidder-ic', 'Compare the incentive hypotheses in a two-action bidder problem', 'BidderProblem.Basic BidderProblem.EnvelopeIC BidderProblem.TypeDeviationIC BidderProblem.UniversalIC',
    'Write the complete payoff table for two actions, specify a strategy and identify the deviations admissible under each bidder incentive predicate.',
    'Prove an applicable implication or payment identity with its public API.', 'Check an unused action and a tied type explicitly so the two deviation domains remain visible.', 'docs/PricingArchitecture.md'],
  ['single-parameter', 'Trace a posted price through allocation, utility and revelation', 'SingleParameter.* @SingleParameter.BeckerCrime',
    'Build a buy-or-decline menu with a specified price and tie convention. Compare its direct reporting rule, utility envelope and payment identity with a two-action deterrence interpretation.',
    'Derive chosen actions and payments below, at and above the cutoff.', 'Change the tie convention and prove which utility and allocation statements survive.', 'docs/PricingArchitecture.md'],
  ['choice-ties', 'Audit attainment and selection on menus with indifference', 'Choice.Basic Choice.Attainment Choice.Compact Choice.FiniteOption Choice.Induced Choice.Maximizers Choice.Value Choice.WeakPreferences @Choice.Optimality @Choice.WeakPreferences @Choice.BudgetProject',
    'Construct a constrained menu with two tied optima and an outside option. Trace the feasible maximizers, selected bundle and represented weak preference through the public interfaces.',
    'Prove both optima belong to the correspondence and justify any chosen selector.', 'Compare with an empty or unattained menu and record exactly when an outside option is selected.'],
  ['choice-transport', 'Transport a retailer’s choices across menu representations', 'Choice.Map Choice.Conditions @Choice.RetailerSubstitution',
    'Encode the same products in two inventory systems connected by an embedding. Compare the image of each chosen set and test substitution and consistency on nested menus.',
    'Give two explicit nested menus and prove the transport and choice-condition statements.', 'Include a product outside the image and state how the transported choice treats it.'],
  ['choice-completions', 'Compare feasible choices with their hulls and envelopes', 'Choice.PathIndependentMinorant Choice.SubstituteHull Choice.Matching.* @Choice.SubstituteEnvelope',
    'Use a finite menu containing two contracts with the same counterparty. Compute its substitute hull and envelope, then test a candidate completion against both on feasible and infeasible menus.',
    'Prove the finite witness for acceptance or rejection using the library completion predicates.', 'Check IRC and the law of aggregate demand separately and identify any residual obstruction.', 'docs/SubstitutableCompletionFollowup.md'],
  ['monotone-maximizers', 'Follow moving maximizers when both parameters and menus rise', 'ComparativeStatics.MilgromShannon ForMathlib.Order.StrongSetOrder @ComparativeStatics.UniformPricing',
    'Specify an ordered price menu and an objective with possible ties. Compare its full argmax sets after changing both the parameter and the feasible menu.',
    'Prove the single-crossing and quasisupermodularity conditions used in the strong-set-order comparison.', 'Compute a tied argmax explicitly and explain what the set comparison implies for individual selections.'],
  ['cournot', 'Certify a Cournot output change and a feasible deviation', 'Competition.Cournot.Linear',
    'Choose an asymmetric cost perturbation or a new market size in the linear model. Calculate each firm’s profit change at the proposed profile and specify its output domain.',
    'Derive the stationary output and verify feasibility under named parameters.', 'Evaluate the zero-output boundary and distinguish the stationary calculation from the best-response inequality.'],
  ['externality-prices', 'Compare a corrective price with a hard emissions cap', 'Competition.Pigou Competition.SupportingPrice Competition.Cap Competition.Permits Competition.JointCaps @Competition.*',
    'Choose two emitters with different marginal benefits. Compute a social allocation, one or more cap multipliers and the implied decentralized incentives.',
    'Verify feasibility and complementary slackness for a binding and a slack constraint.', 'Compare permits and a fixed tax after an explicitly specified demand change, stating which optimum each supports.'],
  ['risk-lotteries', 'Check certainty equivalents with tied outcomes and a nontrivial risk premium', 'Decision.* @Decision.*',
    'Specify a concave utility on a declared domain and two finite lotteries with the same mean. Determine a certainty equivalent for each and a signed risk premium.',
    'Use the certainty-equivalent predicate and prove existence or uniqueness claims under the chosen utility.', 'Replace utility by an affine function and verify the equality case.'],
  ['bellman', 'Verify a discounted two-state equipment policy', 'DynamicProgramming.Bellman @DynamicProgramming.EquipmentReplacement',
    'Vary replacement cost in a finite deterministic maintenance problem. Compare the keep and replace values in each state and certify a policy against the Bellman operator.',
    'Give the transition and reward tables, discount range and exact fixed-point calculation.', 'Check a parameter generating a policy tie and separate value uniqueness from the choice of policy.'],
  ['measure-payoffs', 'Check the measure operations behind an expected economic payoff', 'ForMathlib.AbsolutelyContinuous ForMathlib.IndepFun ForMathlib.MeasureTheory ForMathlib.ProbabilityMeasure',
    'Choose a product type distribution and an integrable payoff. Split off one coordinate, compute the iterated average and compare it with the joint integral.',
    'Identify the measurability, absolute continuity or independence hypothesis actually used at each bridge.', 'Use a correlated law or a perturbed density as a control and state which equality is justified.'],
  ['selection', 'Construct a measurable choice from a payoff correspondence', 'ForMathlib.MeasureTheory.AnalyticNullMeasurable ForMathlib.MeasureTheory.AnalyticUniformization ForMathlib.MeasureTheory.VonNeumannSelection',
    'Choose a simple closed-valued relation with more than one admissible action for some states. Apply a selection theorem to obtain a policy under its precise measurability conditions.',
    'Prove the graph and nonempty-section hypotheses for the chosen state and action spaces.', 'Check whether feasibility holds everywhere or almost everywhere and which sigma-algebra the selected map uses.'],
  ['fixed-points', 'Build a compact-valued best-response fixed-point witness', 'ForMathlib.Kakutani ForMathlib.ApproximateSelection ForMathlib.Schauder ForMathlib.Quasiconvex',
    'Specify a correspondence on a compact interval with a region of nonunique best responses. Relate the upper hemicontinuity and convexity assumptions to its fixed points.',
    'Supply a concrete graph, verify the chosen fixed-point theorem’s assumptions and exhibit its conclusion.', 'Compare a single-valued specialization with the multivalued example and document where a selection is used.'],
  ['order-algorithms', 'Measure progress to a fixed point in a finite order', 'ForMathlib.Order.FixedPointLattice ForMathlib.Order.IterateFiniteSet ForMathlib.Order.IterateFixedPoint',
    'Build a monotone update that accumulates rejected contracts over a finite universe and compute its iterates from the bottom element.',
    'Prove stabilization with the public finite bound and check the fixed-point equation.', 'Compare two fixed points and verify the hypotheses behind any use of ambient lattice operations.'],
  ['combinatorial-clients', 'Check finite bookkeeping for matching and enumeration', 'ForMathlib.Data.List.BoundedChunks ForMathlib.Data.PartialMatching ForMathlib.Data.SetFiber ForMathlib.FinsetUpdate ForMathlib.Order.ThinChains',
    'Encode a small partial assignment and its ordered lists. Check incidence counts, the effect of changing one coordinate and the finite bounds used to enumerate or group the data.',
    'Compare an explicit enumeration with a library counting or decomposition lemma and identify the relevant finite domain.', 'Exercise an unmatched element and an endpoint case for chunk size or chain length.'],
  ['cycle-potentials', 'Recover a finite potential from inequalities along paths', 'ForMathlib.Combinatorics.Quiver.Path.Potential Mechanism.CyclicMonotonicity',
    'Represent the report deviations of a finite mechanism as weighted arcs. Compute a potential in a model satisfying the cycle inequalities and translate it into the stated economic inequalities.',
    'Check the orientation of every arc and exhibit a feasible potential or payment schedule.', 'Change one arc so a cycle violates the bound, identify that cycle and prove the contradiction.'],
  ['preference-orders', 'Represent a weak preference and trace the effect of tie-breaking', 'Preferences.* ForMathlib.Order.Refinement @Preferences.Finite',
    'Build a finite preference profile with an indifference class. Construct an ordinal representation and compare it with a linear refinement.',
    'Prove the representation agrees with the original weak comparisons on every pair.', 'Reverse a tie-break and verify what changes in maximal selections while the original indifferences persist.'],
  ['equilibrium-deviations', 'Audit an equilibrium under restricted deviations', 'GameTheory.Equilibrium.* GameTheory.Strategic.Basic GameTheory.Strategic.BestResponse GameTheory.Strategic.Existence @GameTheory.ExplicitComparisons @GameTheory.TicTacToe @GameTheory.MatchingPenniesBestResponses',
    'Pick a small strategic game with a restricted deviation set. Compute its admissible best responses and compare them with unrestricted Nash best responses.',
    'Provide a concrete profile and certify it or show the profitable deviation that rules it out.', 'Translate one action label or preference representation and verify the equilibrium comparison explicitly.'],
  ['mixed-minimax', 'Compute independent mixing and minimax bounds in a zero-sum game', 'GameTheory.Strategic.Mixed GameTheory.Strategic.Mixed.* @GameTheory.MatchingPennies @GameTheory.MatchingPenniesMinimax @GameTheory.RockPaperScissors @GameTheory.RockPaperScissorsMinimax',
    'Perturb one payoff in a small zero-sum matrix and solve for a mixed equilibrium. Use the library’s independent mixing and minimax interfaces to check the result.',
    'Calculate both security values and show the proposed distributions satisfy the deviation inequalities.', 'Exhibit a pure deviation that is optimal at the boundary of the mixture support.'],
  ['games-information', 'Compare ex-ante and interim equilibrium tests on a common prior', 'GameTheory.Strategic.Bayesian.*',
    'Choose a finite common prior with a zero-mass type and correlated positive-mass types. Compute interim and ex-ante payoffs for a named pure strategy profile.',
    'Check the probability, measurability and deviation hypotheses of the finite or measurable bridge used.', 'State exactly where the interim claim holds and vary the belief at a zero-probability type.'],
  ['outcome-games', 'Compare incentives before and after assigning utility to outcomes', 'GameTheory.Strategic.Outcome GameTheory.Strategic.OutcomeIncentives',
    'Give a two-action outcome rule and two distinct preference profiles over those outcomes. Derive incentives with the true evaluation fixed.',
    'Reconstruct the induced strategic payoff comparison and test a profitable misreport.', 'Exhibit a changed ranking that reverses one comparison with the same physical outcome rule.'],
  ['pure-exchange', 'Recheck Walrasian demand when optimum bundles are tied', 'GeneralEquilibrium.PureExchange.* @GeneralEquilibrium.PureExchange.*',
    'Construct a two-household exchange economy with positive individual endowments and multivalued demand at a quoted price. Trace the demand and fixed-point interfaces through market clearing.',
    'Prove budget optimality, feasibility and market clearing for an explicit price and allocation.', 'Repeat a budget calculation at zero wealth and identify the hypothesis needed by the closed-graph argument.'],
  ['marriage-algorithm', 'Compare executable deferred acceptance with the stable contracts outcome', 'Matching.Classical.Marriage Matching.Classical.Marriage.Basic Matching.Classical.Marriage.Preferences Matching.Classical.Marriage.RankInput Matching.Classical.Marriage.DeferredAcceptance Matching.Classical.Marriage.DeferredAcceptanceComputable Matching.Classical.Marriage.DeferredAcceptanceFixedPoints Matching.Classical.Marriage.Existence Matching.Classical.Marriage.FixedPointConvergence Matching.Classical.Marriage.ToContracts @Matching.UnbalancedMarriage',
    'Enter finite preference data for an unbalanced marriage market. Run proposal rounds and compare the final matching with its generalized-contract and stability characterizations.',
    'Record proposals and rejections, prove termination and the stability of the computed partner map.', 'Include an unmatched agent and check the model’s reservation comparison.','docs/MatchingArchitecture.md'],
  ['stable-marriage-order', 'Explore two distinct stable matchings under partner comparisons', 'Matching.PartnerComparisons Matching.Classical.Marriage.CountingBounds Matching.Classical.Marriage.Distributive Matching.Classical.Marriage.Improvements Matching.Classical.Marriage.LoneWolf Matching.Classical.Marriage.Optimality Matching.Classical.Marriage.OrderIdeals Matching.Classical.Marriage.StableOrder Matching.Classical.Marriage.Truncation @Matching.CountingFoundations @Matching.DistributiveMarriage @Matching.Improvements',
    'Construct a market with multiple stable partner maps. Compare the two sides’ orders and examine what changes when a single participant moves a reservation cutoff.',
    'Compute both proposer-optimal outcomes and a meet, join, or threshold generator using named declarations.', 'Report the participation set or count bound and verify the premises of each comparative-statics step.', 'docs/MatchingReferences.md'],
  ['roommates', 'Identify blocking pairs in a roommates instance', 'Matching.Classical.Roommates Matching.Classical.Roommates.*',
    'Use a finite roommates preference profile to compare existence and nonexistence of stable pairings under one preference change.',
    'Certify stability or exhibit a blocking pair for every feasible matching in the chosen instance.', 'Check the singles rule and preference strictness used by the obstruction.', 'docs/MatchingReferences.md'],
  ['continuum-matching', 'Relate pointwise and distributional matching stability', 'Matching.Continuum.* @Matching.Continuum',
    'Use a measure-preserving assignment of two populations and compare the induced joint measure with its pointwise partner map.',
    'Prove the marginal and stability conditions for the chosen assignment.', 'Modify a representative on a null set and identify which distributional comparisons are preserved.', 'docs/MatchingReferences.md'],
  ['contracts-fixed-points', 'Transfer contracts fixed points to stable outcomes', 'Matching.Contracts.Basic Matching.Contracts.FixedPointConvergence Matching.Contracts.ManyToOne Matching.Contracts.RuralHospitals Matching.Contracts.StableFixedPoints Matching.Contracts.StableOrder @Matching.SellerParticipation',
    'Specify buyer and seller choices on a small contracts market, compute a fixed point and test its stable-outcome interpretation.',
    'Prove substitutability and the relevant consistency assumptions before using the economic stability theorem.', 'Compare two stable outcomes and verify any participation or cardinality statement under its extra premises.', 'docs/MatchingArchitecture.md'],
  ['cumulative-offers', 'Replay cumulative offers under two admissible policies', 'Matching.Contracts.CumulativeOffer.*',
    'For a finite contracts market, construct two orderings of eligible proposals, list the held offers and examine when the policy terminates.',
    'Check policy admissibility, attainment where required, and the terminal feasibility conditions.', 'Compare terminal outcomes directly for this instance and report any stronger assumptions needed for a general comparison.', 'docs/MatchingArchitecture.md'],
  ['roster-completion', 'Test stable-outcome preservation under a roster completion', 'Matching.Contracts.Completion Matching.Contracts.JointPreservation Matching.Contracts.RosterAssignments Matching.Contracts.RosterCompletion Matching.Contracts.RosterStability Matching.Contracts.RosterStableSets Matching.Contracts.RosterSupermodular Matching.Contracts.WeakSubstitutes @Matching.JointPreservation @Matching.JointPreservationRules',
    'Choose two contracts per worker in a small roster model, construct a completion and characterize the stable assignments it preserves.',
    'Verify feasibility, consistency, and the direction of the transfer theorem on explicit stable outcomes.', 'Check whether joint preservation or meet closure follows from the data, supplying supermodularity or other extra premises where needed.', 'docs/MatchingArchitecture.md'],
  ['mechanism-types', 'Transport a deterministic mechanism and compare truthfulness notions', 'Mechanism.Core.Mechanism Mechanism.Core.Comap Mechanism.Core.Profile Mechanism.Core.Environment Mechanism.Core.Utility Mechanism.Core.UtilityCompatibility Mechanism.Core.Strategic Mechanism.Core.DeterministicIC Mechanism.Core.DeterministicICCompatibility Mechanism.Core.SolutionConcepts @Mechanism.PriorityOptOut @Mechanism.PostedPriceUtility',
    'Implement a small indirect menu and translate actions or outcomes into a second presentation. Hold true preferences fixed while comparing truthful and deviating actions.',
    'Prove any claimed DSIC, ex-post IC or Nash comparison using its named predicate.', 'Test a type with an outside option and identify whether the reverse implication requires more assumptions.', 'docs/BICMigration.md'],
  ['bayesian-mechanisms', 'Calculate Bayesian reporting payoffs with true-type beliefs', 'Mechanism.Core.Bayesian Mechanism.Core.BayesianIC Mechanism.Core.BayesianUtility',
    'Design a finite reporting rule and compare one honest type’s payoff with its payoff under a fixed misreport, under each of two information structures.',
    'Keep the true type’s conditional belief fixed in both terms of every deviation.', 'Prove the independence specialization when it applies and show its effect by changing the prior.', 'docs/BICMigration.md'],
  ['efficient-mechanisms', 'Audit feasibility, allocation ties and pivot payments', 'Mechanism.Choice Mechanism.Groves Mechanism.Auctions.Allocation Mechanism.Auctions.FirstAndSecondPay @Mechanism.FeasibleEfficiency @Mechanism.SecondPricePivot @Mechanism.TwoGoodEfficiency @Mechanism.TwoGoodPivot',
    'Set up a finite feasible outcome set with an allocation tie. Compute welfare and the pivot payment for each participant under a specified tie rule.',
    'Prove feasibility and total-value maximization before invoking the mechanism theorem.', 'Remove one bidder and evaluate the externality payment against the counterfactual outcome.'],
  ['finite-beliefs', 'Reconcile a finite posterior average with the original lottery', 'Probability.FinDist.Basic Probability.FinDist.Expect Probability.FinDist.ConditionalExpect Probability.FinDist.ConditionalOn Probability.FinDist.Measure Probability.FinDist.AffineObservation Probability.FinDist.ObservableMixture Probability.FinDist.Convex Probability.FinDist.Simplex @Probability.ComplementarySignals',
    'Use a joint finite distribution of a payoff and two signals to compute posterior and ex-ante means by direct enumeration and by the probability API.',
    'Prove normalization, compatibility with the measure representation and the relevant mixture or expectation identity.', 'Exercise a zero-mass signal and specify when conditioning divides by positive mass.'],
  ['dominance', 'Compare finite-lottery dominance, measure tails and posted-price demand', 'Probability.FinDist.StochasticDominance ForMathlib.StochasticOrder ForMathlib.MeasureTheory.StochasticDominance ValueDistribution.StochasticDominance @Probability.StochasticDominance @ValueDistribution.StochasticDominance',
    'Order two three-point distributions by their tails, then compare expected monotone payoffs and demand at a price lying on an atom.',
    'Prove the finite and measure-level comparisons and document how the pointwise likelihood-ratio criterion can imply an ordered expectation.', 'Use weak and strict threshold events at the atom to quantify the tie effect.'],
  ['afriat', 'Recover a utility rationalization from finite observed budgets', 'RevealedPreference.Basic RevealedPreference.Choice RevealedPreference.GARP RevealedPreference.Afriat RevealedPreference.AfriatGeometry @RevealedPreference',
    'Specify two or three exact price and bundle observations. Calculate their revealed-preference edges and certify GARP or exhibit the violating cycle.',
    'For a rationalizable dataset use Afriat’s theorem or construct an explicit utility that rationalizes every budget choice.', 'Perturb one observation and check the strict expenditure comparison that creates or removes a violation.', 'docs/AfriatMigration.md'],
  ['wgarp', 'Separate pairwise revealed preference from full cycle consistency', 'RevealedPreference.WGARP.* @RevealedPreference.WGARP',
    'Construct finite exact observations with ties or a three-observation cycle. Trace the WGARP binary condition to its finite coherent coalitional multi-utility witness.',
    'Give the data and verify the specific directions of the published characterization used.', 'Compare the ordinary utility or GARP claim on the same observations and show the decisive edge or tie.', 'docs/WGARP.md'],
  ['order-statistics', 'Calculate a winning threshold from ordered bidder values', 'Statistics.OrderStatistics',
    'List a finite bid profile with repeated values and determine the relevant rank and threshold event using the library order-statistic definition.',
    'Prove the rank calculation and its relation to the highest or runner-up bid at the specified bidder count.', 'Test the same event with a strict threshold and a different tie multiplicity.'],
  ['posted-prices', 'Track demand and expected profit through an atom in buyer values', 'ValueDistribution.Basic ValueDistribution.Demand ValueDistribution.Density ValueDistribution.ExpectedPayment ValueDistribution.PostedPrice ValueDistribution.PostedPriceFirstOrder ValueDistribution.PostedPriceOptimality ValueDistribution.SellerProfit ValueDistribution.SingleParameter ValueDistribution.TailIntegral ValueDistribution.VirtualValue',
    'Compute posted-price receipts and seller profit for an atomic or mixed distribution and compare against a smooth case where the first-order pricing criterion applies.',
    'State the purchase tie convention and derive profit directly from purchase probability.', 'Identify the exact support, atom or density condition used when moving to the derivative or virtual-value formula.', 'docs/PricingArchitecture.md'],
  ['grid-pricing', 'Certify the profit lost by restricting the seller to a price grid', 'ValueDistribution.Uniform ValueDistribution.UniformPricing ValueDistribution.UniformPricingGrid ForMathlib.Topology.MetricSpace.CoverMax @ValueDistribution.UniformPricingGrid',
    'Construct a nonuniform finite price grid over a uniform buyer-value interval, compute its covering radius and bound the loss from discretization.',
    'Compare the attained grid value to the continuous maximum with explicit endpoint and covering assumptions.', 'Check an asymmetric grid where the optimizer lies between grid points and compare the bound with exact loss.', 'docs/PricingArchitecture.md'],
  ['bounded-exclusion', 'Stress-test a finite IV identified set with weak first stage', '@Econometrics.BoundedExclusion',
    'Vary the first stage and the admissible mean direct effect in a binary-instrument sample. Compute the compatible slope interval and an observational witness at an endpoint.',
    'State the sample moments and prove the endpoint inequalities for positive and negative first-stage signs.', 'Handle a zero first stage separately and identify any additional statistical assumptions needed for inference.', 'docs/BoundedExclusion.md'],
]

// Priority numbers and area groupings are from issue 234. The briefs and
// acceptance criteria are our interpretation, not assignments from upstream.
const priorities = [
  ['matching', 1, 'Matching', 136, [38, 138, 139, 148, 156], 'contracts-fixed-points',
    'Trace the matching roadmap from classical assignments to contracts',
    'Locate the existing classical and contracts foundations. Choose one proposed next result on cumulative offers, completion or stable matching enumeration and identify which earlier interface it needs.',
    'Use a finite market to show which hypothesis of the candidate result each predecessor supplies.'],
  ['mechanisms', 1, 'Mechanism', 223, [212, 221, 235, 237, 272, 300], 'mechanism-types',
    'Reconcile the incentives and all-purchase workstreams',
    'Follow the deterministic incentive work and the monetary accounting work separately. Compare current source declarations with the roadmap’s earlier progress notes.',
    'Trace one actual payoff, participation or transfer statement to its definition, including the information and outside options it assumes.'],
  ['finance', 1, 'Financial economics', 273, [231, 280, 319, 408, 503, 507], 'risk-lotteries',
    'Build on checked risk aversion and certainty-equivalent foundations',
    'The finance roadmap records merged work on basic and vector-valued risk aversion and finite-lottery certainty equivalents. Choose a subsequent package and assess what it adds.',
    'Separate established F1, F1a and F2 statements from proposed comparisons or asset-pricing extensions and give a concrete financial payoff for the latter.'],
  ['competition', 2, 'Competition', 193, [247, 356, 434], 'cournot',
    'Test the proposed shared architecture for competition models',
    'Compare a Cournot deviation with an aggregative public-good or price-setting deviation. Track which model primitives and payoff evaluations are actually shared.',
    'Recompute the aggregate after one firm deviates and test the shared formula on both models.'],
  ['scores', 2, 'Proper scoring rules', 397, [354, 483, 495], 'finite-beliefs',
    'Trace proper scoring rules from truthful reports to the value of information',
    'Use the measurable-outcome foundation and the numbered scoring-rule packages to trace the dependencies of one score. Begin with the finite-law compatibility checks.',
    'Calculate truthful reward and regret under an explicit finite law. Record which measure, integrability and convexity conditions each next step requires.'],
  ['exchange', 3, 'GeneralEquilibrium', 234, [322, 441, 455, 462], 'pure-exchange',
    'Scope a general-equilibrium specification around checked household demand',
    'Start from the finite pure-exchange existence proof and its worked applications. Identify a concrete generalization and the smallest additional primitive a second application would use.',
    'Give a candidate welfare or demand theorem with explicit assumptions and a test economy that exercises them.'],
  ['econometrics', 3, 'Econometrics', 234, [311, 400, 445, 446], 'bounded-exclusion',
    'Scope the interface between identification, data and sampling',
    'Use bounded exclusion as a checked starting point and compare it with a second econometric design. Trace observed statistics, population restrictions, compatible parameters and sampling assumptions.',
    'Present two economic specifications producing the same observables and one restriction that distinguishes their identified sets.'],
  ['networks', 3, 'Economic networks', 234, [152, 153, 444, 475], 'contracts-fixed-points',
    'Compare the network primitives in trading, production and formation',
    'Select two proposed network models and examine the economic meaning of a directed edge in each. Inventory the existing graph and contract APIs before proposing a common layer.',
    'Supply two small networks and one theorem or example requiring each proposed primitive.'],
  ['dynamic-programming', 3, 'DynamicProgramming', 234, [459, 469, 474, 488], 'bellman',
    'Scope a dynamic-programming roadmap beyond the finite worked example',
    'Audit the existing finite deterministic Bellman source against proposed lifetime-plan, stochastic-transition and sensitivity work. Identify decisions that require a subject-matter review.',
    'Compare a fixed-point theorem and a policy verification theorem and explain the hypotheses needed to pass between them.'],
  ['stochastic-games', 3, 'GameTheory', 254, [193, 223, 491], 'games-information',
    'Scope a first stochastic or sequential game and its solution concept',
    'Specify one finite game with state transitions, including timing, observations, actions, payoffs and discounting. Compare its strategies with existing static and Bayesian game representations.',
    'Derive a continuation payoff for a fixed strategy profile, then state what an equilibrium theorem would additionally require.'],
]

const frontiers = [
  ['heterogeneous-households', 'Macroeconomics', 'Which state variables preserve household heterogeneity?', 'Start with two wealth types and a two-state income process. Compare a distribution over household states with the representative household obtained by taking their mean.', 'Compute both aggregate saving choices for a fixed policy and give a condition for equality.', ['bellman', 'finite-beliefs'], [464, 514]],
  ['growth', 'Macroeconomics', 'When does a feasible path converge to a growth steady state?', 'Choose a bounded capital domain, a saving rule and a production function. Separate the existence of a fixed capital stock from convergence of the transition map.', 'Prove one invariance or local contraction claim and calculate a boundary path.', ['bellman'], [416, 516, 517, 563]],
  ['fiscal', 'Macroeconomics', 'Which fiscal paths support the same household budget?', 'Explore a two-period economy with borrowing constraints and tax financing. Compare feasible consumption under current and deferred taxes, tracing the household and government budgets.', 'Give one exact equivalence witness and one binding-constraint case that changes the comparison.', ['bellman'], [442, 539, 540]],
  ['monetary', 'Macroeconomics', 'When can two expectational paths satisfy the same policy rule?', 'Write a scalar monetary rule with a specified forcing term and terminal or boundedness condition. Distinguish an algebraic solution from a unique admissible path.', 'Compute two paths in a parameter region admitting multiplicity and state what changes at the determinacy threshold.', [], [518, 547, 548]],
  ['structural-identification', 'Econometrics', 'Which primitives of a structural demand model can observed moments distinguish?', 'Use a finite structural demand model with two observationally equivalent parameter vectors. Add an instrument or shape restriction and characterize the remaining set.', 'Derive the moments from the model and exhibit a feasible parameter vector at a boundary of the identified set.', ['bounded-exclusion'], [311, 400]],
  ['causal-methods', 'Econometrics', 'Which causal contrasts survive coarsening of an observed treatment?', 'Specify finite potential outcomes, assignment and an observed treatment indicator. Vary one measurement or exclusion assumption and track the observable contrasts.', 'Verify an observational equivalence example and list the assumptions needed to express the causal contrast using observed moments.', ['finite-beliefs'], [445]],
  ['estimation-inference', 'Econometrics', 'How does a finite estimator’s uncertainty change under weak identification?', 'On a finite sampling law, compare an estimator with the parameter set it is intended to estimate. Track uncertainty separately from the deterministic moment calculation.', 'Enumerate the estimator’s sampling distribution and compute exact coverage of a stated interval for two parameter values.', ['bounded-exclusion', 'finite-beliefs'], [311, 549]],
  ['information-contracts', 'Mechanism', 'Which mechanism conclusions withstand a change in the information supplied?', 'Compare incentives under two information structures on the same outcomes and types. Make the role of prior, utility, outside option and allowable deviation explicit.', 'Show one numerical deviation calculation in both structures and formulate the weakest comparison the example justifies.', ['bayesian-mechanisms'], [223, 300, 391]],
]

function matchesModule(name, token) {
  const pattern = token.startsWith('@') ? 'MathEconLibExamples.' + token.slice(1) : 'MathEconLib.' + token
  return pattern.endsWith('.*') ? name.startsWith(pattern.slice(0, -1)) : name === pattern
}

function moduleTasks(inventory) {
  const research = inventory.modules.filter(m => m.role === 'library' || m.role === 'example')
  const base = official + '/blob/' + inventory.source.sha + '/'
  return projects.flatMap(([slug, title, patterns, statement, witness, boundary, document]) => {
    const tokens = patterns.split(' ')
    const modules = research.filter(m => tokens.some(token => matchesModule(m.name, token)))
    if (!modules.length) return []
    const first = modules.find(m => matchesModule(m.name, tokens[0])) ?? modules[0]
    const sources = [{label: 'Checked application guidelines', url: base + 'CONTRIBUTING.md#applying-main-results'}]
    if (document) sources.push({label: document.split('/').at(-1), url: base + document})
    for (const module of modules) sources.push({label: module.name, url: module.url})
    return [{id: 'validation-' + slug, title, area: first.area, kind: 'Module validation', statement, acceptance: [witness, boundary], sources,
      modules: modules.map(m => m.name), dependsOn: [], origin: proposal}]
  })
}

function uniqueSources(sources) {
  return [...new Map(sources.map(s => [s.url, s])).values()]
}

function proofTasks(targets, inventory) {
  const children = new Map()
  for (const t of targets) {
    if (t.parentId) children.set(t.parentId, [...(children.get(t.parentId) ?? []), t.id])
  }
  return targets.map(target => {
    const reduction = Boolean(target.parentId)
    const leanPath = String(target.leanModule || (reduction ? 'Lab.Reductions' : 'Lab.Targets')).replaceAll('.', '/') + '.lean'
    const sources = [{label: target.id + ' lab brief', url: lab + '/blob/main/agent-links/' + target.id + '.md'},
      {label: 'Trusted lab declaration', url: lab + '/blob/main/lean/' + leanPath},
      {label: 'Lab dependency revision', url: lab + '/blob/main/lean/lakefile.toml'}]
    const modules = []
    if (target.upstreamSource) {
      sources.push({label: 'Economic definition at the lab dependency pin', url: target.upstreamSource})
      const source = inventory.modules.find(m => target.upstreamSource.endsWith('/' + m.path))
      if (source) modules.push(source.name)
    }
    if (reduction || children.has(target.id)) sources.push({label: 'Reduction and closure specification', url: lab + '/blob/main/catalog/reductions.json'})
    const acceptance = ['Reproduce ' + (target.leanName || target.id) + ' against the lab’s pinned Lean project and submit a candidate passing its checker and axiom audit.']
    if (reduction) acceptance.push('Verify this direction using only its stated assumptions. The lab records how it combines with its sibling for ' + target.parentId + '.')
    if (children.has(target.id)) acceptance.push('The linked one-sided lemmas provide an optional verified reduction route to this same statement.')
    return {id: 'proof-' + target.id.toLowerCase(), title: target.title, area: target.field || target.category, kind: reduction ? 'Lab reduction step' : 'Lab proof exercise',
      statement: target.statement, acceptance, sources, modules, dependsOn: (children.get(target.id) || []).map(id => 'proof-' + id.toLowerCase()),
      proofTarget: target.id, origin: target.upstreamSource ? 'EconSolve exercise using MathEconLib at the older lab dependency pin' : 'Independent EconSolve exercise in the lab’s pinned Lean project'}
  })
}

/** Assemble reproducible research briefs from dated, public inputs. No network or writes. */
export function buildAgenda(inventory, coordination, proofTargets = []) {
  const validation = moduleTasks(inventory)
  const bySlug = new Map(validation.map(t => [t.id.slice('validation-'.length), t]))
  const issues = new Map(coordination.issues.map(i => [i.number, i]))
  const pulls = new Map(coordination.pulls.map(p => [p.number, p]))
  const asOf = String(coordination.asOf || '').slice(0, 10)
  const base = official + '/blob/' + inventory.source.sha + '/'
  const issueRefs = numbers => [...new Set(numbers)].map(n => issues.get(n)).filter(Boolean)
    .map(i => ({label: 'Issue #' + i.number + ' · ' + i.state.toLowerCase() + ' · ' + i.title, url: i.url}))
  const openPullsFor = issue => {
    const listed = new Set([...(issueContext.relatedPulls[issue.number] || []), ...(issue.closedBy || [])])
    return [...pulls.values()].filter(p => p.state === 'OPEN' && (listed.has(p.number) || p.closes?.includes(issue.number) || new RegExp('(?:^|[^\\w])#' + issue.number + '(?!\\d)').test(p.title)))
  }
  const pullRefs = items => items.map(p => ({label: (p.draft ? 'Draft PR #' : 'Open PR #') + p.number + ' · ' + p.title, url: p.url}))
  const discussionRefs = numbers => (coordination.discussions || []).filter(d => numbers.includes(d.number))
    .map(d => ({label: 'Discussion #' + d.number + ' · ' + d.title, url: d.url}))
  const milestoneInfo = number => {
    const rows = issueContext.milestones[number]
    if (!rows || !issues.has(number)) return {}
    return {milestones: rows.map(({number: rank, title, source, sourceChecked}) => ({
      number: rank, title, url: source || issues.get(number).url,
      ...(sourceChecked === undefined ? {} : {sourceChecked}),
    }))}
  }
  const date = asOf ? ' on ' + asOf : ' in the source snapshot'
  // These refer to theorem scopes or interfaces, not closure of an entire
  // umbrella issue. References to neighboring topics alone create no edge.
  const predecessorIssues = {139: [138], 469: [459], 483: [354], 484: [464], 495: [354], 510: [464], 528: [509], 562: [391]}
  const roadmap = priorities.map(([id, priority, area, umbrella, related, project, title, statement, criterion]) => {
    const from = issues.get(umbrella)
    const current = from ? openPullsFor(from) : []
    const doc = {label: 'Shared-library design principles', url: base + 'DESIGN.md'}
    return {id: 'roadmap-' + id, title, area, kind: 'Roadmap priority', priority, statement, acceptance: [criterion,
      'Reconcile the dated roadmap with the present issue, linked pull requests and pinned source. Identify the work already in review and the smallest distinct question left.'],
      sources: uniqueSources([...issueRefs([234, umbrella, ...related]), ...pullRefs(current), doc]), modules: bySlug.get(project)?.modules || [],
      dependsOn: [], origin: 'Upstream roadmap index #234, priority ' + priority + ' · EconSolve brief',
      upstreamIssue: umbrella, upstreamState: from?.state, relatedPulls: current.map(p => p.number), ...milestoneInfo(umbrella)}
  })
  const coordinated = []
  for (const group of issueContext.groups) {
    for (const n of group.issues) {
      const issue = issues.get(n)
      if (!issue || issue.state !== 'OPEN') continue
      const current = openPullsFor(issue)
      const past = (issue.closedBy || []).map(n => pulls.get(n)).filter(p => p?.state === 'MERGED')
      const title = issue.title.replace(/^(?:Design(?: approval|\/repair| review)?|Matching theory|Design F\d+ proposal|Design proposal|Repair|Roadmap|Upstream)\s*:\s*/i, '')
      const statement = current.length
        ? 'Compare this open issue with related work in ' + current.map(p => 'PR #' + p.number).join(', ') + '. Identify the claim each current revision addresses and the scope still open.'
        : 'Assess the proposal in upstream issue #' + n + ' against the pinned library and linked work. Separate existing results from the economic claim that still needs evidence.'
      const discussions = n === 365 ? [349] : n === 455 || n === 462 ? [384] : []
      const predecessors = predecessorIssues[n] || []
      const context = n === 447 || n === 457 ? [106, 490] : []
      const references = [...issueRefs([n, ...predecessors, ...context]), ...pullRefs(current), ...discussionRefs(discussions), ...past.map(p => ({label: 'Merged PR #' + p.number, url: p.url}))]
      const check = issueContext.checks[n] || group.check
      coordinated.push({id: 'issue-' + n, title: title.charAt(0).toUpperCase() + title.slice(1), area: group.area,
        kind: 'Upstream coordination', statement, acceptance: [check, current.length
          ? 'Record the reviewed PR head, the exact declaration or design document and the evidence it provides. Verify which portions of the issue are outside that PR.'
          : 'Record the source revision, existing implementation and overlapping discussions or PRs. Give the proposed theorem or counterexample with its assumptions.'],
        sources: uniqueSources(references), modules: [], dependsOn: predecessors.filter(id => issues.get(id)?.state === 'OPEN').map(id => 'issue-' + id), origin: 'Public upstream issue #' + n + ' · open' + date,
        upstreamIssue: n, upstreamState: issue.state, relatedPulls: current.map(p => p.number), overlap: current.length ? 'review' : 'check required', ...milestoneInfo(n)})
    }
  }
  const explorations = frontiers.map(([slug, area, title, statement, test, anchors, references]) => {
    const supporting = anchors.map(key => bySlug.get(key)).filter(Boolean)
    const sources = [{label: 'Official long-term research scope', url: base + 'website/src/index.njk#L180-L188'},
      ...issueRefs(references), ...supporting.flatMap(t => t.sources.filter(s => t.modules.includes(s.label)).slice(0, 1))]
    return {id: 'frontier-' + slug, title, area, kind: 'Research frontier', statement, acceptance: [test,
      'Write an independently reviewable model specification and identify the source-backed assumptions needed by its conclusion.'],
      sources: uniqueSources(sources), modules: [...new Set(supporting.flatMap(t => t.modules))], dependsOn: [], origin: 'EconSolve research question inspired by MathEconLib’s documented long-term scope'}
  })
  const specifications = [
    ['finite-rejection-witness', 'Bound the size of a finite completion obstruction',
      'The completion follow-up describes a finite certificate of failure. Formalize the step that chooses one feasible rejection witness per rejected contract and bounds the number of chosen submenus.',
      'Prove the same rejection union and residual feasibility with at most the size of the original menu many witnesses.'],
    ['aggregate-demand-obstruction', 'Check the four-contract obstruction to preserving aggregate demand',
      'Encode the concrete four-contract preference ranking in the completion follow-up. Show why each substitutable completion forces a size decrease between two nested menus.',
      'Verify the original rule’s demand property and unilateral substitutability, then establish the universal obstruction for completions.'],
  ].map(([slug, title, statement, check]) => ({id: 'specification-' + slug, title, area: 'Choice', kind: 'Documented specification', statement,
    acceptance: [check, 'Compare current source and open work against the prose specification, and attach the exact checked declaration or outstanding obligation.'],
    sources: [{label: 'Substitutable completion follow-up', url: base + 'docs/SubstitutableCompletionFollowup.md'},
      ...(slug === 'aggregate-demand-obstruction' ? [{label: 'Finite menu cross-check', url: base + 'docs/check_completion_demand_example.py'}] : [])],
    modules: bySlug.get('choice-completions')?.modules || [], dependsOn: [], origin: 'Mathematical specification in the pinned upstream completion note'}))
  return [...roadmap, ...validation, ...specifications, ...coordinated, ...explorations, ...proofTasks(proofTargets, inventory)]
}
