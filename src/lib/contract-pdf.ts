import type { TemplateId } from "./contract-templates";
import { placeContract, type FontStyle } from "./contract-pages";

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** Builds the PDF from the original document file and writes only the filled-in values onto it. */
export async function buildContractPdf(template: TemplateId, fields: Record<string, string>, signedName?: string | null, signedAt?: string | null): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const { layout, slots, signature } = placeContract(template, fields, signedName, signedAt);
  const bytes = await fetch(layout.pdf).then((r) => {
    if (!r.ok) throw new Error("Could not load the original document");
    return r.arrayBuffer();
  });
  const doc = await PDFDocument.load(bytes);
  const fonts: Record<FontStyle, Awaited<ReturnType<typeof doc.embedFont>>> = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    boldItalic: await doc.embedFont(StandardFonts.HelveticaBoldOblique),
  };
  const pages = doc.getPages();
  const color = (hex: string) => rgb(...rgbOf(hex));
  for (const s of slots) {
    const page = pages[s.page];
    if (!page) continue;
    const h = page.getHeight();
    page.drawRectangle({ x: s.clear.x0, y: h - s.clear.bottom, width: s.clear.x1 - s.clear.x0, height: s.clear.bottom - s.clear.top, color: color(s.clear.bg) });
    for (const r of s.runs) {
      if (r.highlight) page.drawRectangle({ x: r.x, y: h - s.clear.bottom, width: r.width, height: s.clear.bottom - s.clear.top, color: color(r.bg) });
      page.drawText(r.text, { x: r.x, y: h - s.baseline, size: r.size, font: fonts[r.font], color: color(r.color) });
    }
  }
  const sigPage = signature ? pages[signature.page] : undefined;
  if (signature && sigPage) {
    const size = Math.min(15, (signature.maxWidth / Math.max(1, fonts.italic.widthOfTextAtSize(signature.text, 15))) * 15);
    const w = fonts.italic.widthOfTextAtSize(signature.text, size);
    sigPage.drawText(signature.text, { x: signature.cx - w / 2, y: sigPage.getHeight() - signature.baseline, size, font: fonts.italic, color: rgb(0.106, 0.227, 0.42) });
  }
  const out = await doc.save();
  return new Blob([out.slice().buffer], { type: "application/pdf" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function downloadContractPdf(opts: { template: TemplateId; fields: Record<string, string>; signedName?: string | null; signedAt?: string | null; title: string }) {
  const blob = await buildContractPdf(opts.template, opts.fields, opts.signedName, opts.signedAt);
  downloadBlob(blob, `${opts.title.replace(/[\\/:*?"<>|]+/g, "").trim() || "Agreement"}.pdf`);
}
