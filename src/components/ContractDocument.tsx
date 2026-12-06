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
  return (
    <article
      className="contract-doc shadow-doc"
      dangerouslySetInnerHTML={{ __html: renderContractDocument(template, fields, signedName, signedAt) }}
    />
  );
}
