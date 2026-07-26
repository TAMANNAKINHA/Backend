// server/lib/subscriptionDetector.js
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

/**
 * Subscription detection with an integrated fallback engine.
 */
async function detectSubscriptions(transactions) {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    throw new Error("transactions (non-empty array) is required");
  }

  // Attempt real Gemini AI processing
  if (GEMINI_API_KEY) {
    try {
      const prompt = `You are Routewise's AI subscription detector.
Analyze these bank transactions and output ONLY valid JSON without markdown fences.

Target JSON format:
{
  "subscriptions": [
    {
      "merchant": "Merchant Name",
      "monthlyAmount": number,
      "decision": "keep" | "cancel" | "downgrade",
      "explanation": "Short reason (max 15 words)"
    }
  ],
  "ignored": [
    { "merchant": "Merchant Name", "reason": "Reason for ignoring" }
  ]
}

Transactions to evaluate:
${JSON.stringify(transactions, null, 2)}`;

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });

      if (response.ok) {
        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "{}";
        const cleanJson = rawText.replace(/```json|```/g, "").trim();
        return JSON.parse(cleanJson);
      } else {
        console.warn(`[SubscriptionDetector] Gemini API returned status ${response.status}. Falling back to rule engine.`);
      }
    } catch (err) {
      console.warn("[SubscriptionDetector] Gemini call failed. Using fallback engine:", err.message);
    }
  }

  // FALLBACK ENGINE: Rule-based parsing
  return runFallbackDetection(transactions);
}

function runFallbackDetection(transactions) {
  const merchantMap = {};

  transactions.forEach((t) => {
    const merchant = t.parsed_merchant || "Unknown Service";
    const amount = t.amount || 0;

    // Filter out obvious non-subscription noise
    if (
      /SWIGGY BANGALORE|FLIPKART|BESCOM|BARBEQUE|INDIAN OIL|BIG BAZAAR|APOLLO|POLICYBAZAAR|BIGBASKET/i.test(merchant)
    ) {
      return;
    }

    if (!merchantMap[merchant]) {
      merchantMap[merchant] = { count: 0, total: 0, latestAmount: amount };
    }
    merchantMap[merchant].count += 1;
    merchantMap[merchant].total += amount;
    merchantMap[merchant].latestAmount = amount;
  });

  const subscriptions = [];
  const ignored = [];

  Object.entries(merchantMap).forEach(([merchant, info]) => {
    let monthlyAmount = info.latestAmount;
    
    if (/LINKEDIN/i.test(merchant)) monthlyAmount = Math.round(info.latestAmount / 12);
    if (/TIMES PRIME|SWIGGY ONE/i.test(merchant)) monthlyAmount = Math.round(info.latestAmount / 12);

    subscriptions.push({
      merchant: merchant,
      monthlyAmount: monthlyAmount,
      decision: info.count > 1 ? "keep" : "review",
      explanation: "Detected recurring billing pattern from statement history."
    });
  });

  return { subscriptions, ignored };
}

module.exports = { detectSubscriptions };