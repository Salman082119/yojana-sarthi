// backend/sms.js
// Optional SMS OTP delivery using environment variables only.
// Supported providers:
//   - Twilio:   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM
//   - Fast2SMS: FAST2SMS_API_KEY
// Falls back to console dev logging when no provider is configured.

const https = require("https");

function smsConfigStatus() {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) {
    return { provider: "twilio" };
  }
  if (process.env.FAST2SMS_API_KEY) {
    return { provider: "fast2sms" };
  }
  return { provider: "console" };
}

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return null;
}

function sendTwilio(to, message) {
  return new Promise((resolve, reject) => {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM;
    const body = new URLSearchParams({ To: to, From: from, Body: message }).toString();
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");

    const req = https.request(
      {
        hostname: "api.twilio.com",
        path: `/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          if (res.statusCode >= 200 && res.statusCode < 300) resolve({ ok: true, provider: "twilio" });
          else reject(new Error(`Twilio error ${res.statusCode}: ${data}`));
        });
      }
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

function sendFast2Sms(to, otp) {
  return new Promise((resolve, reject) => {
    const num10 = to.replace(/\D/g, "").slice(-10);
    const body = JSON.stringify({
      route: "otp",
      variables_values: otp,
      numbers: num10,
    });
    const req = https.request(
      {
        hostname: "www.fast2sms.com",
        path: "/dev/bulkV2",
        method: "POST",
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          if (res.statusCode >= 200 && res.statusCode < 300) resolve({ ok: true, provider: "fast2sms" });
          else reject(new Error(`Fast2SMS error ${res.statusCode}: ${data}`));
        });
      }
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

async function sendResetOtp(toPhone, otp) {
  const status = smsConfigStatus();
  const message = `Yojana Saarthi password reset OTP: ${otp}. Valid for 10 minutes.`;
  if (status.provider === "twilio") {
    return sendTwilio(toPhone, message);
  }
  if (status.provider === "fast2sms") {
    return sendFast2Sms(toPhone, otp);
  }
  console.log(`[DEV SMS] To ${toPhone} — OTP: ${otp} (set TWILIO_* or FAST2SMS_API_KEY for real SMS)`);
  return { ok: true, provider: "console" };
}

module.exports = { normalizePhone, smsConfigStatus, sendResetOtp };
