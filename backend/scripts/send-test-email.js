// Sends a real email through Resend so the key, sender and domain can be
// verified without creating an account first.
//
//   npm run test-email -- you@example.com        (from the repo root)
//   npm run test-email -- you@example.com        (from ./backend)
//
// Requires RESEND_API_KEY and a MAIL_FROM on a verified Resend domain. Local
// values come from backend/.env; on Render run it from the service shell or
// export the same variables first.

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const { sendTestEmail, emailConfigStatus } = require("../mailer");

const to = (process.argv[2] || "").trim();

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

if (!to) fail("Usage: npm run test-email -- you@example.com");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  fail(`"${to}" does not look like an email address.`);
}

const status = emailConfigStatus();
console.log(`Provider: ${status.provider}`);
console.log(`From:     ${status.from}`);
if (status.warning) console.warn(`Warning:  ${status.warning}`);

if (status.provider !== "resend") {
  fail("RESEND_API_KEY is not set, so nothing can actually be delivered.");
}

sendTestEmail(to)
  .then((result) => {
    console.log(`OK: Resend accepted the message${result.id ? ` (id: ${result.id})` : ""}.`);
    console.log("Check the inbox, then Resend -> Emails -> status should be delivered.");
  })
  .catch((err) => fail(err.message));
