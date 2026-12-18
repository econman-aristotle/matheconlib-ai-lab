export function hasPendingCredit(entry) {
  if (entry.draft || !Number.isSafeInteger(entry.points) || entry.points <= 0) return false;
  return entry.status === "pending" ||
    (entry.status === "revise" && Number.isSafeInteger(entry.reviewRun) && entry.reviewRun > 0 &&
      typeof entry.reviewedAt === "string" && Number.isFinite(Date.parse(entry.reviewedAt)));
}
