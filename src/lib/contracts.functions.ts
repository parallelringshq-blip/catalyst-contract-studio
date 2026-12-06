import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db, sendEmail } from "./contracts.server";
import { contractTitle } from "./contract-templates";

const fieldsSchema = z.record(z.string(), z.string().max(2000));

export const getStats = createServerFn({ method: "GET" }).handler(async () => {
  const s = await db();
  const { data, error } = await s
    .from("contracts")
    .select("id,title,template,student_name,student_email,status,created_at,signed_at,sign_token")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("Could not load contracts");
  return { contracts: data ?? [], count: data?.length ?? 0 };
});

export const saveContract = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ id: z.string().uuid().optional(), template: z.string(), fields: fieldsSchema }).parse(d),
  )
  .handler(async ({ data }) => {
    const s = await db();
    const name = data.fields["StudentName"] ?? "";
    const row = {
      template: data.template,
      fields: data.fields,
      student_name: name,
      student_email: data.fields["StudentEmail"] ?? "",
      title: contractTitle(name),
    };
    const q = data.id
      ? s.from("contracts").update(row).eq("id", data.id).select("id,sign_token").single()
      : s.from("contracts").insert(row).select("id,sign_token").single();
    const { data: saved, error } = await q;
    if (error || !saved) throw new Error("Could not save contract");
    return saved;
  });

export const sendContract = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), name: z.string().min(1).max(200), email: z.string().email(), origin: z.string().url() }).parse(d),
  )
  .handler(async ({ data }) => {
    const s = await db();
    const { data: c, error } = await s
      .from("contracts")
      .update({ student_name: data.name, student_email: data.email, title: contractTitle(data.name), status: "sent" })
      .eq("id", data.id)
      .select("sign_token,title")
      .single();
    if (error || !c) throw new Error("Could not send contract");
    const link = `${data.origin}/sign/${c.sign_token}`;
    const emailed = await sendEmail(
      data.email,
      c.title,
      `<p>Hi ${data.name.replace(/[<>&]/g, "")},</p><p>Your AgenticMyze enrollment agreement is ready. Please read it, accept the terms and sign:</p><p><a href="${link}" style="background:#007D4C;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Review &amp; sign agreement</a></p><p>${link}</p>`,
    );
    return { link, emailed };
  });

export const getContractByToken = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token: z.string().min(20).max(100) }).parse(d))
  .handler(async ({ data }) => {
    const s = await db();
    const { data: c } = await s
      .from("contracts")
      .select("id,template,title,fields,status,signed_name,signed_at")
      .eq("sign_token", data.token)
      .maybeSingle();
    return c ? { ...c, fields: c.fields as Record<string, string> } : null;
  });

export const getContract = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const s = await db();
    const { data: c } = await s.from("contracts").select("*").eq("id", data.id).maybeSingle();
    return c ? { ...c, fields: c.fields as Record<string, string> } : null;
  });

export const signContract = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ token: z.string().min(20).max(100), name: z.string().min(2).max(200), accepted: z.literal(true) }).parse(d),
  )
  .handler(async ({ data }) => {
    const s = await db();
    const { data: c, error } = await s
      .from("contracts")
      .update({ signed_name: data.name, signed_at: new Date().toISOString(), terms_accepted: true, status: "signed" })
      .eq("sign_token", data.token)
      .neq("status", "signed")
      .select("id")
      .maybeSingle();
    if (error) throw new Error("Could not sign");
    if (!c) throw new Error("This agreement is already signed or no longer exists.");
    return { ok: true };
  });

export const extractInvoice = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ image: z.string().startsWith("data:image/").max(8_000_000), keys: z.array(z.string()).max(30) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { streamResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const props = Object.fromEntries(data.keys.map((k) => [k, { type: "string" }]));
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        input: [
          {
            role: "user",
            content: [
              {
                type: "input_text",
                text: `Read this invoice/receipt for a student enrolling in a training program. Extract values for these contract fields: ${data.keys.join(", ")}. Dates as YYYY-MM-DD. Prices like "Rs 40,000". Use "" when a value is not on the invoice.`,
              },
              { type: "input_image", image_url: data.image, detail: "auto" },
            ],
          },
        ],
        text: {
          format: { type: "json_schema", name: "fields", strict: true, schema: { type: "object", properties: props, required: data.keys, additionalProperties: false } },
        },
      });
      let out = "";
      for await (const ev of stream) {
        if (ev.type === "response.output_text.delta") out += ev.delta;
      }
      const parsed = z.record(z.string(), z.string()).parse(JSON.parse(out));
      return { fields: Object.fromEntries(Object.entries(parsed).filter(([, v]) => v.trim() !== "")), error: null };
    } catch (e) {
      console.error("extractInvoice", e);
      const msg = e instanceof GatewayError && e.httpStatus === 402 ? "AI credits are used up." : "Couldn't read that invoice. Try a clearer photo.";
      return { fields: {} as Record<string, string>, error: msg };
    }
  });
