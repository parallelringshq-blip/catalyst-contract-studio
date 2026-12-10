import layoutJson from "./contract-layout.json";
import { Encodings, Font, FontNames } from "@pdf-lib/standard-fonts";
import type { TemplateId } from "./contract-templates";

// Pages are the original documents rendered untouched (scripts/build-contract-pages.py).
// The only thing the app ever changes is the text written over a {{Placeholder}}.
export type FontStyle = "regular" | "bold" | "italic" | "boldItalic";
type Segment = { text?: string; key?: string; raw?: string; font: FontStyle; size: number; color: string; bg: string };
type Slot = {
  page: number; x0: number; x1: number; top: number; bottom: number; baseline: number;
  align: "left" | "center"; cx?: number; maxWidth: number; bg: string; segments: Segment[]; student?: boolean;
};
type Layout = {
  source: string; pdf: string;
  pages: { width: number; height: number; image: string }[];
  slots: Slot[];
  signature: { page: number; x0: number; x1: number; y: number };
};

const layouts = layoutJson as unknown as Record<TemplateId, Layout>;
export const contractLayout = (template: TemplateId): Layout => layouts[template];

const fonts = {
  regular: Font.load(FontNames.Helvetica),
  bold: Font.load(FontNames.HelveticaBold),
  italic: Font.load(FontNames.HelveticaOblique),
  boldItalic: Font.load(FontNames.HelveticaBoldOblique),
};

/** Keeps only characters the PDF's standard fonts can draw. */
export function drawableText(text: string): string {
  return Array.from(text.replace(/\s*\r?\n\s*/g, ", "))
    .map((ch) => (Encodings.WinAnsi.canEncodeUnicodeCodePoint(ch.codePointAt(0) ?? 0) ? ch : "?"))
    .join("");
}

export function textWidth(text: string, font: FontStyle, size: number): number {
  let units = 0;
  for (const ch of text) {
    const glyph = Encodings.WinAnsi.encodeUnicodeCodePoint(ch.codePointAt(0) ?? 63).name;
    units += fonts[font].getWidthOfGlyph(glyph) ?? 556;
  }
  return (units * size) / 1000;
}

export type Run = { text: string; font: FontStyle; size: number; color: string; bg: string; x: number; width: number; highlight: boolean };
export type PlacedSlot = { page: number; clear: { x0: number; x1: number; top: number; bottom: number; bg: string }; baseline: number; runs: Run[] };
export type PlacedSignature = { page: number; text: string; cx: number; baseline: number; maxWidth: number };

const signedDate = (signedAt: string) => new Date(signedAt).toISOString().slice(0, 10);

function valueFor(seg: Segment, slot: Slot, fields: Record<string, string>, signedAt?: string | null): string | null {
  if (!seg.key) return null;
  if (seg.key === "SigningDate" && slot.student && signedAt) return signedDate(signedAt);
  const v = fields[seg.key]?.trim();
  return v ? drawableText(v) : null;
}

/** Works out exactly what to write over each placeholder; untouched placeholders are skipped. */
export function placeContract(template: TemplateId, fields: Record<string, string>, signedName?: string | null, signedAt?: string | null) {
  const layout = contractLayout(template);
  const slots: PlacedSlot[] = [];
  for (const slot of layout.slots) {
    const values = slot.segments.map((s) => valueFor(s, slot, fields, signedAt));
    if (values.every((v) => v === null)) continue;
    const parts = slot.segments.map((s, i) => ({ seg: s, text: s.key ? (values[i] ?? s.raw ?? "") : (s.text ?? "") }));
    const natural = parts.reduce((sum, p) => sum + textWidth(p.text, p.seg.font, p.seg.size), 0);
    const scale = natural > slot.maxWidth ? Math.max(0.5, slot.maxWidth / natural) : 1;
    const total = natural * scale;
    let x = slot.align === "center" && slot.cx !== undefined ? slot.cx - total / 2 : slot.x0 + 0.6;
    const runs: Run[] = parts.map((p) => {
      const size = p.seg.size * scale;
      const width = textWidth(p.text, p.seg.font, size);
      const run = { text: p.text, font: p.seg.font, size, color: p.seg.color, bg: p.seg.bg, x, width, highlight: p.seg.bg !== slot.bg };
      x += width;
      return run;
    });
    const start = runs[0]?.x ?? slot.x0;
    slots.push({
      page: slot.page,
      clear: { x0: Math.min(slot.x0, start - 0.6), x1: Math.max(slot.x1, x + 0.6), top: slot.top, bottom: slot.bottom, bg: slot.bg },
      baseline: slot.baseline,
      runs,
    });
  }
  const name = signedName?.trim();
  const s = layout.signature;
  const signature: PlacedSignature | null = name
    ? { page: s.page, text: drawableText(name), cx: (s.x0 + s.x1) / 2, baseline: s.y - 5, maxWidth: s.x1 - s.x0 }
    : null;
  return { layout, slots, signature };
}
