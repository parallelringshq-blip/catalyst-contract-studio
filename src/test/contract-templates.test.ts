import { describe, expect, it } from "vitest";
import { TEMPLATE_LIST, TEMPLATES, contractTitle } from "@/lib/contract-templates";

describe("template access", () => {
  it("offers all six current agreements without a contract-count limit", () => {
    expect(TEMPLATE_LIST.map((template) => template.id)).toEqual([
      "full",
      "plans",
      "growth",
      "growth-full",
      "business-full",
      "business-plans",
    ]);
    expect(TEMPLATE_LIST.every((template) => !template.legacy)).toBe(true);
  });
  it("keeps the original Business Catalyst document available for existing agreements", () => {
    expect(TEMPLATES.business.legacy).toBe(true);
    expect(TEMPLATES.business.price).toBe("Rs 59,999");
  });
  it("names saved agreements after the student", () => {
    expect(contractTitle("Ali Khan")).toBe("Agreement between AgenticMyze and Ali Khan");
  });
});
