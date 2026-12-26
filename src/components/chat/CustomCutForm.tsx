import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, Calculator, Minus, Plus, X } from "lucide-react";
import { formatCop, parseFractionOrNumber, toMeters } from "../../chatbot/measurements";
import { calculateSheetCutQuote, calculateTubeCutQuote } from "../../chatbot/quoteCalculator";
import type { CuttingRate, InventoryProduct, LengthUnit } from "../../chatbot/types";

export interface CustomCutSubmission {
  mode: "sheet" | "tube";
  product: InventoryProduct;
  widthM?: number;
  lengthM: number;
  quantity: number;
  unit: LengthUnit;
  rawWidth?: string;
  rawLength: string;
}

interface Props {
  products: InventoryProduct[];
  cuttingRates: CuttingRate[];
  initialMode?: "sheet" | "tube";
  initialSku?: string;
  onSubmit: (submission: CustomCutSubmission) => void;
  onClose: () => void;
}

const UNIT_OPTIONS: { value: LengthUnit; label: string }[] = [
  { value: "in", label: 'Pulgadas (")' },
  { value: "cm", label: "Centímetros (cm)" },
  { value: "m", label: "Metros (m)" },
  { value: "ft", label: "Pies (')" },
];

const SHEET_PRESETS = [
  { label: '12" × 12"', width: "12", length: "12", unit: "in" as LengthUnit },
  { label: '24" × 24"', width: "24", length: "24", unit: "in" as LengthUnit },
  { label: '24" × 48"', width: "24", length: "48", unit: "in" as LengthUnit },
  { label: '48" × 48"', width: "48", length: "48", unit: "in" as LengthUnit },
];

const TUBE_PRESETS = [
  { label: "1 m", length: "1", unit: "m" as LengthUnit },
  { label: "1.5 m", length: "1.5", unit: "m" as LengthUnit },
  { label: "2 m", length: "2", unit: "m" as LengthUnit },
  { label: "3 m", length: "3", unit: "m" as LengthUnit },
  { label: '40"', length: "40", unit: "in" as LengthUnit },
];

export default function CustomCutForm({
  products,
  cuttingRates,
  initialMode = "sheet",
  initialSku,
  onSubmit,
  onClose,
}: Props) {
  const [mode, setMode] = useState<"sheet" | "tube">(initialMode);
  const [unit, setUnit] = useState<LengthUnit>(initialMode === "sheet" ? "in" : "m");
  const [widthStr, setWidthStr] = useState("24");
  const [lengthStr, setLengthStr] = useState(initialMode === "sheet" ? "36" : "1.5");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.permiteCorte) return false;
      return mode === "sheet" ? p.categoria === "Lamina" : p.categoria === "Tuberia" || p.categoria === "Perfil";
    });
  }, [products, mode]);

  const [selectedSku, setSelectedSku] = useState<string>(() => {
    if (initialSku && filteredProducts.some((p) => p.sku === initialSku)) return initialSku;
    return filteredProducts[0]?.sku ?? "";
  });

  useEffect(() => {
    setMode(initialMode);
    setUnit(initialMode === "sheet" ? "in" : "m");
    setError(null);
    if (initialMode === "sheet") {
      setWidthStr("24");
      setLengthStr("36");
    } else {
      setLengthStr("1.5");
    }
  }, [initialMode, initialSku]);

  useEffect(() => {
    if (initialSku && filteredProducts.some((p) => p.sku === initialSku)) {
      setSelectedSku(initialSku);
    } else if (!filteredProducts.some((p) => p.sku === selectedSku)) {
      setSelectedSku(filteredProducts[0]?.sku ?? "");
    }
  }, [filteredProducts, initialSku, selectedSku]);

  const selectedProduct = useMemo(
    () => filteredProducts.find((p) => p.sku === selectedSku) ?? null,
    [filteredProducts, selectedSku]
  );

  // Vista previa en vivo mientras el cliente ajusta medidas o cantidades
  const livePreview = useMemo(() => {
    if (!selectedProduct) return null;
    const parsedLength = parseFractionOrNumber(lengthStr);
    const parsedWidth = mode === "sheet" ? parseFractionOrNumber(widthStr) : null;
    if (!parsedLength) return null;
    if (mode === "sheet" && !parsedWidth) return null;

    if (mode === "sheet" && parsedWidth) {
      return calculateSheetCutQuote({
        product: selectedProduct,
        widthM: toMeters(parsedWidth, unit),
        lengthM: toMeters(parsedLength, unit),
        quantity,
        cuttingRates,
      });
    }

    return calculateTubeCutQuote({
      product: selectedProduct,
      cutLengthM: toMeters(parsedLength, unit),
      quantity,
      cuttingRates,
    });
  }, [selectedProduct, mode, widthStr, lengthStr, unit, quantity, cuttingRates]);

  const handleModeSwitch = (nextMode: "sheet" | "tube") => {
    setMode(nextMode);
    setError(null);
    if (nextMode === "sheet") {
      setUnit("in");
      setWidthStr("24");
      setLengthStr("36");
    } else {
      setUnit("m");
      setLengthStr("1.5");
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedProduct) {
      setError("Selecciona un material disponible.");
      return;
    }

    const parsedLength = parseFractionOrNumber(lengthStr);
    const parsedWidth = mode === "sheet" ? parseFractionOrNumber(widthStr) : undefined;

    if (!parsedLength) {
      setError('Ingresa un largo válido (ej: 36, 1.5 o 24 1/2).');
      return;
    }
    if (mode === "sheet" && !parsedWidth) {
      setError('Ingresa un ancho válido (ej: 24, 18.5 o 24 1/2).');
      return;
    }

    onSubmit({
      mode,
      product: selectedProduct,
      widthM: parsedWidth ? toMeters(parsedWidth, unit) : undefined,
      lengthM: toMeters(parsedLength, unit),
      quantity,
      unit,
      rawWidth: mode === "sheet" ? widthStr.trim() : undefined,
      rawLength: lengthStr.trim(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-h-[82%] shrink-0 overflow-y-auto overscroll-contain border-b border-brand/15 bg-brand-soft/95 px-3 py-2.5 text-xs dark:border-white/10 dark:bg-navy-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-navy dark:text-white">
          <Calculator className="h-4 w-4 text-brand dark:text-brand-bright" aria-hidden />
          Cotizador de corte a medida
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar cotizador de corte"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-white/80 dark:text-slate-300 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {/* Selector de tipo de corte */}
      <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-white p-1 shadow-2xs dark:bg-navy">
        <button
          type="button"
          onClick={() => handleModeSwitch("sheet")}
          className={`min-h-8 rounded-md px-2 py-1 font-bold transition ${
            mode === "sheet"
              ? "bg-brand text-white shadow-xs dark:bg-brand-bright"
              : "text-slate-600 hover:text-navy dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          Lámina (4×8 pies)
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch("tube")}
          className={`min-h-8 rounded-md px-2 py-1 font-bold transition ${
            mode === "tube"
              ? "bg-brand text-white shadow-xs dark:bg-brand-bright"
              : "text-slate-600 hover:text-navy dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          Tubería / Perfil (6 m)
        </button>
      </div>

      {/* Medidas rápidas frecuentes */}
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <span className="mr-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Rápidas:
        </span>
        {mode === "sheet"
          ? SHEET_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setUnit(preset.unit);
                  setWidthStr(preset.width);
                  setLengthStr(preset.length);
                  setError(null);
                }}
                className="rounded-full border border-brand/25 bg-white px-2 py-0.5 text-[11px] font-semibold text-brand-deep transition hover:border-brand hover:bg-brand/10 dark:border-white/20 dark:bg-navy dark:text-blue-200 dark:hover:bg-white/10"
              >
                {preset.label}
              </button>
            ))
          : TUBE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setUnit(preset.unit);
                  setLengthStr(preset.length);
                  setError(null);
                }}
                className="rounded-full border border-brand/25 bg-white px-2 py-0.5 text-[11px] font-semibold text-brand-deep transition hover:border-brand hover:bg-brand/10 dark:border-white/20 dark:bg-navy dark:text-blue-200 dark:hover:bg-white/10"
              >
                {preset.label}
              </button>
            ))}
      </div>

      <div className="mt-2 space-y-2">
        <label className="block">
          <span className="mb-0.5 block font-semibold text-navy dark:text-slate-200">Material</span>
          <select
            value={selectedSku}
            onChange={(e) => setSelectedSku(e.target.value)}
            className="min-h-9 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-1.5 text-base text-navy focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white sm:text-xs"
          >
            {filteredProducts.map((p) => (
              <option key={p.sku} value={p.sku}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-0.5 block font-semibold text-navy dark:text-slate-200">Unidad</span>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as LengthUnit)}
              className="min-h-9 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-1.5 text-base text-navy focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white sm:text-xs"
            >
              {UNIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="mb-0.5 block font-semibold text-navy dark:text-slate-200">Cantidad</span>
            <div className="flex items-center overflow-hidden rounded-lg border border-brand/25 bg-white dark:border-white/15 dark:bg-navy">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Disminuir cantidad"
                className="flex h-9 w-9 shrink-0 items-center justify-center text-brand transition hover:bg-brand-soft active:scale-95 dark:text-blue-200 dark:hover:bg-white/10"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden />
              </button>
              <span
                aria-live="polite"
                className="flex-1 text-center text-sm font-bold tabular-nums text-navy dark:text-white"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(200, q + 1))}
                aria-label="Aumentar cantidad"
                className="flex h-9 w-9 shrink-0 items-center justify-center text-brand transition hover:bg-brand-soft active:scale-95 dark:text-blue-200 dark:hover:bg-white/10"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <div className={mode === "sheet" ? "grid grid-cols-2 gap-2" : "block"}>
          {mode === "sheet" && (
            <label className="block">
              <span className="mb-0.5 block font-semibold text-navy dark:text-slate-200">
                Ancho ({unit})
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={widthStr}
                onChange={(e) => setWidthStr(e.target.value)}
                placeholder="Ej: 24 1/2"
                className="min-h-9 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-1.5 text-base text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white sm:text-xs"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-0.5 block font-semibold text-navy dark:text-slate-200">
              {mode === "sheet" ? `Largo (${unit})` : `Largo de cada tramo (${unit})`}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={lengthStr}
              onChange={(e) => setLengthStr(e.target.value)}
              placeholder={mode === "sheet" ? "Ej: 36 1/2" : "Ej: 1.5 o 40"}
              className="min-h-9 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-1.5 text-base text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white sm:text-xs"
            />
          </label>
        </div>

        <p className="text-[10.5px] leading-tight text-slate-500 dark:text-slate-400">
          Acepta decimales o fracciones (ej. <code>24 1/2</code> o <code>1.5</code>).
        </p>

        {/* Vista previa instantánea del cálculo */}
        {livePreview && livePreview.ok && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-brand/20 bg-white px-3 py-1.5 text-xs shadow-2xs dark:border-brand-bright/30 dark:bg-navy">
            <span className="text-slate-600 dark:text-slate-300">
              Estimado (~{livePreview.quote.theoreticalWeightKg} kg)
            </span>
            <span className="text-sm font-extrabold tabular-nums text-brand dark:text-brand-bright">
              {formatCop(livePreview.quote.estimatedTotalCop)}
            </span>
          </div>
        )}

        {livePreview && !livePreview.ok && (
          <p className="flex items-start gap-1.5 rounded-lg border border-amber-400/50 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 dark:border-amber-400/30 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{livePreview.reason}</span>
          </p>
        )}

        {error && (
          <p role="alert" className="text-[11px] font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white transition-[background-color,transform] hover:bg-brand-deep active:scale-[0.98] dark:bg-brand-bright dark:hover:bg-brand"
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden /> Agregar cotización al chat
        </button>
      </div>
    </form>
  );
}
