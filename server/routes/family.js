// server/routes/family.js
const express = require('express');
const { analyzeFamily } = require('../lib/familyAnalyzer');
const { SEED_FAMILY } = require('../seedData');

const router = express.Router();

function transformFamilyResult(raw) {
  // raw from analyzeFamily: { success, members, overlapGroups, recommendations, monthlySavings, yearlySavings }
  // We need to build members: { name, avatar, count, monthly, accent }
  // and overlaps: { service, members: [{name, price, plan}], recommendation, saving }

  const members = raw.members.map(m => ({
    name: m.name,
    avatar: m.name[0],
    count: m.subscriptions ? m.subscriptions.length : 0,
    monthly: m.subscriptions ? m.subscriptions.reduce((sum, s) => sum + (s.monthlyAmount || 0), 0) : 0,
    accent: 'purple', // default, could be dynamic
  }));

  const overlaps = raw.overlapGroups.map(group => ({
    service: group.subscription,
    members: group.members.map(item => ({
      name: item.member,
      price: item.monthlyAmount || 0,
      plan: item.plan || 'Standard',
    })),
    recommendation: group.recommendation || 'Consolidate this service',
    saving: group.members.slice(1).reduce((sum, item) => sum + (item.monthlyAmount || 0), 0),
  }));

  // If no overlaps, use seed as fallback
  if (overlaps.length === 0) {
    return SEED_FAMILY;
  }

  return {
    members,
    overlaps,
    monthlySaving: raw.monthlySavings || SEED_FAMILY.monthlySaving,
    yearlySaving: raw.yearlySavings || SEED_FAMILY.yearlySaving,
  };
}

router.post('/', async (req, res) => {
  try {
    const { members } = req.body || {};
    if (!members || !Array.isArray(members)) {
      // If no members provided, use the seed members' transactions from the JSON files.
      // For hackathon, we'll load the sample data.
      const adityaData = require('../../client/public/seed/aditya-sms.json');
      const momData = require('../../client/public/seed/mom-sms.json');
      const dadData = require('../../client/public/seed/dad-sms.json');
      const membersArray = [
        { name: 'Aditya', transactions: adityaData.aditya.transactions },
        { name: 'Mom', transactions: momData.mom.transactions },
        { name: 'Dad', transactions: dadData.dad.transactions },
      ];
      const raw = await analyzeFamily(membersArray);
      const transformed = transformFamilyResult(raw);
      return res.json(transformed);
    }

    const raw = await analyzeFamily(members);
    const transformed = transformFamilyResult(raw);
    res.json(transformed);
  } catch (error) {
    console.error('Error in family:', error);
    res.json(SEED_FAMILY);
  }
});

module.exports = router;