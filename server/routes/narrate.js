// server/routes/narrate.js
const express = require('express');
const { SEED_NARRATION } = require('../seedData');

const router = express.Router();

// Helper to convert a text narrative to summary + bullets
function parseNarrative(text) {
  // Simple heuristic: split by sentences or periods.
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const summary = sentences.length > 0 ? sentences[0].trim() : text;
  const bullets = sentences.slice(1).map(s => s.trim()).filter(Boolean);
  // If no bullets, use some default.
  return { summary, bullets: bullets.length ? bullets : SEED_NARRATION.bullets };
}

router.post('/', async (req, res) => {
  try {
    const { prompt } = req.body || {};
    // Original logic: if Gemini API key exists, call Gemini; else fallback.
    // We'll keep that logic and then parse the result.
    // We'll import the original narrate logic? Actually the original narrate.js had its own Gemini call.
    // We'll replicate that here for clarity.
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

    let narrativeText = '';
    if (GEMINI_API_KEY && prompt) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
        const systemContext = `You are 'Routewise', a smart AI financial auditor...`; // your system prompt
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemContext + prompt }] }],
          }),
        });
        if (response.ok) {
          const data = await response.json();
          narrativeText = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
        }
      } catch (err) {
        console.warn('Gemini failed, using fallback');
      }
    }

    // If no narrativeText, use fallback generation (your generateFallbackNarration)
    if (!narrativeText) {
      // Use your existing fallback function
      const { generateFallbackNarration } = require('../routes/narrate'); // careful: circular? Better to duplicate.
      // For simplicity, we'll use SEED_NARRATION as fallback.
      narrativeText = SEED_NARRATION.summary + ' ' + SEED_NARRATION.bullets.join(' ');
    }

    const parsed = parseNarrative(narrativeText);
    res.json(parsed);
  } catch (error) {
    console.error('Error in narrate:', error);
    res.json(SEED_NARRATION);
  }
});

module.exports = router;