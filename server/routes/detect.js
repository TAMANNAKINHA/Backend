// server/routes/detect.js
const express = require('express');
const { detectSubscriptions } = require('../lib/subscriptionDetector');
const { SEED_DETECTION } = require('../seedData');

const router = express.Router();

/**
 * Transform the raw detection result into the frontend's expected shape.
 * Adds a hikeAlert if a price hike is detected.
 */
function transformDetection(raw) {
  // raw structure from detectSubscriptions: { subscriptions: [...], ignored: [...] }
  // Each sub: { merchant, monthlyAmount, status, callType, reason, ... }
  const subscriptions = raw.subscriptions.map((sub, index) => ({
    id: String(index + 1),
    name: sub.merchant || 'Unknown',
    price: sub.monthlyAmount || 0,
    oldPrice: sub.oldPrice || undefined, // if available
    plan: 'Standard', // default; could be extracted if needed
    category: 'Subscription',
    tag: sub.status === 'cancel' ? 'Review' : 'Keep',
    member: 'Aditya', // hardcode for now; could be from request
  }));

  // Look for a price hike: if any subscription has an oldPrice and newPrice > oldPrice
  let hikeAlert = null;
  const hiked = raw.subscriptions.find(s => s.oldPrice && s.monthlyAmount > s.oldPrice);
  if (hiked) {
    hikeAlert = {
      name: hiked.merchant,
      oldPrice: hiked.oldPrice,
      newPrice: hiked.monthlyAmount,
      increasePct: Math.round(((hiked.monthlyAmount - hiked.oldPrice) / hiked.oldPrice) * 100),
    };
  }

  // If no hike detected but we have a fallback, use the seed's hikeAlert
  if (!hikeAlert && SEED_DETECTION.hikeAlert) {
    // Optionally use seed as fallback, but better to keep real data.
    // For hackathon, we might inject a known hike.
    // We'll keep the real data and if no hike, we'll leave as null.
    // The UI will handle missing hike by not showing the alert.
  }

  return {
    subscriptions,
    hikeAlert, // may be null
  };
}

router.post('/', async (req, res) => {
  try {
    const { userId } = req.body || {};
    // Call the existing detection logic (which handles Gemini + fallback)
    // It expects transactions; we need to fetch them from somewhere.
    // For now, we'll use the seed transactions from the frontend's aditya-sms.json?
    // The original detect.js expected transactions in the request.
    // We can read from the seed files if needed.

    // Since your original detect.js used the request body's transactions,
    // we'll assume the frontend sends transactions.
    const { transactions } = req.body;
    if (!transactions || !Array.isArray(transactions)) {
      // Fallback: use the sample data from aditya-sms.json
      // For hackathon, we'll load the sample data from the seed files.
      const sampleData = require('../../client/public/seed/aditya-sms.json'); // adjust path
      const raw = await detectSubscriptions(sampleData.aditya.transactions);
      const transformed = transformDetection(raw);
      return res.json(transformed);
    }

    const raw = await detectSubscriptions(transactions);
    const transformed = transformDetection(raw);
    res.json(transformed);
  } catch (error) {
    console.error('Error in detect:', error);
    // Fallback to static seed
    res.json(SEED_DETECTION);
  }
});

module.exports = router;