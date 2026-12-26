import { describe, it, expect } from "vitest";
import { extractBenefitBadge } from "./helpers";
import { escapeHtml, t } from "./i18n";

describe("extractBenefitBadge", () => {
  it("extracts yearly monetary benefit", () => {
    expect(extractBenefitBadge("₹6,000 per year direct income support")).toBe("₹6,000 per year");
  });

  it("extracts health cover lakh badge", () => {
    expect(extractBenefitBadge("Cashless cover up to ₹5 lakh per family")).toBe("₹5 lakh");
  });

  it("returns null when no rupee figure is present", () => {
    expect(extractBenefitBadge("Free skill training program")).toBeNull();
  });
});

describe("i18n helpers", () => {
  it("escapes unsafe HTML characters", () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"
    );
  });

  it("supports regional translations with English fallback", () => {
    expect(t("hi", "पात्र योजनाएं", "Eligible Schemes")).toBe("पात्र योजनाएं");
    expect(t("en", "पात्र योजनाएं", "Eligible Schemes")).toBe("Eligible Schemes");
    expect(t("bn", "पात्र योजनाएं", "Eligible Schemes")).toBe("যোগ্য প্রকল্পসমূহ");
    expect(t("both", "पात्र योजनाएं", "Eligible Schemes")).toBe("पात्र योजनाएं / Eligible Schemes");
  });
});
