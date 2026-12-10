import type { TemplateId } from "@/lib/contract-templates";
import { placeContract, type FontStyle } from "@/lib/contract-pages";

type Props = {
  template: TemplateId;
  fields: Record<string, string>;
  signedName?: string | null;
  signedAt?: string | null;
};

const weight = (f: FontStyle) => (f === "bold" || f === "boldItalic" ? 700 : 400);
const italic = (f: FontStyle) => (f === "italic" || f === "boldItalic" ? "italic" : "normal");

/** Shows the original document pages; only the filled-in placeholders are drawn on top. */
export function ContractDocument({ template, fields, signedName, signedAt }: Props) {
  const { layout, slots, signature } = placeContract(template, fields, signedName, signedAt);
  return (
    <div className="contract-pages mx-auto flex w-full max-w-[816px] flex-col gap-4" data-testid="contract-pages">
      {layout.pages.map((page, index) => (
        <figure key={page.image} className="relative m-0 overflow-hidden bg-white shadow-doc" style={{ aspectRatio: `${page.width} / ${page.height}` }}>
          <img
            src={page.image}
            alt={`Agreement page ${index + 1} of ${layout.pages.length}`}
            width={page.width * 2}
            height={page.height * 2}
            loading={index === 0 ? "eager" : "lazy"}
            fetchPriority={index === 0 ? "high" : "auto"}
            className="absolute inset-0 size-full select-none"
            draggable={false}
          />
          <svg viewBox={`0 0 ${page.width} ${page.height}`} className="absolute inset-0 size-full" aria-hidden="true">
            {slots.filter((s) => s.page === index).map((s, i) => (
              <g key={i}>
                <rect x={s.clear.x0} y={s.clear.top} width={s.clear.x1 - s.clear.x0} height={s.clear.bottom - s.clear.top} fill={s.clear.bg} />
                {s.runs.map((r, j) => (
                  <g key={j}>
                    {r.highlight && <rect x={r.x} y={s.clear.top} width={r.width} height={s.clear.bottom - s.clear.top} fill={r.bg} />}
                    <text
                      x={r.x}
                      y={s.baseline}
                      fontFamily="Arial, 'Liberation Sans', Helvetica, sans-serif"
                      fontSize={r.size}
                      fontWeight={weight(r.font)}
                      fontStyle={italic(r.font)}
                      fill={r.color}
                      textLength={r.width > 0 ? r.width : undefined}
                      lengthAdjust="spacingAndGlyphs"
                      style={{ whiteSpace: "pre" }}
                    >
                      {r.text}
                    </text>
                  </g>
                ))}
              </g>
            ))}
            {signature && signature.page === index && (
              <text x={signature.cx} y={signature.baseline} textAnchor="middle" fontFamily="'Dancing Script', cursive" fontSize={20} fill="#1b3a6b">
                {signature.text}
              </text>
            )}
          </svg>
        </figure>
      ))}
    </div>
  );
}
