/** Higher number = higher priority. Critical > High > Medium > Low */
const SEVERITY_RANK = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function compareSeverityDesc(a, b) {
  const rankA = SEVERITY_RANK[a.severity] || 0;
  const rankB = SEVERITY_RANK[b.severity] || 0;
  if (rankB !== rankA) return rankB - rankA;
  return new Date(b.createdAt) - new Date(a.createdAt);
}

function sortBySeverityDesc(incidents) {
  return [...incidents].sort(compareSeverityDesc);
}

module.exports = {
  SEVERITY_RANK,
  compareSeverityDesc,
  sortBySeverityDesc,
};
