import documents from "./contract-documents.json";
import logo from "@/assets/contract-logo.asset.json";
import wordmarkLogo from "@/assets/contract-logo-wordmark.png.asset.json";
import type { TemplateId } from "./contract-templates";

// Only the trusted, imported document provides HTML; student inputs are escaped.
export function escapeContractValue(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character] ?? character;
  });
}

export function renderContractDocument(
  template: TemplateId,
  fields: Record<string, string>,
  signedName?: string | null,
  signedAt?: string | null,
): string {
  return documents[template]
    .replaceAll("__CONTRACT_LOGO__", escapeContractValue(logo.url))
    .replaceAll("__CONTRACT_LOGO_WORDMARK__", escapeContractValue(wordmarkLogo.url))
    .replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (placeholder: string, doubleKey: string | undefined, singleKey: string | undefined) => {
      const key = doubleKey ?? singleKey ?? "";
      if (key === "ElectronicSignature") return escapeContractValue(signedName ?? "");
      if (key === "StudentSignedDate") {
        return escapeContractValue(signedAt ? new Date(signedAt).toISOString().slice(0, 10) : fields["SigningDate"]?.trim() || "{{SigningDate}}");
      }
      const value = fields[key];
      return escapeContractValue(value?.trim() || placeholder).replace(/\r?\n/g, "<br />");
    });
}