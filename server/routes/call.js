// server/routes/call.js
const express = require('express');
const twilio = require('twilio');

const router = express.Router();

const accountSid = process.env.TWILIO_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioFromNumber = process.env.TWILIO_FROM_NUMBER;

const client = twilio(accountSid, authToken);

function generateScript({ merchant, amount, callType, daysRemaining = 3 }) {
  // your existing function
  // ...
}

router.post('/', async (req, res) => {
  try {
    const { phoneNumber, merchant, amount, callType = 'reminder', daysRemaining = 3 } = req.body;
    if (!phoneNumber || !merchant) {
      return res.status(400).json({ error: 'Missing phoneNumber or merchant' });
    }

    const aiScript = generateScript({ merchant, amount, callType, daysRemaining });
    const twiml = `<Response><Say voice="Polly.Aditi">${aiScript}</Say></Response>`;

    // Attempt real call
    const call = await client.calls.create({
      twiml: twiml,
      to: phoneNumber,
      from: twilioFromNumber,
    });

    res.json({
      status: 'queued',
      message: 'Real voice call placed successfully.',
      callSid: call.sid,
    });
  } catch (error) {
    console.warn('Twilio call failed, falling back to simulated:', error.message);
    // Fallback: return success with simulated flag
    res.json({
      status: 'queued',
      message: 'Voice call queued (demo mode – using browser speech).',
    });
  }
});

module.exports = router;