import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Calculator, X } from "lucide-react";
import { toMeters } from "../../chatbot/measurements";
import type { InventoryProduct, LengthUnit } from "../../chatbot/types";

export interface CustomCutSubmission {
  mode: "sheet" | "tube";
  product: InventoryProduct;
  widthM?: number;
  lengthM: number;
  quantity: number;
  unit: LengthUnit;
  rawWidth?: number;
  rawLength: number;
}

interface Props {
  products: InventoryProduct[];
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

export default function CustomCutForm({
  products,
  initialMode = "sheet",
  initialSku,
  onSubmit,
  onClose,
}: Props) {
  const [mode, setMode] = useState<"sheet" | "tube">(initialMode);
  const [unit, setUnit] = useState<LengthUnit>(initialMode === "sheet" ? "in" : "m");
  const [widthStr, setWidthStr] = useState("24");
  const [lengthStr, setLengthStr] = useState(initialMode === "sheet" ? "36" : "1.5");
  const [quantityStr, setQuantityStr] = useState("1");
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
    if (initialSku && filteredProducts.some((p) => p.sku === initialSku)) {
      setSelectedSku(initialSku);
    } else if (!filteredProducts.some((p) => p.sku === selectedSku)) {
      setSelectedSku(filteredProducts[0]?.sku ?? "");
    }
  }, [filteredProducts, initialSku, selectedSku]);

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

    const product = filteredProducts.find((p) => p.sku === selectedSku);
    if (!product) {
      setError("Selecciona un producto del catálogo.");
      return;
    }

    const rawLength = Number(lengthStr.replace(",", "."));
    const rawWidth = mode === "sheet" ? Number(widthStr.replace(",", ".")) : undefined;
    const qty = Math.max(1, Math.round(Number(quantityStr) || 1));

    if (!Number.isFinite(rawLength) || rawLength <= 0) {
      setError("Ingresa un largo válido mayor a cero.");
      return;
    }
    if (mode === "sheet" && (!rawWidth || !Number.isFinite(rawWidth) || rawWidth <= 0)) {
      setError("Ingresa un ancho válido mayor a cero.");
      return;
    }

    onSubmit({
      mode,
      product,
      widthM: rawWidth ? toMeters(rawWidth, unit) : undefined,
      lengthM: toMeters(rawLength, unit),
      quantity: qty,
      unit,
      rawWidth,
      rawLength,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-b border-brand/15 bg-brand-soft/90 p-3 text-xs dark:border-white/10 dark:bg-navy-2"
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
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition hover:bg-white/80 dark:text-slate-300 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-lg bg-white p-1 dark:bg-navy">
        <button
          type="button"
          onClick={() => handleModeSwitch("sheet")}
          className={`min-h-9 rounded-md px-2 py-1.5 font-bold transition ${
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
          className={`min-h-9 rounded-md px-2 py-1.5 font-bold transition ${
            mode === "tube"
              ? "bg-brand text-white shadow-xs dark:bg-brand-bright"
              : "text-slate-600 hover:text-navy dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          Tubería / Perfil (6 m)
        </button>
      </div>

      <div className="mt-2.5 space-y-2">
        <label className="block">
          <span className="mb-1 block font-semibold text-navy dark:text-slate-200">Material del Excel</span>
          <select
            value={selectedSku}
            onChange={(e) => setSelectedSku(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-2 text-xs text-navy focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white"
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
            <span className="mb-1 block font-semibold text-navy dark:text-slate-200">Unidad de medida</span>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as LengthUnit)}
              className="min-h-10 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-2 text-xs text-navy focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white"
            >
              {UNIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block font-semibold text-navy dark:text-slate-200">Cantidad</span>
            <input
              type="number"
              min={1}
              max={200}
              step={1}
              inputMode="numeric"
              value={quantityStr}
              onChange={(e) => setQuantityStr(e.target.value)}
              className="min-h-10 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-2 text-xs text-navy focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white"
            />
          </label>
        </div>

        <div className={mode === "sheet" ? "grid grid-cols-2 gap-2" : "block"}>
          {mode === "sheet" && (
            <label className="block">
              <span className="mb-1 block font-semibold text-navy dark:text-slate-200">Ancho ({unit})</span>
              <input
                type="number"
                min={0.1}
                step="any"
                inputMode="decimal"
                value={widthStr}
                onChange={(e) => setWidthStr(e.target.value)}
                placeholder="Ej: 24"
                className="min-h-10 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-2 text-xs text-navy focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block font-semibold text-navy dark:text-slate-200">
              {mode === "sheet" ? `Largo (${unit})` : `Largo de cada tramo (${unit})`}
            </span>
            <input
              type="number"
              min={0.1}
              step="any"
              inputMode="decimal"
              value={lengthStr}
              onChange={(e) => setLengthStr(e.target.value)}
              placeholder={mode === "sheet" ? "Ej: 36" : "Ej: 1.5"}
              className="min-h-10 w-full rounded-lg border border-brand/25 bg-white px-2.5 py-2 text-xs text-navy focus:border-brand focus:outline-none dark:border-white/15 dark:bg-navy dark:text-white"
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="text-[11px] font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white transition-[background-color,transform] hover:bg-brand-deep active:scale-[0.98] dark:bg-brand-bright dark:hover:bg-brand"
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden /> Calcular cotización
        </button>
      </div>
    </form>
  );
}
