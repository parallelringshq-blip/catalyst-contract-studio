import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, FilePen, FileText, Send } from "lucide-react";
import { getStats } from "@/lib/contracts.functions";
import { TEMPLATES } from "@/lib/contract-templates";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";

export const statsQuery = queryOptions({ queryKey: ["contracts"], queryFn: () => getStats() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Contract Generator — AgenticMyze" },
      { name: "description", content: "Create, send and sign AgenticMyze student agreements." },
      { property: "og:title", content: "AgenticMyze Contract Generator" },
      { property: "og:description", content: "Create, send and e-sign AgenticMyze student agreements." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(statsQuery),
  component: Home,
});

const groups = [
  { name: "Standard Agreement", description: "Custom package and payment details", full: TEMPLATES.full, plan: TEMPLATES.plans },
  { name: "Growth Catalyst", description: "Rs 40,000 · 1 client guaranteed", full: TEMPLATES["growth-full"], plan: TEMPLATES.growth },
  { name: "Business Catalyst", description: "Rs 59,999 · 2 clients guaranteed", full: TEMPLATES["business-full"], plan: TEMPLATES["business-plans"] },
];

function Home() {
  const { data } = useSuspenseQuery(statsQuery);

  return (
    <div className="min-h-screen bg-background">
      <WorkspaceHeader />
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">AgenticMyze Portal</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Contract Generator</h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">Create and send student enrollment agreements.</p>
          </div>
          <p className="text-sm text-muted-foreground">{data.count} agreement{data.count === 1 ? "" : "s"}</p>
        </div>

        <section className="mt-8 overflow-hidden rounded-2xl border bg-card" aria-labelledby="new-agreement">
          <div className="border-b px-5 py-4 sm:px-6">
            <h2 id="new-agreement" className="font-semibold">Start a new agreement</h2>
            <p className="mt-1 text-sm text-muted-foreground">Choose a package and payment option. Every template is available.</p>
          </div>
          <div className="divide-y">
            {groups.map((group) => (
              <div key={group.name} className="grid gap-4 px-5 py-5 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary"><FileText className="size-5" /></span>
                  <div><h3 className="font-medium">{group.name}</h3><p className="mt-0.5 text-sm text-muted-foreground">{group.description}</p></div>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  {[group.full, group.plan].map((template) => (
                    <Link
                      key={template.id}
                      to="/new/$template"
                      params={{ template: template.id }}
                      search={{ payment: template.payment }}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium transition-colors hover:border-primary hover:bg-accent hover:text-accent-foreground"
                    >
                      {template.payment === "full" ? "Full payment" : "Payment plan"}<ArrowRight className="size-4" />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="agreements" className="mt-8 scroll-mt-6 overflow-hidden rounded-2xl border bg-card" aria-labelledby="recent-agreements">
          <div className="border-b px-5 py-4 sm:px-6"><h2 id="recent-agreements" className="font-semibold">Recent agreements</h2></div>
          <div className="divide-y">
            {data.contracts.length === 0 && <p className="px-6 py-10 text-center text-sm text-muted-foreground">No agreements yet. Choose a template above to create one.</p>}
            {data.contracts.map((c) => (
              <Link key={c.id} to="/new/$template" params={{ template: c.template }} search={{ id: c.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 transition-colors hover:bg-muted sm:px-6">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.title}</p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{TEMPLATES[c.template as keyof typeof TEMPLATES]?.name ?? c.template} · {c.student_email || "No email"} · {new Date(c.created_at).toLocaleDateString()}</p>
                </div>
                <StatusBadge status={c.status} />
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, typeof Send]> = { signed: ["Signed", CheckCircle2], sent: ["Sent", Send], draft: ["Draft", FilePen] };
  const [label, Icon] = map[status] ?? ["Draft", FilePen];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${status === "signed" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
      <Icon className="size-3" /> {label}
    </span>
  );
}
