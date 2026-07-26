const twilio = require("twilio");

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

const hasValidCredentials =
  accountSid &&
  authToken &&
  accountSid.startsWith("AC") &&
  accountSid !== "your_twilio_account_sid_here";

if (!hasValidCredentials) {
  console.warn(
    "Twilio not configured (or still using placeholder .env values) — /api/call will fall back to simulated mode for every request."
  );
}

const client = hasValidCredentials ? twilio(accountSid, authToken) : null;

module.exports = client;