import { describe, expect, it } from "vitest";
import { escapeContractValue, renderContractDocument } from "@/lib/contract-document-rendering";

describe("contract field substitution", () => {
  it("escapes student input rather than allowing injected HTML", () => {
    expect(escapeContractValue('<script>"a" & \'b\'</script>')).toBe("&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;");
  });
  it("uses the existing acquisition-method field in imported templates", () => {
    const result = renderContractDocument("growth", { ClientAcquisitionMethod: "Cold email" });
    expect(result).toContain("Cold email");
    expect(result).not.toContain("{{ClientAcquisitionMethod}}");
  });
  it("substitutes only the original placeholder and preserves an empty value", () => {
    expect(renderContractDocument("plans", { StudentName: "Ali <Khan>" })).toContain("Ali &lt;Khan&gt;");
    expect(renderContractDocument("plans", {})).toContain("{{StudentName}}");
  });
  it("keeps the signing date separate from the student's electronic signing date", () => {
    const result = renderContractDocument("full", { SigningDate: "2026-12-06" }, "Ali Khan", "2026-12-07T10:00:00Z");
    expect(result).toContain("2026-12-06");
    expect(result).toContain("2026-12-07");
    expect(result).toContain("Ali Khan");
  });
  it("imports the new Growth Catalyst full-payment wording and fixed guarantee", () => {
    const result = renderContractDocument("growth-full", { ProgramDuration: "3 months" });
    expect(result).toContain("Growth Catalyst Plan — Full Advance Payment");
    expect(result).toContain("1 client guaranteed");
    expect(result).toContain("TOTAL PLAN PRICE");
    expect(result).toContain("3 months");
    expect(result).not.toContain("{{ProgramDuration}}");
  });
  it("imports the new Business Catalyst installment terms and fills every payment field", () => {
    const result = renderContractDocument("business-plans", {
      PaymentPlan: "3 monthly installments",
      InstallmentAmount: "Rs 20,000",
      NumberOfInstallments: "3",
      InstallmentDueDates: "1 Jan, 1 Feb, 1 Mar",
    });
    expect(result).toContain("Business Catalyst Plan — Payment Plans Available");
    expect(result).toContain("20+ proven closing results and deal breakdowns to learn from");
    expect(result).toContain("I will pay every installment on time.");
    expect(result).toContain("3 monthly installments");
    expect(result).toContain("Rs 20,000");
    expect(result).toContain("1 Jan, 1 Feb, 1 Mar");
  });
  it("fills the single-brace guarantee placeholder in the original Growth Catalyst document", () => {
    const result = renderContractDocument("growth", { GuaranteeDetails: "1 client guaranteed" });
    expect(result).not.toContain("{GuaranteeDetails}");
    expect(result).toContain("1 client guaranteed");
  });
});
