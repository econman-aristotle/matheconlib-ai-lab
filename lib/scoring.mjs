/**
 * Scoring rules for matheconlib. All authoritative inputs come from the
 * catalogue, the frozen claim, or a trusted review record.
 * See docs/scoring.md for upstream sources and a worked example.
 */
export const SCORING_VERSION = "left-to-solve-v2";
export const V2_START = Date.UTC(2026, 10, 29, 17);
const kinds = new Set(["open", "known", "warmup", "unformalized"]);
const bounded = (n) => Math.min(100, Math.max(0, n));

function numeric(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new TypeError(`${name} must be a finite number`);
  return value;
}

function natural(value, name) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new TypeError(`${name} must be a nonnegative integer`);
  return value;
}

/** An explicit local utility rating takes priority over source metadata. */
export function utilityOf(problem) {
  const {
    utility,
    parentUtility,
    id = "",
    fame = 40,
    prize,
    forumPosts = 0,
  } = problem;
  if (utility != null) return Math.round(bounded(numeric(utility, "utility")));
  const variant = /\.variants?\./.test(id);
  if (variant && parentUtility != null)
    return Math.round(
      bounded(Math.max(10, numeric(parentUtility, "parentUtility") - 20)),
    );
  const discussion = numeric(forumPosts ?? 0, "forumPosts");
  if (discussion < 0) throw new RangeError("forumPosts cannot be negative");
  const estimate =
    numeric(fame ?? 40, "fame") +
    (prize ? 10 : 0) +
    Math.min(10, 2 * Math.log2(discussion + 1));
  return Math.round(bounded(variant ? Math.max(10, estimate - 15) : estimate));
}

/** Get every input used to calculate the server-side claim quote. */
export function explainQuote(problem, at = Date.now()) {
  if (!kinds.has(problem.kind)) throw new RangeError("Unknown problem kind");
  const time = typeof at === "string" ? Date.parse(at) : numeric(at, "at");
  if (!Number.isFinite(time)) throw new RangeError("Invalid scoring timestamp");
  const difficulty = bounded(numeric(problem.difficulty, "difficulty"));
  const utility = utilityOf(problem);
  const legacy = time < V2_START;
  const difficultyTerm = difficulty ** 1.5;
  const weighted = legacy
    ? difficultyTerm
    : 0.65 * difficultyTerm + 0.35 * utility ** 1.5;
  const scale = legacy ? 1 : 0.75 + (0.5 * utility) / 100;
  const base = Math.max(1, Math.round((weighted / 10) * scale));
  const multiplier =
    problem.kind === "unformalized" ? 0 : problem.kind === "open" ? 1.5 : 1;
  return {
    version: legacy ? "left-to-solve-v1" : SCORING_VERSION,
    difficulty,
    utility,
    kind: problem.kind,
    base,
    multiplier,
    points: Math.round(base * multiplier),
  };
}

export function quotePoints(problem, at) {
  return explainQuote(problem, at).points;
}

/** Split one award among the author and eligible, distinct helper notes.
 * Only a trusted reviewer may determine which notes qualify for this input.
 */
export function splitTeamAward(quotedPoints, eligibleNoteCount) {
  natural(quotedPoints, "quotedPoints");
  natural(eligibleNoteCount, "eligibleNoteCount");
  if (eligibleNoteCount > 8)
    throw new RangeError("At most eight notes can qualify");
  if (!eligibleNoteCount)
    return { authorPoints: quotedPoints, pointsPerNote: 0 };
  const divisor = Math.max(eligibleNoteCount + 2, 2 * eligibleNoteCount);
  const perNote = Math.floor(quotedPoints / divisor);
  return {
    authorPoints: quotedPoints - eligibleNoteCount * perNote,
    pointsPerNote: perNote,
  };
}

/** Value of each child hypothesis. Accepted steps are held until closure. */
export function reductionStepQuote(parentPoints, count) {
  natural(parentPoints, "parentPoints");
  if (![2, 3, 4].includes(count))
    throw new RangeError("A reduction has two to four hypotheses");
  return Math.max(1, Math.floor(parentPoints / count));
}

/** Additional award for the author when all child proofs close the parent. */
export function reductionClosureAward(stepQuotes) {
  if (!Array.isArray(stepQuotes) || ![2, 3, 4].includes(stepQuotes.length))
    throw new RangeError("Expected two to four step quotes");
  return Math.max(
    1,
    Math.floor(
      stepQuotes.reduce(
        (sum, amount) => sum + natural(amount, "step quote"),
        0,
      ) / 10,
    ),
  );
}
