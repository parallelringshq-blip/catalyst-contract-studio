import type { ReactNode } from "react";
import { TEMPLATES, type TemplateId } from "@/lib/contract-templates";

type Props = {
  template: TemplateId;
  fields: Record<string, string>;
  signedName?: string | null;
  signedAt?: string | null;
  highlight?: boolean;
};

const growthItems = [
  "n8n and GoHighLevel — your agentic systems, built for you",
];
const businessItems = [
  "20+ proven closing results and deal breakdowns to learn from",
  "n8n, GoHighLevel and Claude Code — your full agentic systems build",
];
const sharedItems = [
  "Apollo, landline remover, Telnyx and Apify — cold SMS stack, ready to run",
  "AgenticMyze white-label access — run it under your own brand",
  "Instantly, Zapmail, Apollo and MillionVerifier — cold email stack, ready to run",
  "One power dialer for cold calling",
  "A done-for-you website for your company",
  "Stripe payment access — collect payments and keep 100%",
];

function H({ n, children }: { n: number; children: ReactNode }) {
  return <h3 className="mt-7 mb-2 text-base font-bold text-primary">{n}. {children}</h3>;
}
function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="my-3 rounded-md border-l-4 border-primary bg-accent p-4">
      <p className="mb-1 font-semibold text-accent-foreground">{title}</p>
      <div className="text-sm">{children}</div>
    </div>
  );
}
function Ul({ items }: { items: string[] }) {
  return <ul className="ml-5 list-disc space-y-1">{items.map((i) => <li key={i}>{i}</li>)}</ul>;
}

export function ContractDocument({ template, fields, signedName, signedAt, highlight = true }: Props) {
  const t = TEMPLATES[template];
  const isPlan = t.premium;
  const isInstall = template !== "full";
  const V = ({ k }: { k: string }) => {
    const v = fields[k]?.trim();
    const label = t.fields.find((f) => f.key === k)?.label ?? k;
    if (v) return <span className={highlight ? "rounded bg-highlight px-1 font-medium" : "font-medium"}>{v}</span>;
    return <span className="rounded bg-highlight px-1 text-muted-foreground italic">[{label}]</span>;
  };
  const rows: [string, ReactNode][] = isPlan
    ? [["Plan", t.planName], ["Total price", t.price], ["Payment plan", <V k="PaymentPlan" />], ["Installment amount", <V k="InstallmentAmount" />], ["Number of installments", <V k="NumberOfInstallments" />], ["Installment due dates", <V k="InstallmentDueDates" />], ["Program duration", <V k="ProgramDuration" />], ["Batch start date", <V k="BatchStartDate" />], ["Student's niche", <V k="Niche" />], ["Client acquisition method", <V k="ClientAcquisitionMethod" />], ["Guarantee", <V k="GuaranteeDetails" />]]
    : isInstall
      ? [["Package", <V k="PackageName" />], ["Total price", <V k="TotalPrice" />], ["Payment plan", <V k="PaymentPlan" />], ["Installment amount", <V k="InstallmentAmount" />], ["Number of installments", <V k="NumberOfInstallments" />], ["Installment due dates", <V k="InstallmentDueDates" />], ["Program duration", <V k="ProgramDuration" />], ["Batch start date", <V k="BatchStartDate" />], ["Guarantee", <V k="GuaranteeDetails" />]]
      : [["Package", <V k="PackageName" />], ["Total price", <V k="TotalPrice" />], ["Payment", "Full payment, one time"], ["Program duration", <V k="ProgramDuration" />], ["Batch start date", <V k="BatchStartDate" />], ["Guarantee", <V k="GuaranteeDetails" />]];

  let n = 0;
  const next = () => ++n;
  const pay = isInstall ? "paying all installments on time" : "making the full payment on time";

  return (
    <article className="contract-doc mx-auto max-w-[800px] bg-card px-10 py-10 text-[14px] leading-relaxed text-card-foreground shadow-doc">
      <header className="flex items-center gap-4 border-b-2 border-primary pb-4">
        <div className="flex size-12 items-center justify-center rounded-md bg-primary text-lg font-black text-primary-foreground">AM</div>
        <div>
          <p className="text-xl font-black tracking-widest text-primary">AGENTIC MYZE</p>
          <p className="text-xs text-muted-foreground">AgenticMyze — A Sub-Branch of Appoint Funnels (The SR Innovations Worldwide Limited, 16371735)</p>
        </div>
      </header>
      <h1 className="mt-8 text-center text-2xl font-black tracking-wide">STUDENT ENROLLMENT AGREEMENT</h1>
      <p className="text-center font-semibold text-primary">AgenticMyze Program{isPlan ? ` — ${t.planName} Plan` : ""}</p>
      <p className="mt-2 text-center">Date of Signing: <V k="SigningDate" /></p>

      <H n={next()}>Parties</H>
      <p>This Agreement is made on <V k="SigningDate" /> between:</p>
      <ul className="my-2 ml-5 list-disc space-y-1">
        <li>AgenticMyze, a sub-branch of Appoint Funnels, operated by The SR Innovations Worldwide Limited (16371735), represented by Ziauddin Shah (the "Company"); and</li>
        <li><V k="StudentName" />, residing in <V k="StudentAddress" /> (the "Student").</li>
      </ul>
      <p>{isPlan ? `The Student is enrolling in the ${t.planName} plan of the AgenticMyze program and agrees to the terms of this Agreement.` : "The Student is enrolling in the AgenticMyze program under the package selected below and agrees to the terms of this Agreement."}</p>

      <H n={next()}>{isPlan ? "Plan" : "Package"} and Payment Details</H>
      <table className="w-full border-collapse text-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-b border-border">
              <td className="w-1/3 bg-muted px-3 py-2 font-semibold">{k}</td>
              <td className="px-3 py-2">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {isPlan ? (
        <>
          <H n={next()}>What the Plan Includes</H>
          <p>The {t.planName} plan includes the items below. Items marked "Included in plan" are provided as part of the plan price and are not charged separately.</p>
          <table className="mt-2 w-full border-collapse text-sm">
            <thead><tr className="bg-primary text-primary-foreground"><th className="px-3 py-2 text-left">What the plan includes</th><th className="px-3 py-2 text-right">Amount</th></tr></thead>
            <tbody>
              <tr className="border-b border-border"><td className="px-3 py-2">Complete consultation — offer to sales-call closing, every live class included</td><td className="px-3 py-2 text-right">{t.price}</td></tr>
              {[...(template === "business" ? businessItems : growthItems), ...sharedItems].map((i) => (
                <tr key={i} className="border-b border-border"><td className="px-3 py-2">{i}</td><td className="px-3 py-2 text-right text-muted-foreground">Included in plan</td></tr>
              ))}
              <tr className="bg-muted font-bold"><td className="px-3 py-2">TOTAL PLAN PRICE</td><td className="px-3 py-2 text-right">{t.price}</td></tr>
            </tbody>
          </table>
          <Box title="Tools are for ONE client acquisition method only">The plan lists tool stacks for cold SMS, cold email and cold calling. The Student does not receive the tools for all of them. The Student receives the tools for only one client acquisition method, chosen together with the Company based on the Student's niche. The chosen method is written in Section 2. Any change needs the Company's written approval.</Box>
        </>
      ) : (
        <>
          <H n={next()}>What the Student Receives</H>
          <p>The Student receives the classes, tools, support and other benefits listed in the selected package, including daily classes, access to the approved tools, company testimonials, and sales call reviews. The Student understands that this training and these tools have a real cost to the Company.</p>
        </>
      )}

      <H n={next()}>Student Commitments</H>
      <Ul items={["Take the class every day, on time, and take part fully.", "Complete every task by the time given. Late or missing tasks can delay results and may affect the guarantee.", "Client hunting: be ready to give 6 to 7 hours every day to cold calling, to reach prospects and get clients.", "Follow the approved scripts, process and communication rules of AgenticMyze.", "Be honest. Do not lie, do not make excuses, and never report fake work, fake calls or fake results.", "Communicate politely and professionally with the team and with all prospects.", "Share sales calls for review when asked, and apply the feedback."]} />

      <H n={next()}>{isInstall ? "Payments and Installments" : "Payment"}</H>
      <Ul items={isInstall
        ? ["If the Student pays in full, the full amount is due before the program starts.", "If the Student chooses installments, every installment must be paid on time, on the due dates stated above.", "If an installment is late, the Company may pause the Student's access to classes, tools and support, and the guarantee is suspended, until the payment is made.", "All payments are made to the Company's approved payment methods only."]
        : ["The Student pays the full amount in one payment, before the program starts.", "If the full payment is not made by the due date, the Company may delay the Student's access to classes, tools and support until the payment is made.", "All payments are made to the Company's approved payment methods only."]} />

      <H n={next()}>Guarantee</H>
      <p>The guarantee for the Student's {isPlan ? "plan" : "package"} is: <V k="GuaranteeDetails" />.</p>
      <p className="mt-2">The guarantee applies only while the Student meets the commitments in Section 4, which means attending daily classes, completing tasks on time, giving 6 to 7 hours daily to cold calling, and {pay}.</p>
      <Box title="If the guarantee is not met">The amount paid is not refundable. However, the Student will continue to receive, free of charge, classes, access to {isPlan ? "the tools of the chosen client acquisition method" : "tools"} and sales call reviews from the Company until the Student gets the results.</Box>

      {isPlan && (
        <>
          <H n={next()}>Tool Access and Third-Party Terms</H>
          <Ul items={["Tool access is for the Student's own use during the program and for the chosen client acquisition method only.", "The Student must not share logins, accounts or access with anyone else.", "Third-party tools (such as n8n, GoHighLevel, Apollo, Telnyx, Apify, Instantly, Zapmail, MillionVerifier and Stripe) follow their own terms and policies. The Company is not responsible for their outages or changes.", "The done-for-you website is built using the information and content the Student provides on time.", "White-label access lets the Student run AgenticMyze systems under their own brand, for their own clients only. The Student must not resell or share the Company's training material.", "The Student is responsible for their own Stripe account terms, taxes and legal compliance.", "The Company may suspend tool access if the Student breaches this Agreement."]} />
        </>
      )}

      <H n={next()}>Confidentiality and Ownership</H>
      <Ul items={["The classes, systems, scripts, tools, recordings, templates and results shown by the Company are confidential and belong to the Company.", "The Student must not copy, record, share, sell or teach them to any other person or company without written permission from the Company.", "The Company does not want to expose its systems, and the Student agrees to protect them."]} />

      <H n={next()}>No Cancellation After Signing</H>
      <p>The Student is free to take time, ask questions and think carefully before signing. After signing, this Agreement cannot be cancelled and the amount paid is not refundable, because the training starts immediately, it costs the Company a lot, and the Company must protect its systems. This applies to the extent allowed by law.</p>

      <H n={next()}>Breach and Remedies</H>
      <p>Serious breaches include missing payments, sharing the Company's material{isPlan ? " or tool access" : ""}, fake work or fake results, lying, and repeatedly missing classes or tasks. If a breach happens, the Company may pause or end the Student's access to classes, tools and support, and may take legal action to protect its rights and recover any unpaid amount through the courts and legal authorities of Pakistan, the United Kingdom, or any other place where it is lawful to do so.</p>

      <H n={next()}>Governing Law and General Terms</H>
      <Ul items={["This Agreement is governed by the applicable laws of the United Kingdom, where The SR Innovations Worldwide Limited is registered, and of Pakistan, where the Student lives.", "Both parties will first try to solve any disagreement through honest discussion.", "If any part of this Agreement is found invalid, the rest remains in force.", "This Agreement is the full agreement between the parties and can be changed only in writing, signed by both parties.", "A signed electronic or scanned copy is as valid as the original."]} />

      <H n={next()}>Acceptance of Terms and Policies</H>
      <Box title="Compulsory">By signing this Agreement, the Student accepts all the terms and conditions of AgenticMyze, and agrees to the Appoint Funnels Privacy Policy and Terms of Service. The Student will not violate any of them.</Box>

      <H n={next()}>Student Declaration</H>
      <Box title="Declaration and Oath">
        <p>I swear to Allah that I join this program with good intentions, to learn and to build my own income. I will attend class every day, complete every task on time, and give 6 to 7 hours every day to cold calling. I will {isInstall ? "pay every installment on time" : "make my payment on time"}. I will not make excuses, I will not lie, and I will follow the rules of the program. I understand that my results depend on my own hard work.</p>
        <p className="mt-2">I am signing this Agreement in my full senses, and I accept the terms and conditions of AgenticMyze.</p>
      </Box>

      <H n={next()}>Signatures</H>
      <p>By signing below, both parties agree to all the terms of this Agreement.</p>
      <div className="mt-6 grid grid-cols-2 gap-8">
        <div className="border-t-2 border-foreground pt-2">
          <p className="font-signature text-2xl text-primary">Ziauddin Shah</p>
          <p className="font-semibold">Ziauddin Shah</p>
          <p className="text-sm text-muted-foreground">Owner + Managing Director</p>
          <p className="text-sm">Date: <V k="SigningDate" /></p>
        </div>
        <div className="border-t-2 border-foreground pt-2">
          <p className="font-signature min-h-8 text-2xl text-primary">{signedName ?? ""}</p>
          <p className="font-semibold"><V k="StudentName" /></p>
          <p className="text-sm text-muted-foreground">Student</p>
          <p className="text-sm">Date: {signedAt ? new Date(signedAt).toLocaleDateString() : <V k="SigningDate" />}</p>
          {signedAt && <p className="mt-1 text-xs text-primary">✓ Terms accepted &amp; signed electronically</p>}
        </div>
      </div>
      <footer className="mt-10 border-t border-border pt-3 text-center text-xs text-muted-foreground">AgenticMyze — A Sub-Branch of Appoint Funnels · Confidential — Student Enrollment Agreement</footer>
    </article>
  );
}
