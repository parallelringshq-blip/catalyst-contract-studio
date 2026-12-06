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
});