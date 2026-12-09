import type { TemplateId } from "@/lib/contract-templates";
import { renderContractDocument } from "@/lib/contract-document-rendering";

type Props = {
  template: TemplateId;
  fields: Record<string, string>;
  signedName?: string | null;
  signedAt?: string | null;
  highlight?: boolean;
};

export function ContractDocument({ template, fields, signedName, signedAt }: Props) {
  const html = renderContractDocument(template, fields, signedName, signedAt);
  const footer = html.match(/<footer class="source-page-footer">[\s\S]*<\/footer>/)?.[0] ?? "";
  return (
    <>
      <article className="contract-doc shadow-doc" dangerouslySetInnerHTML={{ __html: html }} />
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="contract-doc contract-print-footer"
          style={{ top: `${246 + index * 254}mm` }}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: footer.replace('<span class="source-page-number"></span>', `<span class="source-page-number">${index + 1}</span>`) }}
        />
      ))}
    </>
  );
}
