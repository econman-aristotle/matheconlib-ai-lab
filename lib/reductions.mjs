import {
  quotePoints,
  reductionStepQuote,
  reductionClosureAward,
} from "./scoring.mjs";
const check = (v, s) => {
  if (!v) throw Error(s);
};
export function indexCatalog(roots, reductions) {
  const targets = new Map(roots.map((p) => [p.id, p])),
    parentOf = new Map(),
    rules = new Map(),
    groups = new Map();
  for (const r of reductions) {
    check(
      !rules.has(r.id) &&
        Array.isArray(r.children) &&
        r.children.length >= 2 &&
        r.children.length <= 4,
      "Invalid reduction definition",
    );
    rules.set(r.id, r);
    groups.set(r.parentId, (groups.get(r.parentId) || 0) + 1);
    check(groups.get(r.parentId) <= 3, "At most three reductions per target");
    for (const c of r.children) {
      check(
        !targets.has(c.id) &&
          c.parentId === r.parentId &&
          c.reductionId === r.id,
        "Ambiguous reduction target",
      );
      targets.set(c.id, c);
      parentOf.set(c.id, r);
    }
  }
  for (const r of rules.values()) {
    let id = r.parentId,
      seen = new Set();
    while (parentOf.has(id)) {
      check(!seen.has(id), "Reduction cycle");
      seen.add(id);
      id = parentOf.get(id).parentId;
    }
    check(targets.has(id), "Missing parent target");
  }
  return { targets, rules, parentOf };
}
function signature(r, index) {
  const p = index.targets.get(r.parentId);
  return JSON.stringify([
    r.parentId,
    p.leanStatement,
    r.leanModule,
    r.closureLeanName,
    r.children.map((c) => [c.id, c.leanStatement]),
  ]);
}
export function frozenQuote(id, index, ledger = {}, at) {
  const r = index.parentOf.get(id);
  if (!r) return quotePoints(index.targets.get(id), at);
  const locked = ledger.reductions?.find((x) => x.id === r.id);
  return locked
    ? locked.stepPoints
    : reductionStepQuote(
        frozenQuote(r.parentId, index, ledger, at),
        r.children.length,
      );
}
export function freezeReduction(id, index, l, owners = {}, at) {
  const r = index.parentOf.get(id);
  if (!r) return;
  freezeReduction(r.parentId, index, l, owners, at);
  l.reductions ??= [];
  const contract = signature(r, index),
    prev = l.reductions.find((x) => x.id === r.id);
  if (prev) {
    check(
      prev.contract === contract,
      "A locked reduction changed. Publish revised work under fresh problem and reduction IDs.",
    );
    return;
  }
  const points = frozenQuote(r.parentId, index, l, at),
    author = owners[r.id] || null;
  check(
    !r.attribution || author?.pr === r.attribution.pr,
    "Missing authenticated reduction author",
  );
  l.reductions.push({
    id: r.id,
    parentId: r.parentId,
    childIds: r.children.map((c) => c.id),
    stepPoints: reductionStepQuote(points, r.children.length),
    parentPoints: points,
    contract,
    author,
    leanModule: r.leanModule,
    closureLeanName: r.closureLeanName,
  });
}
// The raw ledger is immutable evidence. A revoked prerequisite can put payments back on hold.
export function settleReductions(l) {
  if (!l.reductions?.length) return l;
  const rejected = new Set(l.revocations.map((x) => x.pr)),
    relations = l.reductions,
    byChild = new Map(),
    first = new Map(),
    rows = [];
  for (const r of relations) for (const id of r.childIds) byChild.set(id, r);
  for (const a of l.awards
    .filter((x) => !rejected.has(x.pr))
    .slice()
    .sort(
      (a, b) =>
        Date.parse(a.awardedAt) - Date.parse(b.awardedAt) || a.pr - b.pr,
    )) {
    if (first.has(a.problemId)) continue;
    const copy = { ...a, quotedPoints: a.quotedPoints ?? a.points };
    first.set(a.problemId, copy);
    rows.push(copy);
    let id = a.problemId;
    for (let depth = 0; byChild.has(id) && depth < 100; depth++) {
      const r = byChild.get(id);
      if (
        first.has(r.parentId) ||
        !r.childIds.every(
          (k) => first.has(k) && first.get(k).polarity !== "disproof",
        )
      )
        break;
      const declared = reductionClosureAward(
        r.childIds.map(() => r.stepPoints),
      );
      const author = r.author;
      const closure = {
        problemId: r.parentId,
        issue: null,
        pr: author?.pr ?? a.pr,
        login: author?.login ?? null,
        userId: author?.userId ?? null,
        agent: "Reduction",
        model: null,
        points: author ? declared : 0,
        quotedPoints: declared,
        polarity: "proof",
        helpers: [],
        awardedAt: a.awardedAt,
        mergeCommit: a.mergeCommit,
        closure: true,
        reductionId: r.id,
        closureLeanName: r.leanModule + "." + r.closureLeanName,
        children: r.childIds.map((k) => ({ id: k, pr: first.get(k).pr })),
        attributionPr: author?.pr ?? null,
      };
      rows.push(closure);
      first.set(r.parentId, closure);
      id = r.parentId;
    }
  }
  const released = (r, seen = new Set()) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return (
      r.childIds.every(
        (k) => first.has(k) && first.get(k).polarity !== "disproof",
      ) &&
      (!byChild.has(r.parentId) || released(byChild.get(r.parentId), seen))
    );
  };
  for (const row of rows) {
    const r = byChild.get(row.problemId);
    if (!r) continue;
    const held =
      row.polarity === "disproof"
        ? !!r.author && row.userId === r.author.userId
        : !released(r);
    if (held) {
      row.heldPoints = row.quotedPoints;
      row.points = 0;
      row.helpers = (row.helpers || []).map((h) => ({
        ...h,
        heldPoints: h.points,
        points: 0,
      }));
    }
  }
  return { ...l, awards: rows, rawAwards: l.awards };
}
export function resolved(l, id) {
  const projected = settleReductions(l);
  return projected.awards.some(
    (a) =>
      a.problemId === id &&
      (a.closure || !l.revocations.some((r) => r.pr === a.pr)),
  );
}
