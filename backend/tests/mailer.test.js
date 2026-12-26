// tests/mailer.test.js
// Tests email provider selection (Brevo / Resend / console) and Brevo HTTP contract.

import { describe, it, expect, vi, afterEach } from "vitest";
import { createRequire } from "module";
import { EventEmitter } from "events";

const require = createRequire(import.meta.url);
const https = require("https");
const mailerPath = require.resolve("../mailer.js");

function loadMailer(env = {}) {
  delete require.cache[mailerPath];
  delete process.env.BREVO_API_KEY;
  delete process.env.RESEND_API_KEY;
  delete process.env.MAIL_FROM;
  delete process.env.NODE_ENV;
  Object.assign(process.env, env);
  return require("../mailer.js");
}

function mockHttpsResponse(statusCode, body) {
  let capturedOpts = null;
  let capturedPayload = "";
  const spy = vi.spyOn(https, "request").mockImplementation((opts, cb) => {
    capturedOpts = opts;
    const req = new EventEmitter();
    req.write = (chunk) => {
      capturedPayload += chunk;
    };
    req.end = () => {
      const res = new EventEmitter();
      res.statusCode = statusCode;
      cb(res);
      res.emit("data", body);
      res.emit("end");
    };
    return req;
  });
  return { spy, getRequest: () => ({ opts: capturedOpts, payload: capturedPayload }) };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("emailConfigStatus", () => {
  it("reports console mode when no provider key is set", () => {
    const mailer = loadMailer({ NODE_ENV: "production" });
    const status = mailer.emailConfigStatus();
    expect(status.provider).toBe("console");
    expect(status.warning).toContain("Neither BREVO_API_KEY nor RESEND_API_KEY");
  });

  it("prioritizes Brevo over Resend when both keys are set", () => {
    const mailer = loadMailer({
      BREVO_API_KEY: "xkeysib-test",
      RESEND_API_KEY: "re_test",
      MAIL_FROM: "Yojana Saarthi <owner@example.com>",
    });
    const status = mailer.emailConfigStatus();
    expect(status.provider).toBe("brevo");
    expect(status.warning).toBeNull();
  });

  it("warns when Brevo still uses Resend sandbox sender", () => {
    const mailer = loadMailer({
      BREVO_API_KEY: "xkeysib-test",
    });
    const status = mailer.emailConfigStatus();
    expect(status.provider).toBe("brevo");
    expect(status.warning).toContain("verified Brevo sender");
  });

  it("warns when Resend uses onboarding sandbox sender", () => {
    const mailer = loadMailer({ RESEND_API_KEY: "re_test" });
    const status = mailer.emailConfigStatus();
    expect(status.provider).toBe("resend");
    expect(status.warning).toContain("sandbox sender");
  });
});

describe("Brevo send path", () => {
  it("posts JSON to api.brevo.com/v3/smtp/email with api-key header", async () => {
    const mailer = loadMailer({
      BREVO_API_KEY: "xkeysib-mock-key",
      MAIL_FROM: "Yojana Saarthi <noreply@example.com>",
    });
    const mock = mockHttpsResponse(201, JSON.stringify({ messageId: "<msg-1>" }));

    const result = await mailer.sendTestEmail("user@example.com");

    expect(result).toEqual({ ok: true, id: "<msg-1>", provider: "brevo" });
    const { opts, payload } = mock.getRequest();
    expect(opts.hostname).toBe("api.brevo.com");
    expect(opts.path).toBe("/v3/smtp/email");
    expect(opts.method).toBe("POST");
    expect(opts.headers["api-key"]).toBe("xkeysib-mock-key");
    const parsed = JSON.parse(payload);
    expect(parsed.sender).toEqual({ name: "Yojana Saarthi", email: "noreply@example.com" });
    expect(parsed.to).toEqual([{ email: "user@example.com" }]);
  });

  it("rejects with Brevo error details on non-2xx response", async () => {
    const mailer = loadMailer({
      BREVO_API_KEY: "xkeysib-bad-key",
      MAIL_FROM: "Yojana Saarthi <noreply@example.com>",
    });
    mockHttpsResponse(401, JSON.stringify({ message: "Key not found" }));

    await expect(mailer.sendTestEmail("user@example.com")).rejects.toThrow("Brevo error 401");
  });
});
