// server/routes/cascade.js
const express = require("express");
const router = express.Router();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

router.post("/", async (req, res) => {
  const { subscriptions } = req.body || {};

  if (!Array.isArray(subscriptions) || subscriptions.length === 0) {
    return res.status(400).json({ error: "subscriptions array is required" });
  }

  const prompt = `You are a financial AI building a "money leak cascade" dashboard.
Return ONLY valid JSON matching this shape:
{
  "steps": [{
      "subscription": "string (merchant name)",
      "decision": "cancel" | "keep" | "downgrade",
      "explanation": "one short sentence (max 15 words) why we recommend this dashboard action",
      "monthlySavings": number
  }],
  "yearProjection": number
}

Rules & Real-World Pricing Context for India:
- STEALTH HIKES: Adobe jumping to ₹4293 MUST be "cancel". Savings = 4293.
- DOWNGRADES (Netflix): If Netflix is ₹499 or ₹649, recommend "downgrade" to the Basic ₹199 plan. 'monthlySavings' = (Current Amount - 199).
- ZOMBIE/OVERLAPS: If you see Hotstar Premium or Prime Video that overlaps with a family member, recommend "cancel". Savings = full amount.
- ANNUALS: For LinkedIn/Times Prime, evaluate their MONTHLY equivalent cost.
- 'monthlySavings' MUST be 0 for "keep". 
- 'yearProjection' MUST equal the sum of all 'monthlySavings' multiplied by 12.

Subscriptions to analyze:
${JSON.stringify(subscriptions, null, 2)}`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "{}";
    const parsed = JSON.parse(rawText.replace(/```json|```/g, "").trim());

    let running = 0;
    const steps = (parsed.steps || []).map((step) => {
      if (step.decision !== "keep") running += step.monthlySavings || 0;
      return { ...step, runningTotal: running };
    });

    res.json({ steps, yearProjection: parsed.yearProjection ?? running * 12 });
  } catch (err) {
    console.error("cascade error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;