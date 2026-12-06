export type TemplateId = "full" | "plans" | "growth" | "business";
export type FieldDef = { key: string; label: string; placeholder?: string; type?: "text" | "date" | "textarea" };

const base: FieldDef[] = [
  { key: "StudentName", label: "Student name", placeholder: "e.g. Ali Khan" },
  { key: "StudentEmail", label: "Student email", placeholder: "student@email.com" },
  { key: "StudentAddress", label: "Student address", placeholder: "City, Country" },
  { key: "SigningDate", label: "Date of signing", type: "date" },
];
const installments: FieldDef[] = [
  { key: "PaymentPlan", label: "Payment plan", placeholder: "e.g. 3 monthly installments" },
  { key: "InstallmentAmount", label: "Installment amount", placeholder: "e.g. Rs 20,000" },
  { key: "NumberOfInstallments", label: "Number of installments", placeholder: "e.g. 3" },
  { key: "InstallmentDueDates", label: "Installment due dates", type: "textarea", placeholder: "e.g. 1 Jan, 1 Feb, 1 Mar" },
];
const program: FieldDef[] = [
  { key: "ProgramDuration", label: "Program duration", placeholder: "e.g. 3 months" },
  { key: "BatchStartDate", label: "Batch start date", type: "date" },
];
const guarantee: FieldDef = { key: "GuaranteeDetails", label: "Guarantee", type: "textarea", placeholder: "e.g. First client within 90 days" };
const pkg: FieldDef[] = [
  { key: "PackageName", label: "Package name", placeholder: "e.g. Starter" },
  { key: "TotalPrice", label: "Total price", placeholder: "e.g. Rs 40,000" },
];
const niche: FieldDef[] = [
  { key: "Niche", label: "Student's niche", placeholder: "e.g. Real estate" },
  { key: "ClientAcquisitionMethod", label: "Client acquisition method", placeholder: "Cold SMS / Cold email / Cold calling" },
];

export type Template = {
  id: TemplateId;
  name: string;
  subtitle: string;
  payment: "full" | "installment" | "both";
  premium: boolean;
  planName?: string;
  price?: string;
  fields: FieldDef[];
};

export const TEMPLATES: Record<TemplateId, Template> = {
  full: { id: "full", name: "Full Payment Agreement", subtitle: "One-time payment, any package", payment: "full", premium: false, fields: [...base, ...pkg, ...program, guarantee] },
  plans: { id: "plans", name: "Payment Plan Agreement", subtitle: "Installments, any package", payment: "installment", premium: false, fields: [...base, ...pkg, ...installments, ...program, guarantee] },
  growth: { id: "growth", name: "Growth Catalyst", subtitle: "Rs 40,000 plan", payment: "both", premium: true, planName: "Growth Catalyst", price: "Rs 40,000", fields: [...base, ...installments, ...program, ...niche, guarantee] },
  business: { id: "business", name: "Business Catalyst", subtitle: "Rs 59,999 plan", payment: "both", premium: true, planName: "Business Catalyst", price: "Rs 59,999", fields: [...base, ...installments, ...program, ...niche, guarantee] },
};

export const UNLOCK_AFTER = 10;
export const isTemplateId = (s: string): s is TemplateId => s in TEMPLATES;
export const contractTitle = (name: string) => `Agreement between AgenticMyze and ${name.trim() || "Student"}`;
export const isUnlocked = (t: Template, contractCount: number) => !t.premium || contractCount >= UNLOCK_AFTER;
