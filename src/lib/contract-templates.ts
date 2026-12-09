export type TemplateId = "full" | "plans" | "growth" | "growth-full" | "business" | "business-full" | "business-plans";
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
const catalystProgram: FieldDef[] = [{ key: "ProgramDuration", label: "Program duration", placeholder: "e.g. 3 months" }];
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
  planName?: string;
  price?: string;
  fields: FieldDef[];
  legacy?: boolean;
};

export const TEMPLATES: Record<TemplateId, Template> = {
  full: { id: "full", name: "Standard Agreement", subtitle: "Full payment", payment: "full", fields: [...base, ...pkg, ...program, guarantee] },
  plans: { id: "plans", name: "Standard Agreement", subtitle: "Payment plan", payment: "installment", fields: [...base, ...pkg, ...installments, ...program, guarantee] },
  growth: { id: "growth", name: "Growth Catalyst", subtitle: "Payment plan · Rs 40,000", payment: "both", planName: "Growth Catalyst", price: "Rs 40,000", fields: [...base, ...installments, ...program, ...niche, guarantee] },
  "growth-full": { id: "growth-full", name: "Growth Catalyst", subtitle: "Full payment · Rs 40,000", payment: "full", planName: "Growth Catalyst", price: "Rs 40,000", fields: [...base, ...catalystProgram] },
  business: { id: "business", name: "Business Catalyst (original)", subtitle: "Original combined agreement", payment: "both", planName: "Business Catalyst", price: "Rs 59,999", fields: [...base, ...installments, ...program, ...niche, guarantee], legacy: true },
  "business-full": { id: "business-full", name: "Business Catalyst", subtitle: "Full payment · Rs 59,999", payment: "full", planName: "Business Catalyst", price: "Rs 59,999", fields: [...base, ...catalystProgram] },
  "business-plans": { id: "business-plans", name: "Business Catalyst", subtitle: "Payment plan · Rs 59,999", payment: "installment", planName: "Business Catalyst", price: "Rs 59,999", fields: [...base, ...installments, ...catalystProgram] },
};

export const TEMPLATE_LIST = [TEMPLATES.full, TEMPLATES.plans, TEMPLATES.growth, TEMPLATES["growth-full"], TEMPLATES["business-full"], TEMPLATES["business-plans"]];
export const isTemplateId = (s: string): s is TemplateId => s in TEMPLATES;
export const contractTitle = (name: string) => `Agreement between AgenticMyze and ${name.trim() || "Student"}`;
