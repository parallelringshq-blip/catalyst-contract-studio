import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Download, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ContractDocument } from "@/components/ContractDocument";
import { WorkspaceHeader } from "@/components/WorkspaceHeader";
import { getContractByToken, signContract } from "@/lib/contracts.functions";
import { isTemplateId } from "@/lib/contract-templates";

export const Route = createFileRoute("/sign/$token")({
  loader: async ({ params }) => {
    const c = await getContractByToken({ data: { token: params.token } });
    if (!c || !isTemplateId(c.template)) throw notFound();
    return { ...c, template: c.template };
  },
  head: () => ({
    meta: [
      { title: "Review & sign your agreement — AgenticMyze" },
      { name: "description", content: "Review your AgenticMyze enrollment agreement, accept the terms and sign." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Sign your AgenticMyze agreement" },
      { property: "og:description", content: "Review, accept the terms and sign." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => <div className="p-10 text-center">Couldn't load this agreement. Please refresh.</div>,
  notFoundComponent: () => <div className="p-10 text-center">This signing link is not valid.</div>,
  component: SignPage,
});

function SignPage() {
  const c = Route.useLoaderData();
  const { token } = Route.useParams();
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [oath, setOath] = useState(false);
  const [name, setName] = useState("");
  const sign = useServerFn(signContract);
  const m = useMutation({
    mutationFn: () => sign({ data: { token, name: name.trim(), accepted: true } }),
    onSuccess: () => { toast.success("Agreement signed"); router.invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't sign"),
  });
  const signed = c.status === "signed";
  const canSign = accepted && oath && name.trim().length >= 2;

  return (
    <div className="min-h-screen bg-background pb-80">
      <WorkspaceHeader publicView />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Student agreement</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{c.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Review the original document, accept the terms and sign below.</p>
        </div>
        <div className="overflow-hidden rounded-2xl border bg-muted p-3 sm:p-5">
          <ContractDocument template={c.template} fields={c.fields} signedName={c.signed_name} signedAt={c.signed_at} />
        </div>
      </main>
      <div className="fixed inset-x-0 bottom-0 border-t bg-card shadow-doc">
        <div className="mx-auto max-w-3xl p-5">
          {signed ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-medium text-primary"><CheckCircle2 className="size-5" /> Signed by {c.signed_name} on {c.signed_at ? new Date(c.signed_at).toLocaleString() : ""}</p>
              <Button variant="outline" onClick={() => window.print()}><Download className="size-4" /> Download PDF</Button>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (canSign) m.mutate(); }}>
              <label className="flex items-start gap-3 text-sm">
                <Checkbox checked={accepted} onCheckedChange={(v) => setAccepted(v === true)} aria-label="Accept terms" className="mt-0.5" />
                <span>I have read this agreement and I accept all the terms and conditions of AgenticMyze, the Appoint Funnels Privacy Policy and Terms of Service.</span>
              </label>
              <label className="flex items-start gap-3 text-sm">
                <Checkbox checked={oath} onCheckedChange={(v) => setOath(v === true)} aria-label="Accept declaration" className="mt-0.5" />
                <span>I agree to the Student Declaration and understand this agreement cannot be cancelled after signing.</span>
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="sig">Type your full name to sign</Label>
                  <Input id="sig" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" className="font-signature text-xl" />
                </div>
                <Button type="submit" disabled={!canSign || m.isPending} size="lg"><PenLine className="size-4" /> {m.isPending ? "Signing…" : "Accept & Sign"}</Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
