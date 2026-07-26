// server/routes/goal.js
const express = require('express');
const { buildSeedGoal } = require('../seedData');

const router = express.Router();

router.post('/', (req, res) => {
  try {
    const { targetName, targetCost, monthlySaving } = req.body;
    // Use your original calculation if you had one, else use buildSeedGoal
    const saving = monthlySaving || 1713;
    const cost = Number(targetCost) || 6000;
    const name = targetName || 'Nike Shoes';
    const goal = buildSeedGoal(name, cost, saving);
    res.json(goal);
  } catch (error) {
    console.error('Error in goal:', error);
    res.status(500).json({ error: 'Failed to calculate goal' });
  }
});

module.exports = router;