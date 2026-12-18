# The most informative quality disclosure that preserves truthful participation

**EconSolve task:** `frontier-information-contracts` · **Model:** `gpt-6.2-sol`

**Result.** For the same posted menu, pooled quality preserves truthful participation, while full pre-choice disclosure gives the low taste type a deviation worth **2/3** in expected utility conditional on that type. The exact safe posterior interval is **[1/5, 3/5]**. The binary experiment supported on its two endpoints is itself safe and can simulate every other finite safe experiment by state-independent randomization. This keeps fixed the report to be obeyed, not merely the menu. An action recommendation that changes that report is a different intervention. When the seller can choose the signal at zero cost, maximal receipts are **7/3** with higher-payment ties and have the same unattained supremum with lower-payment ties. A strict-response signal earns **9/4**, more than pooling at **2** under either rule. With a seller-paid charge per unit of mean absolute posterior movement, the exact cost threshold at which pooling becomes optimal is **15/8**; neither the fee nor the seller’s objective enters buyer utility.

**Commitment is distinct from cost.** Without an enforceable disclosure rule, a seller who can relabel messages after privately learning quality cannot earn more than **2** in any equilibrium of the costless cheap-talk variant. The same menu and buyer payoffs yield **9/4** under a binding experiment with strict buyer responses, or **21/10** with the specified positive fee at rate 1. With or without seller choice, the ranking of the externally supplied full and pooled experiments is unchanged.

## Primitives and timing

A single buyer privately observes taste $i\in\{L,H\}$, with each taste equally likely. Quality $\omega\in\{b,g\}$ is independent of taste with common prior $p=P(g)=1/3$. The seller commits first to the menu $O\mapsto(0,0)$, $L\mapsto(1,1)$, $H\mapsto(2,3)$ in (quantity, total price) units. In the fixed-experiment comparison the seller has no further action. The buyer has risk-neutral payoff $u_i(\omega,a)=v_i(\omega)x_a-p_a$, with values $(v_L(b),v_L(g))=(1/2,3)$ and $(v_H(b),v_H(g))=(2,4)$. Opting out pays zero in both states. No resale, renegotiation, or revision of an irrevocable choice is available.

The quality experiment $K(s\mid\omega)$ is type-blind, and the buyer sees $s$ before choosing. In the direct comparison **no mediator sends a recommended action**. The buyer can use any deterministic rule $d(i,s)\in\{O,L,H\}$, including a one-cell switch or opt-out; randomization cannot beat the maximum because utility is linear in the lottery over actions. The reference rule is $a(i,s)=i$, not a claim that the buyer can truthfully report the signal or the latent state. Here IC compares the two taste reports; IR compares the reference report with $O$. Only positive-probability observations have conditional expectations; zero-mass cells contribute zero to unconditional gains.

## Pooled, full and safe disclosure

| Type and observation | $O$ | $L$ | $H$ | Best gain over own taste report |
|---|---:|---:|---:|---:|
| $L$, pooled | 0 | $1/3$ | $-1/3$ | 0 |
| $H$, pooled | 0 | $5/3$ | $7/3$ | 0 |
| $L$, good | 0 | 2 | 3 | 1, upgrade |
| $L$, bad | 0 | $-1/2$ | $-2$ | $1/2$, opt out |
| $H$, good | 0 | 3 | 5 | 0 |
| $H$, bad | 0 | 1 | 1 | 0, tie |

The very same upgrade has gain $-2/3$ under pooling and $+1$ after good news. Under full disclosure the low type can upgrade on good news and opt out on bad news: $1/3\cdot 3+2/3\cdot 0=1$, against $1/3$ from the fixed taste report. The prior, utility, outside option and menu are unchanged; the gain is from conditioning the choice before it is binding.

At posterior $q=P(g\mid i,s)$, the expected unit values are $m_L=1/2+5q/2$ and $m_H=2+2q$. For $L$, the two constraints are $m_L\ge1$ (participation) and $m_L\le2$ (no upgrade), giving the exact closed band $[a,b]=[1/5,3/5]$. The high type obeys at every posterior. Weak IC and IR allow endpoint ties: $L$ ties with $O$ at $a$ and with $H$ at $b$. At posterior $q$ the low type's largest deviation gain is $\max\{0,1-m_L,m_L-2\}$. Averaging over observations gives the type-conditional maximum gain, since independent one-cell switches can be combined. An interior safe signal has equal-mass posteriors $1/4$ and $5/12$; its first label has probability $3/8$ conditional on good quality and $9/16$ conditional on bad quality.

## A greatest safe experiment, not just a safe example

Let $E^*$ have posteriors $a,b$ with respective masses $w_-=2/3$ and $w_+=1/3$, so their mean is $p$. Its probabilities of the low-posterior label $-$ are $2/5$ conditional on good quality and $4/5$ conditional on bad quality. Write $t_s=P(s)$ and $q_s=P(g\mid s)$ for any finite safe experiment. For each positive-mass label set $\lambda_s=(q_s-a)/(b-a)$, and set the following transitions to zero on null labels:

$$
G(s\mid -)=\frac{t_s(1-\lambda_s)}{w_-},\qquad G(s\mid +)=\frac{t_s\lambda_s}{w_+}.
$$

The probabilities are nonnegative, and each row sums to one because $\sum_s t_s q_s=p$ (Bayes plausibility). After these transitions the joint probability of $(g,s)$ is $w_-aG(s\mid -)+w_+bG(s\mid +)=t_sq_s$; the mass of $s$ is $t_s$, so the $(b,s)$ cell matches as well. Both prior quality masses are positive, so this reproduces the target **state-conditional** experiment, not just a statistic of its posterior law. The same garbling works for both tastes because the prior on quality and signal kernel are shared. Conversely, garbling $E^*$ can only average its endpoint posteriors, so all positive-mass labels of a garbling are safe. Thus $E^*$ is a greatest safe experiment in Blackwell's order (up to equivalent experiments).

The weakest general comparison used here is that with fixed payoffs, actions and prescribed play, obedience on a finer observation implies obedience after pooling observations: average the finer-cell inequalities for the same coarse deviation and the same prescribed action. For a stochastic garbling the same argument uses the conditional distribution of the original observation, since the added randomization is state independent given it. Neither converse follows; pooling succeeds and full disclosure fails here. This does not rank redesigned mechanisms, identify seller welfare, give uniqueness at ties, or apply the pre-choice deviation to information that arrives after a binding choice.

## Seller choice with zero disclosure cost: gross receipts

**Hold realized payoffs fixed; recompute behavior.** Now let the seller publicly commit to any finite, type-blind quality experiment before learning quality and without observing taste. The posted menu cannot change, the buyer sees the signal before choosing, and the seller cannot revise the signal after learning quality. Assume zero production and disclosure costs, so the seller maximizes expected payment from the buyer's *actual* best response. The buyer's state-by-action utility is unchanged; the posterior expected utility of each action can change, as can both the chosen action and the seller's payment. Neither seller optimality nor even an invariant payment follows from the fixed-prescription comparison above. The upstream persuasion draft describes a sender committing to a signal and explicitly notes “receiver's best response with ties broken in the sender's favour.” Its affine-majorant argument motivates the upper bound below; the numeric payoff schedule and the unfavorable-tie case are derived here.[10]

Write $R_i(q)$ for the payment made by taste $i$ at posterior $q$. At each posterior the best-response utility of $L$ is $\max\{0,m_L-1,2m_L-3\}$. Averaging over labels gives $1/3$ under pooling and $1$ under full disclosure; simply evaluating the unchanged recommendation instead would give $1/3$ in both cases by total expectation. The high type always obtains the utility of $H$, including at its tie with $L$ at $q=0$. With ties resolved toward the higher payment, $R_L(q)$ is 0 below $a=1/5$, 1 on $[a,b)$, and 3 on $[b,1]$ for $b=3/5$; with lower-payment ties the thresholds instead retain the payment from below. The high type pays 3 for $q>0$ and either 1 or 3 at $q=0$.

| Same menu and prior | Low type's optimized utility | Receipts (higher-payment ties) | Receipts (lower-payment ties) |
|---|---:|---:|---:|
| Pooling | $1/3$ | $2$ | $2$ |
| Full disclosure | $1$ | $2$ | $4/3$ |
| Endpoint experiment $E^*$ | $1/3$ | $7/3$ | $5/3$ |
| Posteriors $7/30,19/30$ (masses $3/4,1/4$) | $17/48$ | $9/4$ | $9/4$ |

For **any** common experiment and any buyer-optimal tie selection, $R_L(q)\le5q$ and $R_H(q)\le3$. Indeed the low type cannot pay 1 unless $q\ge1/5$ or 3 unless $q\ge3/5$. Bayes plausibility gives $E[q]=1/3$ for each taste. With equal taste masses the seller therefore receives at most $(5/3+3)/2=7/3$. The endpoint experiment attains it when the low type buys $L$ at $a$ and $H$ at $b$. The very same experiment is safe in the earlier **weak** sense because $L$ is also optimal at $b$; asking the buyer to stay at $L$ there would not realize the revenue maximum. Under lower-payment ties the inequality $R_L(q)<5q$ is strict at every $q>0$. A positive prior forces positive mass at such posteriors, so no experiment attains $7/3$. Shift both endpoints up by $0<\epsilon<1/3-a$ and give the upper label mass $(1/3-a-\epsilon)/(b-a)$. Both responses are strict and the expected receipts are $7/3-5\epsilon/2$. The family approaches the same supremum without relying on ties, and $\epsilon=1/30$ already beats pooling. Thus pooling can preserve truthful participation and still be suboptimal for a seller free to commit to disclosure; full disclosure need not improve receipts. The claim is conditional on the menu, costs and commitment technology, not an optimal-contract claim.

## Remove commitment, not just the subsidy

**What the seller needs to enforce.** In Kamenica and Gentzkow's persuasion model, the sender chooses the signal first and “the realization of the signal is truthfully communicated to Receiver” (§I.C).[15]
The posted-menu example uses this timing but supplies its own private tastes, utility and prices. The fact that *exogenously imposed* full disclosure does not beat pooling needs no seller choice or commitment at all: it compares two supplied experiments and the buyer's actual responses. The stronger claim that the seller can improve on pooling needs a feasible, credible experiment. It needs neither access to **every** finite experiment nor zero disclosure cost. Providing an enforceable choice between pooling and just the strict-response experiment in the table suffices. That experiment has gross receipts $9/4$ and $D=3/20$, so it beats pooling for $0\le\lambda<5/3$ (including $21/10$ net at $\lambda=1$). The higher $15/8$ cutoff below is for the larger class, not this two-option menu of experiments.

**One change at zero cost.** Instead of an enforceable experiment, let the seller learn true quality privately and then choose any costless, nonverifiable message from a common finite alphabet; the buyer knows this timing. Only the message is observed before purchase: no independent test, evidence, contract, or reputation constrains it. Keep the same prior, taste independence, menu, payoffs, tie conventions and zero production/disclosure costs. The seller does not know taste. After a message $s$, each taste best responds to its Bayesian posterior wherever $s$ occurs with positive probability. A seller deviation changes the message while holding those receiver responses fixed, not while recomputing their beliefs from the deviating strategy.

Try announcing the strict-response experiment from the table. Both labels arise in both quality states. The lower posterior $7/30$ yields payments $(1,3)$ across tastes, and the higher $19/30$ yields $(3,3)$. Conditional on either quality, sending the high label instead of the low raises the seller's expected payment from **2 to 3**. This on-path deviation invalidates the proposed policy as a cheap-talk equilibrium under either tie rule. It does not change the buyer's earlier deviation calculation for an externally supplied experiment.

**Sharp no-commitment bound.** Given the buyer's response at each message, the seller's expected receipt at that message is the same in both true quality states: taste is independent of true quality, the seller sees no taste, payments depend only on the selected menu action, and there is no state-dependent cost. Every on-path message must therefore yield the same maximal payoff; otherwise a state using a lower-paying message can send a higher-paying one. The on-path posteriors still average to $1/3$, so some on-path posterior is at most $1/3$. Its low type pays at most 1 and its high type at most 3, even with arbitrary buyer-optimal mixtures over tied actions. All on-path receipts are thus at most **2**. Pooling attains 2: let every message, including unused labels, carry the prior and trigger the same best responses. This proves the bound for any finite common alphabet, not only the binary example. Informative talk is not ruled out: the interior safe signal (posteriors $1/4$ and $5/12$) is an equilibrium with both labels paying 2. What disappears is the revenue gain, not necessarily the information.

The two models differ in whether the high label can be substituted after quality is learned. A public randomizing device with binding disclosure can supply the needed channel; a verbal announcement by a seller free to change the label cannot. The no-commitment bound is not a claim about verifiable evidence, state-dependent margins, sellers who observe taste, or repeated relationships.

## When disclosure is costly for the seller

**Specify the cost and who pays it.** The previous gross-receipts calculation allows commitment before quality is known and sets the seller's disclosure cost to zero. Now keep that commitment technology and zero production cost, but bill the seller $\lambda D(K)$ for the chosen experiment $K$, where $\lambda\ge0$, $Q=P(g\mid S)$, and $D(K)=E|Q-p|$. For a binary state this is the expected total-variation distance from the prior, with total variation defined as half the sum of absolute differences. The bill is not charged to the buyer and is not contingent on the buyer's action. The buyer's utilities and tie rules, the state prior, and the posted menu stay fixed; the seller now maximizes $E[R(Q)]-\lambda D(K)$, where $R(q)=(R_L(q)+R_H(q))/2$ is gross payment. An uninformative experiment pays nothing. This particular bill is a sensitivity assumption, not a measured disclosure technology.

**Sharp net-profit comparison.** At $q<b$, gross payments are at most 2 under either tie rule. At $q\ge b$ they are at most 3, and $b-p=4/15$. Thus $R(q)-2\le (15/4)(q-p)_+$ at every posterior, where $x_+=\max(x,0)$. Bayes plausibility gives $E(Q-p)_+=D(K)/2$. Writing $G=E[R(Q)]$, this and the earlier gross bound give

$$
G-2 \le \min\{1/3,(15/8)D(K)\}.
$$

Both bounds are tight together: $E^*$ has $D=8/45$ and $G=7/3$ under higher-payment ties. If $0\le\lambda<15/8$, the upper bound $2+\min\{1/3,(15/8)D\}-\lambda D$ is maximized at $D=8/45$ (at $\lambda=0$ the bound is also flat above that point). Therefore the supremum of net profit is $7/3-(8/45)\lambda$. Under higher-payment ties $E^*$ attains it. Under lower-payment ties the gross bound is strict at every experiment, and the slope bound is strict for any informative experiment: it is strict at every $q>p$, including at $b$ where the low type pays 1, not 3. For $0\le\lambda<15/8$, weighting the two bounds by $1-8\lambda/15$ and $8\lambda/15$ respectively shows no experiment attains the net ceiling. The same shifted endpoint family as above has strict buyer responses, $G\to7/3$ and $D\to8/45$, so it approaches the ceiling and eventually beats pooling. For example, at $\lambda=1$ the earlier strict-response signal has $D=3/20$ and earns $21/10$ net, versus pooling at 2, under either tie rule.

At **$\lambda=15/8$**, pooling attains the value 2 under both tie rules; $E^*$ ties it only under higher-payment ties. With lower-payment ties every informative experiment earns strictly less than 2. At **$\lambda>15/8$**, only uninformative experiments are optimal under either rule (labels may be randomized independently of quality). Full disclosure has $D=4/9$ and its gross payments are 2 or $4/3$ as above. It earns strictly less than pooling at every positive $\lambda$. More generally, that last weak comparison needs only a nonnegative seller cost for full disclosure and zero cost for pooling; the $15/8$ cutoff does require the specified cost schedule. Neither result requires the buyer to change their state-by-action utility. This is different from the buyer hassle cost below.

**Negative control: change realized utility, not just beliefs.** Keep the pooled comparison and the earlier interior experiment with posteriors $1/4,5/12$. If undergoing that experiment adds a hassle cost $1/4$ to either paid action (no hassle when opting out or under pooling), the low type's utility from $L$ at $1/4$ falls from $1/8$ to $-1/8$ and they opt out. The menu, prior and signal posteriors are unchanged; the original band no longer certifies this comparison because the action payoff changed. This is a constructed diagnostic, not a claim that disclosure generally imposes such costs.

## What private recommendations do and do not show

The exact convention in upstream design #391 is that a player sees their own original signal **and** own recommendation and may replace the action by $d(t_i,r_i)$; their proposed gain is probability-weighted **follow minus switch**.[3]
The direct comparison uses the same local test only after a specific embedding, not by attributing a real mediator to the posted menu: take one player, original signal $t=(i,s)$ and attach a deterministic recommendation $r=i$. At each positive-mass observation this label is redundant, so $d(t,r)$ has exactly the same feasible outcomes as $d(i,s)$. For full disclosure the unconditional follow-minus-switch slack at $(L,g,L)$ against $H$ is $-1/6$; at $(L,b,L)$ against $O$ it is also $-1/6$. Those weights include the probability of being low taste. The difference in sign and units from the table is deliberate. In the pooled experiment both slacks are nonnegative.

A separate mediated diagnostic keeps the menu, states and prior but takes original signal $t=i$ only. A mediator who sees taste and quality recommends $H$ to $(L,g)$, $O$ to $(L,b)$ and $H$ to $H$ in both states. A low buyer now infers quality from the recommendation and follows a statewise best choice; a high buyer sees a constant recommendation and optimally follows it. The low buyer earns $1$ rather than $1/3$ from the fixed taste report. This genuinely informative action recommendation is obedient **because it changes the prescribed report**; it does not restore taste-truthfulness under full disclosure and it requires a mediator observation absent from the direct comparison. A mediator sending only the fixed label $r=i$ while $t=i$ discloses no quality at all.

## Source audit and limits

The published research scope includes information, contracts and mechanism design; the mechanism roadmap separates outcome/state evaluation, supplied utility and admissible deviations.[9][1]
Issue #300 separates conditional integrability from optimality and rejects a fixed-before-type report as a substitute for type-contingent deviations.[2]
At the research-checker pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, `inducedBayesianGame` exposes quasilinear payoffs, `toBayesianGame` allows supplied utility on outcomes and transfers, and `IsBICOn` holds beliefs fixed within each report comparison and requires conditional integrability.[4][6][5]
The report uses the common fixed-payoff comparison, not the exact signature of that pinned predicate: the posted menu offers a separate opt-out action and the buyer may see information beyond their taste. All finite payoff comparisons are integrable here. The probabilities, values, commitment timing, and what the hypothetical mediator observes are model assumptions, not assumptions imported from #391. Guarded interim work in #339 is a general API change; #395's examples already include both private responses and a fixed recommendation whose best response varies with the original signal.[7][8]
The related persuasion draft #450 already treats the affine-bound method, and the finite decision-order draft #676 proves a generic garbling inequality; neither exact draft head is in the research pin or upstream main.[10][11]
The related paid-inspection example #677 finds a private decision maker’s reservation fee for a supplied diagnostic test; here the seller chooses the buyer’s information and pays for its posterior movement.[13]
The stacked expanded-equilibrium example #612 proves an obedience characterization with extra signals, not a seller net-profit frontier.[14]
The exact open #812 head derives a game-level pointwise interim bridge, not a seller message-commitment condition; it is not a dependency of the calculation.[16]
Downstream #16 changes prices, resale schedules or the type law in other models. Here none of those primitives changes and the seller chooses only the quality experiment; the revenue bound and tie result follow from those different restrictions.[12]
The distinct result here is the exact joint IC/IR band for this unchanged menu, its greatest safe experiment via explicit channel reconstruction, and the distinction between an unchanged recommendation and a new obedient prescription. No general BCE characterization or Lean formalization is claimed.

## Exact reproduction

Run the block as `python check.py` (standard library only). It computes state-payoff expectations, compares local slacks to exhaustive deterministic policy search, independently recovers the channel of each target experiment from its endpoint garbling, and tests the posterior boundaries. It also maximizes actual state-weighted utility before summing payments under both tie rules, checks a family approaching the receipt bound, and changes the action payoff in a negative control. The cost extension enumerates exact posterior-grid vertices, computes disclosure distance from joint masses, and checks an informative three-label signal at the boundary. The commitment check then solves actual responses under each announced channel and enumerates every pure message deviation as a map from private quality to a label. Grid tests are regressions for the algebra, not its proof.

```python
from fractions import Fraction as F
from itertools import product

PRIOR = {'b': F(2, 3), 'g': F(1, 3)}
TASTE = {'L': F(1, 2), 'H': F(1, 2)}
VALUE = {'L': {'b': F(1, 2), 'g': F(3)}, 'H': {'b': F(2), 'g': F(4)}}
MENU = {'O': (0, 0), 'L': (1, 1), 'H': (2, 3)}
LO, HI = F(1, 5), F(3, 5)
POOL = {'one': {'b': F(1), 'g': F(1)}}
FULL = {'bad': {'b': F(1), 'g': F(0)}, 'good': {'b': F(0), 'g': F(1)}}
SAFE = {'A': {'b': F(9, 16), 'g': F(3, 8)}, 'B': {'b': F(7, 16), 'g': F(5, 8)}}
STAR = {'-': {'b': F(4, 5), 'g': F(2, 5)}, '+': {'b': F(1, 5), 'g': F(3, 5)}}


def u(i, z, r):
    x, p = MENU[r]
    return VALUE[i][z]*x - p


def direct_experiment(channel, i):
    for z in PRIOR:
        assert sum(row[z] for row in channel.values()) == 1
    return {(z, (s, i)): PRIOR[z]*row[z] for s, row in channel.items() for z in PRIOR}


def table(channel, i, s):
    joint = direct_experiment(channel, i)
    return tuple(sum(joint[z, (s, i)]*u(i, z, r) for z in PRIOR)
                 / sum(joint[z, (s, i)] for z in PRIOR) for r in MENU)


def obedience(i, joint):
    cells = tuple(sorted({cell for z, cell in joint}))
    assert sum(joint.values()) == 1
    slacks = {(cell, r): sum(w*(u(i,z,cell[-1])-u(i,z,r))
                             for (z,c),w in joint.items() if c == cell)
              for cell, r in product(cells, MENU)}
    follow = sum(w*u(i,z,cell[-1]) for (z,cell),w in joint.items())
    best = max(sum(w*u(i,z,rule[cell]) for (z,cell),w in joint.items())
               for replies in product(MENU, repeat=len(cells))
               for rule in (dict(zip(cells,replies)),))
    assert best-follow == sum(max(-slacks[cell,r] for r in MENU) for cell in cells)
    return follow, best, slacks


assert table(POOL,'L','one') == (0, F(1,3), -F(1,3))
assert table(POOL,'H','one') == (0, F(5,3), F(7,3))
assert table(FULL,'L','good') == (0, 2, 3)
assert table(FULL,'L','bad') == (0, -F(1,2), -2)
assert table(FULL,'H','good') == (0, 3, 5)
assert table(FULL,'H','bad') == (0, 1, 1)
f, v, slack = obedience('L', direct_experiment(FULL, 'L'))
assert (f, v, v-f) == (F(1,3), 1, F(2,3))
assert TASTE['L']*slack[('good','L'),'H'] == TASTE['L']*slack[('bad','L'),'O'] == -F(1,6)
assert all(w >= 0 for w in obedience('L',direct_experiment(POOL,'L'))[-1].values())
assert all(w >= 0 for w in obedience('H',direct_experiment(FULL,'H'))[-1].values())
for i in TASTE:
    rec = {'b': 'O' if i == 'L' else 'H', 'g': 'H'}
    routed = {(z, (r,)): PRIOR[z] if rec[z] == r else F(0) for z, r in product(PRIOR, MENU)}
    f, v, slack = obedience(i, routed)
    assert v == f == (1 if i == 'L' else F(7,3))
    assert all(w >= 0 for w in slack.values())
    assert all(w == 0 for (cell,r), w in slack.items() if cell[-1] not in rec.values())

for t in range(101):
    q = F(t, 100)
    for i in TASTE:
        values = {r: (1-q)*u(i,'b',r) + q*u(i,'g',r) for r in MENU}
        gap = max(values.values()) - values[i]
        assert (gap == 0) == (i == 'H' or LO <= q <= HI)
        if i == 'L':
            m = F(1,2)+F(5,2)*q
            assert gap == max(0,1-m,m-2)


def verify_garble(channel):
    m = {s: sum(PRIOR[z]*row[z] for z in PRIOR) for s,row in channel.items()}
    q = {s: PRIOR['g']*row['g']/m[s] for s,row in channel.items() if m[s]}
    assert all(LO <= x <= HI for x in q.values())
    em = {a: sum(PRIOR[z]*row[z] for z in PRIOR) for a,row in STAR.items()}
    eq = {a: PRIOR['g']*row['g']/em[a] for a,row in STAR.items()}
    assert (em['-'], em['+'], eq['-'], eq['+']) == (F(2,3), F(1,3), LO, HI)
    lam = {s: (q[s]-LO)/(HI-LO) if m[s] else F(0) for s in channel}
    garble = {'-': {s: m[s]*(1-lam[s])/em['-'] for s in channel},
              '+': {s: m[s]*lam[s]/em['+'] for s in channel}}
    assert all(sum(row.values()) == 1 and min(row.values()) >= 0 for row in garble.values())
    assert all(sum(STAR[a][z]*garble[a][s] for a in STAR) == row[z]
               for s,row in channel.items() for z in PRIOR)
    for i in TASTE:
        f,v,_ = obedience(i, direct_experiment(channel,i))
        assert f == v


def from_split(split):
    return {str(k): {'g': mass*q/PRIOR['g'], 'b': mass*(1-q)/PRIOR['b']}
            for k, (mass, q) in enumerate(split)}


for channel in (POOL, STAR, SAFE, from_split(((F(1,3),LO), (F(1,3),F(1,3)),
                                             (F(1,3),F(7,15)), (F(0), F(0))))):
    verify_garble(channel)
n = 0
for low, high in product(range(60,100), range(101,181)):
    a,b = F(low,300), F(high,300)
    w = (b-PRIOR['g'])/(b-a)
    verify_garble(from_split(((w,a), (1-w,b))))
    n += 1
assert n == 3200
print(f'PASS: payoff table, recommendation slacks, 101 posterior checks and {n} binary garblings plus four named controls')

# Independently solve actual best responses from state-by-action utility.
# Compare the resulting transfers against the affine bound, not against
# transfers imputed from the prescribed truthful rule.
def seller_outcomes(channel, prefer_high, hassle=F(0)):
    per_type = {}
    for i in TASTE:
        receipts, utility = F(0), F(0)
        responses = {}
        for label, likelihood in channel.items():
            joint = {z: PRIOR[z]*likelihood[z] for z in PRIOR}
            mass = sum(joint.values())
            if mass == 0:
                continue
            scores = {r: sum(w*(u(i,z,r) - (hassle if r != 'O' else 0))
                             for z,w in joint.items()) for r in MENU}
            best = max(scores.values())
            ties = [r for r in MENU if scores[r] == best]
            selector = max if prefer_high else min
            chosen = selector(ties, key=lambda action: MENU[action][-1])
            payment = MENU[chosen][-1]
            responses[label] = (mass, joint['g']/mass, chosen, scores['L']/mass)
            receipts += mass*payment
            utility += best
        per_type[i] = (receipts, utility, responses)
    return (sum(TASTE[i]*x[0] for i,x in per_type.items()), per_type)


def shifted(e):
    hi_mass = (PRIOR['g']-LO-e)/(HI-LO)
    return from_split(((1-hi_mass, LO+e), (hi_mass, HI+e)))


named = ((POOL, F(1,3), F(2), F(2)),
         (FULL, F(1), F(2), F(4,3)),
         (STAR, F(1,3), F(7,3), F(5,3)),
         (shifted(F(1,30)), F(17,48), F(9,4), F(9,4)))
for channel, low_utility, high_r, low_r in named:
    for prefer_high, expected_r in ((True,high_r),(False,low_r)):
        receipts, by_type = seller_outcomes(channel, prefer_high)
        assert (receipts, by_type['L'][1], by_type['H'][1]) == (expected_r, low_utility, F(7,3))

count = 0
for a, b in product(range(36), repeat=2):
    likelihood = {'b': F(a,35), 'g': F(b,35)}
    channel = {'s': likelihood, 't': {z: 1-w for z,w in likelihood.items()}}
    for prefer_high in (False, True):
        receipts, by_type = seller_outcomes(channel, prefer_high)
        low, high = by_type['L'], by_type['H']
        for m,q,act,_ in low[-1].values():
            assert MENU[act][-1] <= 5*q
            if q > 0 and not prefer_high:
                assert MENU[act][-1] < 5*q
        assert (sum(m*q for m,q,_,_ in low[-1].values()), sum(m for m,_,_,_ in low[-1].values())) == (PRIOR['g'], 1)
        assert low[0] <= F(5,3) and high[0] <= 3 and receipts <= F(7,3)
        assert prefer_high or receipts < F(7,3)
        count += 1

shift_count = 0
for denom, prefer_high in product(range(16,49), (False, True)):
    e = F(1,denom)
    receipts, by_type = seller_outcomes(shifted(e), prefer_high)
    assert receipts == F(7,3) - F(5,2)*e
    assert tuple(value[-2] for value in by_type['L'][-1].values()) == ('L','H')
    shift_count += 1

_, no_cost = seller_outcomes(SAFE, False)
_, with_cost = seller_outcomes(SAFE, False, F(1,4))
assert no_cost['L'][-1]['A'][1:] == (F(1,4), 'L', F(1,8))
assert with_cost['L'][-1]['A'][1:] == (F(1,4), 'O', -F(1,8))
assert (count, shift_count) == (2592, 66)
print(f'PASS: {count} signal/tie cases, {shift_count} shifted endpoint/tie cases, four receipt controls and the payoff-change control')

# Seller-paid experiment cost. Recover the distance directly from joint masses,
# independently of the posterior-split formulas in the proof.
def disclosure_distance(channel):
    p = PRIOR['g']
    return sum(abs(p*row['g'] - p*sum(PRIOR[z]*row[z] for z in PRIOR))
               for row in channel.values())


def profit(channel, prefer_high, price):
    return seller_outcomes(channel, prefer_high)[0] - price*disclosure_distance(channel)


cut = F(15,8)
prices = F(0), F(1,2), F(1), F(5,3), F(7,4), cut, F(2), F(3)
assert tuple(map(disclosure_distance, (POOL, STAR, FULL, shifted(F(1,30))))) == (
    0, F(8,45), F(4,9), F(3,20))
for high_ties in (False, True):
    assert profit(shifted(F(1,30)), high_ties, F(1)) == F(21,10)
    assert profit(FULL, high_ties, F(1)) < profit(POOL, high_ties, F(1)) == 2


def exact_ceiling(price):
    return max(2, F(7,3)-F(8,45)*price)


# Enumerate vertices of the mean-constrained grid of posterior laws:
# a singleton at the prior or two posteriors straddling the prior.
p = PRIOR['g']
grid = tuple(F(z,90) for z in range(91))
maxima = {(h,c): profit(POOL,h,c) for h,c in product((False,True),prices)}
cost_cases = 0
for lo, hi in product((q for q in grid if q < p), (q for q in grid if q > p)):
    high_mass = (p-lo)/(hi-lo)
    channel = from_split(((1-high_mass,lo), (high_mass,hi)))
    distance = disclosure_distance(channel)
    assert distance == 2*high_mass*(hi-p) > 0
    for h in (False,True):
        gross = seller_outcomes(channel,h)[0]
        for c in prices:
            value = gross - c*distance
            maxima[h,c] = max(maxima[h,c],value)
            assert value <= exact_ceiling(c)
            if c > cut or (c == cut and not h):
                assert value < 2
            cost_cases += 1
for c in prices:
    assert maxima[True,c] == exact_ceiling(c)
    if c < cut:
        assert maxima[False,c] < exact_ceiling(c)
        gaps = [exact_ceiling(c)-profit(shifted(F(1,d)),False,c)
                for d in (60,600,6000)]
        assert 0 < gaps[2] < gaps[1] < gaps[0]
        assert profit(shifted(F(1,6000)),False,c) > 2
    else:
        assert maxima[False,c] == 2

# Three labels: dilute endpoint disclosure with pooling. It still ties
# pooling at the boundary under the higher-payment rule, but not the lower.
def diluted(mix):
    return {**{s: {z: mix*w for z,w in row.items()} for s,row in STAR.items()},
            'pool': {z: 1-mix for z in PRIOR}}


assert profit(diluted(F(1,2)),True,cut) == 2
assert profit(diluted(F(1,2)),False,cut) < 2
assert cost_cases == 28800
print(f'PASS: {cost_cases} costly-disclosure cases, sharp threshold, and strict-response limits')
# Cheap talk: infer each message's on-path receipts from actual purchases.
# For unused labels prescribe prior beliefs, as in the pooling witness.
def post_message_check(channel, higher_ties):
    gross, by_type = seller_outcomes(channel, higher_ties)
    prior_pay = seller_outcomes(POOL, higher_ties)[0]
    receipts = {
        msg: (sum(TASTE[i]*MENU[by_type[i][-1][msg][-2]][-1] for i in TASTE)
              if msg in by_type['L'][-1] else prior_pay)
        for msg in channel
    }
    incumbent = {z: sum(channel[msg][z]*receipts[msg] for msg in channel)
                 for z in PRIOR}
    assert gross == sum(PRIOR[z]*incumbent[z] for z in PRIOR)
    # Exhaust pure deviations as maps from the private quality to a label.
    best = max(sum(PRIOR[z]*receipts[msg] for z,msg in zip(PRIOR,rule))
               for rule in product(channel,repeat=len(PRIOR)))
    gain = {z: max(receipts.values())-incumbent[z] for z in PRIOR}
    assert best-gross == sum(PRIOR[z]*gain[z] for z in PRIOR)
    return gross, receipts, gain

for higher_ties in (False, True):
    strict_channel = shifted(F(1,30))
    assert all(w > 0 for row in strict_channel.values() for w in row.values())
    gross, prices_by_label, state_gain = post_message_check(strict_channel, higher_ties)
    assert tuple(prices_by_label.values()) == (2,3) and gross == F(9,4)
    assert state_gain == {'b': F(69,80), 'g': F(21,40)}
    assert profit(strict_channel, higher_ties, F(1)) == F(21,10)
    assert profit(strict_channel, higher_ties, F(5,3)) == 2
    for channel in (SAFE, {**POOL, 'unused':dict.fromkeys(PRIOR,F(0))}):
        r, payments, move = post_message_check(channel, higher_ties)
        assert r == 2 and set(payments.values()) == {2} and not any(move.values())

max_talk = dict.fromkeys((False, True),F(0))
talk_cases = 0
for x,y in product(range(51),repeat=2):
    channel = {'first': {'b': F(x,50), 'g': F(y,50)},
               'second': {'b': F(50-x,50), 'g': F(50-y,50)}}
    for h in max_talk:
        gross, payments, gain = post_message_check(channel,h)
        if not any(gain.values()):
            assert gross <= 2
            max_talk[h] = max(max_talk[h],gross)
        if gross > 2:
            # Both labels are on path here; an unused label cannot explain failure.
            assert all(sum(row.values()) > 0 for row in channel.values())
            assert all(move > 0 or channel[max(payments,key=payments.get)][z] == 1
                       for z,move in gain.items()) and any(gain.values())
        talk_cases += 1
assert set(max_talk.values()) == {2} and talk_cases == 5202
print(f'PASS: {talk_cases} exact binary message/tie cases; sharp no-commitment bound, strict profitable relabeling and informative equilibrium controls')
```

**AI-assisted contribution. Verification:** exact rational payoff and garbling reproduction, 2,592 binary signal/tie cases, 66 shifted endpoint/tie cases, the payoff-change control and 28,800 costly-disclosure comparisons and 5,202 binary message/tie cases; strict citations and lab report layout checked locally. Report only; no Lean or AI-review verdict claimed for this revision.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/223 — MathEconLib mechanism-design roadmap
[2] https://github.com/matheconlib/matheconlib/issues/300 — Guarded Bayesian incentives and contingent deviations
[3] https://github.com/matheconlib/matheconlib/issues/391 — Finite Bayes correlated equilibrium design
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/Bayesian.lean — Pinned quasilinear Bayesian mechanism
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/BayesianIC.lean — Pinned conditional incentive definitions
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/BayesianUtility.lean — Pinned supplied-utility Bayesian mechanism
[7] https://github.com/matheconlib/matheconlib/pull/339 — Guarded interim best responses
[8] https://github.com/matheconlib/matheconlib/blob/ca811dc034a3ae3e2ded1c0b384d41951875b15f/MathEconLibExamples/GameTheory/BayesCorrelated.lean — Upstream #395 exact-head obedience examples
[9] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/website/src/index.njk — Pinned long-term research scope
[10] https://github.com/matheconlib/matheconlib/blob/4e22753498971e6065e36436c508269566cf3eff/MathEconLib/GameTheory/Strategic/Bayesian/Persuasion.lean — Upstream #450 exact-head persuasion draft
[11] https://github.com/matheconlib/matheconlib/blob/2ae395f44567b564f1b53ee983bef962dd7f3d1e/MathEconLib/Decision/Information.lean — Upstream #676 exact-head finite information-order draft
[12] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/16 — EconSolve #16: distinct all-purchase and auction revenue comparisons
[13] https://github.com/matheconlib/matheconlib/blob/7a9b92f095bade73c9a84558c38b33dc7dc98581/MathEconLibExamples/DynamicProgramming/PaidInspection.lean — Upstream #677 exact-head paid inspection: buyer decision at supplied accuracy
[14] https://github.com/matheconlib/matheconlib/blob/2093e18e0cebeaa987d950c3a12450d3e9fc4bdc/MathEconLib/GameTheory/Strategic/Bayesian/CorrelatedExpansion.lean — Upstream #612 exact-head expanded equilibrium and obedience
[15] https://web.stanford.edu/~gentzkow/research/BayesianPersuasion.pdf — Kamenica and Gentzkow (2011), Bayesian Persuasion, AER 101(6), §I.C
[16] https://github.com/matheconlib/matheconlib/blob/3dda0e39f2c6493c5d2e2fd21b57087523416f6e/MathEconLib/Mechanism/Core/BayesianIC.lean — Upstream #812 exact-head proposed guarded game/IC bridge
