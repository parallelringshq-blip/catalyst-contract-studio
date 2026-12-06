import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Download, Save, Send, Sparkles, Upload, Copy, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ContractDocument } from "@/components/ContractDocument";
import { TEMPLATES, isTemplateId, isUnlocked, contractTitle } from "@/lib/contract-templates";
import { extractInvoice, getContract, getStats, saveContract, sendContract } from "@/lib/contracts.functions";

export const Route = createFileRoute("/new/$template")({
  validateSearch: z.object({ id: z.string().optional(), payment: z.string().optional() }),
  loaderDeps: ({ search }) => ({ id: search.id }),
  loader: async ({ params, deps }) => {
    if (!isTemplateId(params.template)) throw notFound();
    const [stats, existing] = await Promise.all([getStats(), deps.id ? getContract({ data: { id: deps.id } }) : Promise.resolve(null)]);
    return { template: params.template, count: stats.count, existing };
  },
  head: () => ({
    meta: [
      { title: "Create agreement — AgenticMyze" },
      { name: "description", content: "Fill in the student details and send the agreement for signing." },
      { property: "og:title", content: "Create agreement — AgenticMyze" },
      { property: "og:description", content: "Fill in the student details and send the agreement." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => <div className="p-10 text-center">Couldn't load this agreement. <Link to="/" className="text-primary underline">Go back</Link></div>,
  notFoundComponent: () => <div className="p-10 text-center">Template not found. <Link to="/" className="text-primary underline">Go back</Link></div>,
  component: Editor,
});

function Editor() {
  const { template, count, existing } = Route.useLoaderData();
  const t = TEMPLATES[template];
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [fields, setFields] = useState<Record<string, string>>(existing?.fields ?? { SigningDate: new Date().toISOString().slice(0, 10) });
  const [id, setId] = useState<string | undefined>(existing?.id);
  const [sendOpen, setSendOpen] = useState(false);
  const [sent, setSent] = useState<{ link: string; emailed: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const signed = existing?.status === "signed";

  useEffect(() => {
    if (!existing && !isUnlocked(t, count)) navigate({ to: "/" });
  }, [existing, t, count, navigate]);

  const save = useServerFn(saveContract);
  const send = useServerFn(sendContract);
  const extract = useServerFn(extractInvoice);

  const saveM = useMutation({
    mutationFn: () => save({ data: { template, fields, ...(id ? { id } : {}) } }),
    onSuccess: (r) => { setId(r.id); qc.invalidateQueries({ queryKey: ["contracts"] }); toast.success(`Saved: ${contractTitle(fields["StudentName"] ?? "")}`); },
    onError: () => toast.error("Couldn't save. Try again."),
  });
  const sendM = useMutation({
    mutationFn: async (v: { name: string; email: string }) => {
      const s = await save({ data: { template, fields: { ...fields, StudentName: v.name, StudentEmail: v.email }, ...(id ? { id } : {}) } });
      setId(s.id);
      return send({ data: { id: s.id, name: v.name, email: v.email, origin: window.location.origin } });
    },
    onSuccess: (r, v) => { setFields((f) => ({ ...f, StudentName: v.name, StudentEmail: v.email })); setSent(r); qc.invalidateQueries({ queryKey: ["contracts"] }); },
    onError: () => toast.error("Couldn't send. Check the email and try again."),
  });
  const aiM = useMutation({
    mutationFn: (image: string) => extract({ data: { image, keys: t.fields.map((f) => f.key) } }),
    onSuccess: (r) => {
      if (r.error) { toast.error(r.error); return; }
      const n = Object.keys(r.fields).length;
      setFields((f) => ({ ...f, ...r.fields }));
      toast.success(n ? `AI filled ${n} field${n === 1 ? "" : "s"} — please double-check` : "No matching details found on that invoice");
    },
    onError: () => toast.error("Couldn't read that invoice."),
  });

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please upload a photo or screenshot of the invoice (JPG/PNG)."); return; }
    if (file.size > 5_000_000) { toast.error("Image is too large (max 5 MB)."); return; }
    const r = new FileReader();
    r.onload = () => aiM.mutate(String(r.result));
    r.readAsDataURL(file);
  };

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-r bg-card lg:w-[380px]">
        <div className="border-b p-5">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> All templates</Link>
          <h1 className="mt-2 text-xl font-black">{t.name}</h1>
          <p className="text-sm text-muted-foreground">{signed ? "Signed — read only" : "Fill the highlighted boxes"}</p>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!signed && (
            <button
              onClick={() => fileRef.current?.click()}
              disabled={aiM.isPending}
              className="flex w-full items-center gap-3 rounded-lg border-2 border-dashed border-primary/40 bg-accent p-4 text-left transition hover:border-primary"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                {aiM.isPending ? <Sparkles className="size-5 animate-pulse" /> : <Upload className="size-5" />}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-accent-foreground">{aiM.isPending ? "AI is reading the invoice…" : "Upload invoice — AI fills it"}</span>
                <span className="text-xs text-muted-foreground">Photo or screenshot (JPG/PNG)</span>
              </span>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
            </button>
          )}
          {t.fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={f.key}>{f.label}</Label>
              {f.type === "textarea" ? (
                <Textarea id={f.key} disabled={signed} placeholder={f.placeholder} value={fields[f.key] ?? ""} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })} />
              ) : (
                <Input id={f.key} disabled={signed} type={f.type === "date" ? "date" : "text"} placeholder={f.placeholder} value={fields[f.key] ?? ""} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })} />
              )}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 border-t p-4">
          <Button variant="outline" onClick={() => saveM.mutate()} disabled={signed || saveM.isPending}><Save className="size-4" /> Save</Button>
          <Button variant="outline" onClick={() => window.print()}><Download className="size-4" /> PDF</Button>
          <Button onClick={() => { setSent(null); setSendOpen(true); }} disabled={signed}><Send className="size-4" /> Send</Button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-muted p-4 sm:p-8">
        <p className="mb-3 text-center text-xs text-muted-foreground">{contractTitle(fields["StudentName"] ?? "")}</p>
        <ContractDocument template={template} fields={fields} signedName={existing?.signed_name ?? null} signedAt={existing?.signed_at ?? null} />
      </main>

      <SendDialog open={sendOpen} onOpenChange={setSendOpen} initialName={fields["StudentName"] ?? ""} initialEmail={fields["StudentEmail"] ?? ""} pending={sendM.isPending} sent={sent} onSend={(v) => sendM.mutate(v)} />
    </div>
  );
}

function SendDialog(p: { open: boolean; onOpenChange: (o: boolean) => void; initialName: string; initialEmail: string; pending: boolean; sent: { link: string; emailed: boolean } | null; onSend: (v: { name: string; email: string }) => void }) {
  const [name, setName] = useState(p.initialName);
  const [email, setEmail] = useState(p.initialEmail);
  useEffect(() => { if (p.open) { setName(p.initialName); setEmail(p.initialEmail); } }, [p.open, p.initialName, p.initialEmail]);
  const subject = encodeURIComponent(contractTitle(name));
  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send for signature</DialogTitle>
          <DialogDescription>The student gets a private link where they must accept the terms and sign.</DialogDescription>
        </DialogHeader>
        {!p.sent ? (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); p.onSend({ name: name.trim(), email: email.trim() }); }}>
            <div className="space-y-1.5"><Label htmlFor="send-name">Student name</Label><Input id="send-name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="send-email">Student email</Label><Input id="send-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <Button type="submit" className="w-full" disabled={p.pending}><Send className="size-4" /> {p.pending ? "Sending…" : "Send agreement"}</Button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">{p.sent.emailed ? `Emailed to ${email}.` : "Signing link is ready. Email sending isn't set up yet, so send this link yourself:"}</p>
            <Input readOnly value={p.sent.link} onFocus={(e) => e.target.select()} />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => { navigator.clipboard.writeText(p.sent?.link ?? ""); toast.success("Link copied"); }}><Copy className="size-4" /> Copy link</Button>
              <Button asChild><a href={`mailto:${email}?subject=${subject}&body=${encodeURIComponent(`Hi ${name},\n\nPlease review, accept the terms and sign your AgenticMyze agreement here:\n${p.sent.link}`)}`}><Mail className="size-4" /> Open email</a></Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
