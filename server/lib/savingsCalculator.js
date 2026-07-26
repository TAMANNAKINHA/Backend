function calculateSavings(recommendations) {
  const monthlySavings = recommendations.reduce(
    (sum, recommendation) => sum + recommendation.monthlySaving,
    0
  );

  return {
    monthlySavings,
    yearlySavings: monthlySavings * 12,
  };
}

module.exports = {
  calculateSavings,
};