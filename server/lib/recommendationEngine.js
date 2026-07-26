function generateRecommendations(overlapGroups) {
  const recommendations = [];

  for (const group of overlapGroups) {
    // Sort by monthly amount (highest first)
    const sorted = [...group.members].sort(
      (a, b) => (b.monthlyAmount || 0) - (a.monthlyAmount || 0)
    );

    const keep = sorted[0];
    const cancel = sorted.slice(1);

    recommendations.push({
      subscription: group.subscription,
      keep: keep.member,
      cancel: cancel.map((c) => c.member),
      monthlySaving: cancel.reduce(
        (sum, c) => sum + (c.monthlyAmount || 0),
        0
      ),
      reason: `Your family already pays for ${group.subscription}. One subscription is enough.`,
    });
  }

  return recommendations;
}

module.exports = {
  generateRecommendations,
};