import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CreditCard, CalendarClock, Lock, FileText, ArrowRight, CheckCircle2, Send, FilePen } from "lucide-react";
import { getStats } from "@/lib/contracts.functions";
import { TEMPLATES, UNLOCK_AFTER, isUnlocked, type Template } from "@/lib/contract-templates";

export const statsQuery = queryOptions({ queryKey: ["contracts"], queryFn: () => getStats() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AgenticMyze Contracts — Create student agreements" },
      { name: "description", content: "Pick a payment type and template, fill the student's details and send for e-signature." },
      { property: "og:title", content: "AgenticMyze Contracts" },
      { property: "og:description", content: "Create, send and e-sign AgenticMyze student agreements." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(statsQuery),
  component: Home,
});

function Home() {
  const { data } = useSuspenseQuery(statsQuery);
  const [payment, setPayment] = useState<"installment" | "full" | null>(null);
  const standard = payment === "full" ? TEMPLATES.full : TEMPLATES.plans;
  const list: Template[] = [standard, TEMPLATES.growth, TEMPLATES.business];

  return (
    <div className="min-h-screen">
      <header className="bg-hero text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <p className="text-sm font-semibold tracking-[0.3em] opacity-80">AGENTIC MYZE</p>
          <h1 className="mt-2 text-4xl font-black">Student Agreements</h1>
          <p className="mt-2 max-w-xl opacity-90">Choose how the student pays, pick a template, fill the details and send it for signing.</p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-4 py-1.5 text-sm">
            <FileText className="size-4" /> {data.count} contract{data.count === 1 ? "" : "s"} created
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <h2 className="text-lg font-bold">1. How is the student paying?</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {([
            ["installment", "Installments", "Split into payment plans", CalendarClock],
            ["full", "Full Payment", "One-time payment upfront", CreditCard],
          ] as const).map(([id, title, sub, Icon]) => (
            <button
              key={id}
              onClick={() => setPayment(id)}
              className={`flex items-center gap-4 rounded-xl border-2 bg-card p-6 text-left transition ${payment === id ? "border-primary shadow-doc" : "border-border hover:border-primary/50"}`}
            >
              <span className="flex size-12 items-center justify-center rounded-lg bg-accent text-primary"><Icon className="size-6" /></span>
              <span><span className="block text-lg font-bold">{title}</span><span className="text-sm text-muted-foreground">{sub}</span></span>
            </button>
          ))}
        </div>

        {payment && (
          <>
            <h2 className="mt-10 text-lg font-bold">2. Choose a template</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {list.map((t) => {
                const open = isUnlocked(t, data.count);
                const card = (
                  <div className={`relative h-full overflow-hidden rounded-xl border bg-card p-6 ${open ? "transition hover:border-primary hover:shadow-doc" : ""}`}>
                    <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary"><FileText className="size-5" /></div>
                    <p className="mt-4 text-lg font-bold">{t.name}</p>
                    <p className="text-sm text-muted-foreground">{t.subtitle}</p>
                    {open && <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">Use template <ArrowRight className="size-4" /></p>}
                    {!open && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/60 p-4 text-center backdrop-blur-[3px]">
                        <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><Lock className="size-4" /></span>
                        <p className="text-sm font-semibold">Unlocks automatically after {UNLOCK_AFTER} contracts</p>
                        <p className="text-xs text-muted-foreground">{data.count}/{UNLOCK_AFTER} done</p>
                      </div>
                    )}
                  </div>
                );
                return open ? (
                  <Link key={t.id} to="/new/$template" params={{ template: t.id }} search={{ payment }}>{card}</Link>
                ) : (
                  <div key={t.id} aria-disabled>{card}</div>
                );
              })}
            </div>
          </>
        )}

        <h2 className="mt-12 text-lg font-bold">Recent agreements</h2>
        <div className="mt-4 divide-y rounded-xl border bg-card">
          {data.contracts.length === 0 && <p className="p-6 text-sm text-muted-foreground">No agreements yet.</p>}
          {data.contracts.map((c) => (
            <Link key={c.id} to="/new/$template" params={{ template: c.template }} search={{ id: c.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-muted">
              <div className="min-w-0">
                <p className="truncate font-semibold">{c.title}</p>
                <p className="truncate text-xs text-muted-foreground">{TEMPLATES[c.template as keyof typeof TEMPLATES]?.name ?? c.template} · {c.student_email || "no email"} · {new Date(c.created_at).toLocaleDateString()}</p>
              </div>
              <StatusBadge status={c.status} />
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, typeof Send]> = { signed: ["Signed", CheckCircle2], sent: ["Sent", Send], draft: ["Draft", FilePen] };
  const [label, Icon] = map[status] ?? ["Draft", FilePen];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${status === "signed" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
      <Icon className="size-3" /> {label}
    </span>
  );
}
