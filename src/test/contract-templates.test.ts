import { describe, expect, it } from "vitest";
import { TEMPLATES, isUnlocked, contractTitle } from "@/lib/contract-templates";

describe("template locking", () => {
  it("keeps Catalyst templates locked before 10 contracts", () => {
    expect(isUnlocked(TEMPLATES.growth, 9)).toBe(false);
    expect(isUnlocked(TEMPLATES.business, 9)).toBe(false);
  });
  it("unlocks Catalyst templates at 10 contracts", () => {
    expect(isUnlocked(TEMPLATES.growth, 10)).toBe(true);
  });
  it("standard templates are always open", () => {
    expect(isUnlocked(TEMPLATES.full, 0)).toBe(true);
  });
  it("names saved agreements after the student", () => {
    expect(contractTitle("Ali Khan")).toBe("Agreement between AgenticMyze and Ali Khan");
  });
});
