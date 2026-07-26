const { detectSubscriptions } = require("./subscriptionDetector");
const { generateRecommendations } = require("./recommendationEngine");
const { calculateSavings } = require("./savingsCalculator");

const FAMILY_GROUPS = [
  { label: "Prime", match: /prime/i },
  { label: "Netflix", match: /netflix/i },
  { label: "Hotstar", match: /hotstar/i },
  { label: "Spotify", match: /spotify/i },
  { label: "YouTube", match: /youtube/i },
];

function groupLabel(merchant) {
  const found = FAMILY_GROUPS.find((g) => g.match.test(merchant));
  return found ? found.label : merchant;
}

async function analyzeFamily(members) {
  if (!Array.isArray(members) || members.length === 0) {
    throw new Error("members array is required");
  }

  const familyMembers = [];
  const overlaps = {};

  // STEP 1: Detect subscriptions for every member
  for (const member of members) {
    const detection = await detectSubscriptions(member.transactions);

    const person = {
      name: member.name,
      subscriptions: detection.subscriptions,
    };

    familyMembers.push(person);

    // STEP 2: Build overlap map
    for (const sub of detection.subscriptions) {
      const label = groupLabel(sub.merchant);

      if (!overlaps[label]) {
        overlaps[label] = [];
      }

      overlaps[label].push({
        member: member.name,
        merchant: sub.merchant,
        monthlyAmount: sub.monthlyAmount,
        decision: sub.decision,
        explanation: sub.explanation,
      });
    }
  }

  // STEP 3: Find duplicate subscriptions
  const overlapGroups = Object.entries(overlaps)
    .filter(([_, entries]) => entries.length > 1)
    .map(([label, entries]) => ({
      subscription: label,
      members: entries,
      totalMonthlyCost: entries.reduce(
        (sum, item) => sum + (item.monthlyAmount || 0),
        0
      ),
    }));

  // STEP 4: Generate recommendations
  const recommendations = generateRecommendations(overlapGroups);

  // STEP 5: Calculate savings
  const savings = calculateSavings(recommendations);

  return {
    success: true,
    members: familyMembers,
    overlapGroups,
    recommendations,
    ...savings,
  };
}

module.exports = {
  analyzeFamily,
};