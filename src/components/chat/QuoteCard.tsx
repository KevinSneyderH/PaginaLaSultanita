import { useState } from "react";
import { Check, Copy, Info, Ruler, Scale, Scissors } from "lucide-react";
import { whatsappLink } from "../../config/business";
import { formatCop } from "../../chatbot/measurements";
import type { CutQuoteBreakdown } from "../../chatbot/types";
import WhatsAppIcon from "../WhatsAppIcon";

interface Props {
  quote: CutQuoteBreakdown;
}

export default function QuoteCard({ quote }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const plainSummary = [
      `${quote.product.nombre} — Corte a medida`,
      `Pedido: ${quote.requestedSummary}`,
      `Base: ${quote.standardFormatLabel}`,
      `Detalle: ${quote.materialFractionLabel}`,
      `Corte: ${quote.cuttingMethodLabel}`,
      `Peso teórico aprox.: ${quote.theoreticalWeightKg} kg`,
      `Material estimado: ${formatCop(quote.materialProportionalCop)}`,
      `Servicio de corte: ${formatCop(quote.cuttingFeeCop)}`,
      `Total estimado: ${formatCop(quote.estimatedTotalCop)} COP`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(plainSummary);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = plainSummary;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-2.5 overflow-hidden rounded-xl border border-brand/25 bg-white text-left text-xs shadow-sm dark:border-brand-bright/35 dark:bg-navy">
      <div className="flex items-start justify-between gap-2 bg-brand/10 px-3 py-2.5 dark:bg-brand-bright/15">
        <span className="font-bold leading-snug text-brand-deep dark:text-blue-200">{quote.product.nombre}</span>
        <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white dark:bg-brand-bright">
          Corte a medida
        </span>
      </div>

      <div className="space-y-2.5 p-3 text-slate-700 dark:text-slate-200">
        <div className="flex items-start gap-2">
          <Ruler className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand dark:text-blue-300" aria-hidden />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-navy dark:text-white">{quote.requestedSummary}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Base: {quote.standardFormatLabel}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{quote.materialFractionLabel}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Scissors className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand dark:text-blue-300" aria-hidden />
          <p className="text-[11px] text-slate-600 dark:text-slate-300">{quote.cuttingMethodLabel}</p>
        </div>

        <div className="flex items-start gap-2">
          <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand dark:text-blue-300" aria-hidden />
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            Peso teórico aprox.: <strong>{quote.theoreticalWeightKg} kg</strong>{" "}
            <span className="text-slate-500 dark:text-slate-400">
              (ref. por peso: {formatCop(quote.materialByWeightCop)})
            </span>
          </p>
        </div>

        <div className="space-y-1.5 rounded-lg bg-brand-soft/85 p-2.5 dark:bg-navy-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-300">Material estimado (proporcional)</span>
            <span className="font-semibold tabular-nums text-navy dark:text-white">
              {formatCop(quote.materialProportionalCop)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-300">Servicio de corte</span>
            <span className="font-semibold tabular-nums text-navy dark:text-white">
              {formatCop(quote.cuttingFeeCop)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-brand/15 pt-1.5 text-sm dark:border-white/10">
            <span className="font-bold text-navy dark:text-white">Total estimado</span>
            <span className="font-extrabold tabular-nums text-brand dark:text-brand-bright">
              {formatCop(quote.estimatedTotalCop)}
            </span>
          </div>
        </div>

        {quote.recommendation && (
          <p className="flex items-start gap-1.5 rounded-lg border border-amber-400/40 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-900 dark:border-amber-400/25 dark:bg-amber-950/40 dark:text-amber-200">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{quote.recommendation}</span>
          </p>
        )}

        <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
          * Precio referencial en COP sujeto a confirmación y descuento por volumen con el dueño. Recogida en patio
          (no manejamos domicilio).
        </p>

        <div className="flex flex-col gap-2 pt-0.5 sm:flex-row">
          <a
            href={whatsappLink(quote.whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2.5 text-xs font-bold text-white transition-[background-color,transform] duration-200 hover:bg-brand-deep active:scale-[0.98] dark:bg-brand-bright dark:hover:bg-brand"
          >
            <WhatsAppIcon className="h-4 w-4 shrink-0" /> Enviar por WhatsApp
          </a>
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Copiar resumen de cotización"
            className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-[background-color,border-color,color,transform] active:scale-[0.98] ${
              copied
                ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-brand/25 bg-white text-brand-deep hover:bg-brand-soft dark:border-white/20 dark:bg-navy-3 dark:text-blue-200 dark:hover:bg-white/10"
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden /> : <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden />}
            <span>{copied ? "Copiado" : "Copiar"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
