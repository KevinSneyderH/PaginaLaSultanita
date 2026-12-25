import { formatCop, formatDualLength, formatInches, metersToInches } from "./measurements";
import type {
  CuttingRate,
  CutQuoteResult,
  InventoryProduct,
} from "./types";

/** Densidad estándar del acero al carbón: 7.85 kg por m² por cada 1 mm de espesor */
export const STEEL_DENSITY_KG_PER_M2_MM = 7.85;

/** Tolerancia comercial de taller (~5 mm) para divisores exactos como 4×1.5m en 6m o 24" en 48" */
const WORKSHOP_TOLERANCE_M = 0.005;

/** Redondea precios estimados a los $500 COP más cercanos para claridad comercial */
function roundCop(value: number): number {
  return Math.max(500, Math.round(value / 500) * 500);
}

function findCuttingRate(product: InventoryProduct, rates: CuttingRate[]): CuttingRate {
  const exact = rates.find((r) => r.tipoCorte === product.tipoCorte);
  if (exact) return exact;

  const thickness = product.espesorMm ?? 4;
  if (product.categoria === "Lamina") {
    if (thickness <= 3.5) {
      return (
        rates.find((r) => r.tipoCorte === "cizalla") ?? {
          tipoCorte: "cizalla",
          aplicaA: "Lamina",
          espesorMaxMm: 3.5,
          tarifaPorCorteCop: 8000,
          tarifaPorMetroLinealCop: 9000,
          tarifaMinimaCop: 12000,
          descripcion: "Corte en cizalla",
        }
      );
    }
    if (thickness <= 7.0) {
      return (
        rates.find((r) => r.tipoCorte === "plasma") ?? {
          tipoCorte: "plasma",
          aplicaA: "Lamina",
          espesorMaxMm: 7,
          tarifaPorCorteCop: 12000,
          tarifaPorMetroLinealCop: 15000,
          tarifaMinimaCop: 18000,
          descripcion: "Corte con plasma",
        }
      );
    }
    return (
      rates.find((r) => r.tipoCorte === "oxicorte") ?? {
        tipoCorte: "oxicorte",
        aplicaA: "Lamina",
        espesorMaxMm: 50,
        tarifaPorCorteCop: 16000,
        tarifaPorMetroLinealCop: 22000,
        tarifaMinimaCop: 22000,
        descripcion: "Oxicorte industrial",
      }
    );
  }

  return (
    rates.find((r) => r.tipoCorte === "disco") ?? {
      tipoCorte: "disco",
      aplicaA: "Tuberia / Perfil",
      espesorMaxMm: 6.5,
      tarifaPorCorteCop: 6000,
      tarifaPorMetroLinealCop: 0,
      tarifaMinimaCop: 6000,
      descripcion: "Corte recto con disco abrasivo",
    }
  );
}

/**
 * Calcula cuántas piezas rectangulares (w × l) caben dentro de una lámina estándar (W × L),
 * probando orientación normal y rotada 90°, con tolerancia comercial de taller.
 */
function calculateSheetNesting(
  pieceW: number,
  pieceL: number,
  sheetW: number,
  sheetL: number
): { fits: boolean; perSheet: number; rotated: boolean } {
  const fitCount = (pw: number, pl: number) => {
    if (pw > sheetW + WORKSHOP_TOLERANCE_M || pl > sheetL + WORKSHOP_TOLERANCE_M) return 0;
    const cols = Math.floor((sheetW + WORKSHOP_TOLERANCE_M) / pw);
    const rows = Math.floor((sheetL + WORKSHOP_TOLERANCE_M) / pl);
    return Math.max(cols, 1) * Math.max(rows, 1);
  };

  const normal = fitCount(pieceW, pieceL);
  const rotated = fitCount(pieceL, pieceW);
  const best = Math.max(normal, rotated);

  return {
    fits: best > 0,
    perSheet: best,
    rotated: rotated > normal,
  };
}

/**
 * Calcula una cotización detallada de corte personalizado de lámina.
 */
export function calculateSheetCutQuote(params: {
  product: InventoryProduct;
  widthM: number;
  lengthM: number;
  quantity: number;
  cuttingRates: CuttingRate[];
}): CutQuoteResult {
  const { product, quantity, cuttingRates } = params;

  if (!product.permiteCorte || product.categoria !== "Lamina") {
    return {
      ok: false,
      reason: `El producto "${product.nombre}" no está configurado para corte de lámina.`,
    };
  }

  const sheetW = product.anchoEstandarM ?? 1.22;
  const sheetL = product.largoEstandarM ?? 2.44;
  const pieceW = Math.min(params.widthM, params.lengthM);
  const pieceL = Math.max(params.widthM, params.lengthM);
  const qty = Math.max(1, Math.min(200, Math.round(quantity)));

  if (pieceW <= 0.02 || pieceL <= 0.02) {
    return {
      ok: false,
      reason: "Las dimensiones de corte son demasiado pequeñas. Ingresa medidas de al menos 3 cm (1.2\").",
    };
  }

  const nesting = calculateSheetNesting(pieceW, pieceL, sheetW, sheetL);
  if (!nesting.fits) {
    const stdInW = formatInches(metersToInches(sheetW));
    const stdInL = formatInches(metersToInches(sheetL));
    return {
      ok: false,
      reason: `Una pieza de ${formatDualLength(pieceW)} × ${formatDualLength(pieceL)} supera el formato estándar de la lámina (${sheetW} × ${sheetL} m, equivalente a ${stdInW} × ${stdInL} / 4×8 pies).`,
      suggestion:
        "Puedes dividirla en piezas más pequeñas o escribirnos por WhatsApp para evaluar láminas de mayor formato o empalme.",
    };
  }

  const sheetAreaM2 = sheetW * sheetL;
  const pieceAreaM2 = pieceW * pieceL;
  const totalAreaM2 = pieceAreaM2 * qty;
  const areaFractionOfOneSheet = totalAreaM2 / sheetAreaM2;
  const sheetsRequired = Math.ceil(qty / nesting.perSheet);

  const thicknessMm = product.espesorMm ?? 3.18;
  const theoreticalWeightKg = Number((totalAreaM2 * thicknessMm * STEEL_DENSITY_KG_PER_M2_MM).toFixed(1));

  // Cálculo proporcional por área de lámina + referencia por peso teórico en kg
  const materialProportionalCop = roundCop(areaFractionOfOneSheet * product.precioUnitarioCop);
  const materialByWeightCop = roundCop(theoreticalWeightKg * product.precioKgCop);

  // Perímetro lineal aproximado de corte (descontando bordes compartidos con el filo de la lámina)
  const isFullSheet = Math.abs(pieceW - sheetW) < 0.02 && Math.abs(pieceL - sheetL) < 0.02;
  const rate = findCuttingRate(product, cuttingRates);

  let cutLinearMeters = 0;
  let cuttingFeeCop = 0;
  let cuttingMethodLabel = "Sin cortes adicionales (lámina completa)";

  if (!isFullSheet) {
    const touchesWidthEdge = Math.abs(pieceW - sheetW) < 0.02;
    const touchesLengthEdge = Math.abs(pieceL - sheetL) < 0.02;
    const perPieceCutM = touchesWidthEdge
      ? pieceW
      : touchesLengthEdge
        ? pieceL
        : pieceW + pieceL;
    cutLinearMeters = Number((perPieceCutM * qty).toFixed(2));
    const rawFee = Math.max(
      rate.tarifaMinimaCop,
      cutLinearMeters * (rate.tarifaPorMetroLinealCop || rate.tarifaPorCorteCop)
    );
    cuttingFeeCop = roundCop(rawFee);
    cuttingMethodLabel = `${rate.descripcion} · ~${cutLinearMeters} m lineales`;
  }

  const estimatedTotalCop = materialProportionalCop + cuttingFeeCop;

  let recommendation: string | undefined;
  if (!isFullSheet && areaFractionOfOneSheet >= 0.72 && areaFractionOfOneSheet <= 1.0) {
    recommendation = `El corte ocupa el ${Math.round(areaFractionOfOneSheet * 100)}% de una lámina completa (${formatCop(product.precioUnitarioCop)}). Puede convenirte llevar la hoja entera y aprovechar el retal.`;
  }

  const requestedSummary = `${qty} ${qty === 1 ? "pieza" : "piezas"} de ${formatDualLength(pieceW)} × ${formatDualLength(pieceL)}`;
  const standardFormatLabel = `Lámina 4×8 pies (${sheetW} × ${sheetL} m · 48" × 96")`;
  const materialFractionLabel = `${totalAreaM2.toFixed(2)} m² (${Math.round(areaFractionOfOneSheet * 100)}% de 1 lámina · caben ${nesting.perSheet} por hoja)`;

  const whatsappMessage = [
    `Hola, quiero confirmar esta cotización de corte en ${product.nombre}:`,
    `• Pedido: ${requestedSummary}`,
    `• Área / Peso aprox.: ${totalAreaM2.toFixed(2)} m² (~${theoreticalWeightKg} kg)`,
    `• Corte: ${cuttingMethodLabel}`,
    `• Estimado en web: ${formatCop(estimatedTotalCop)} (material ${formatCop(materialProportionalCop)} + corte ${formatCop(cuttingFeeCop)})`,
    `¿Tienen disponibilidad para recoger en patio?`,
  ].join("\n");

  return {
    ok: true,
    quote: {
      product,
      mode: "sheet",
      quantity: qty,
      requestedSummary,
      standardFormatLabel,
      materialFractionLabel,
      unitsRequired: sheetsRequired,
      piecesPerStandardUnit: nesting.perSheet,
      theoreticalWeightKg,
      materialProportionalCop,
      materialByWeightCop,
      cuttingMethodLabel,
      cuttingFeeCop,
      estimatedTotalCop,
      recommendation,
      whatsappMessage,
    },
  };
}

/**
 * Calcula una cotización detallada de corte personalizado de tubería o perfil.
 */
export function calculateTubeCutQuote(params: {
  product: InventoryProduct;
  cutLengthM: number;
  quantity: number;
  cuttingRates: CuttingRate[];
}): CutQuoteResult {
  const { product, cutLengthM, quantity, cuttingRates } = params;

  if (!product.permiteCorte || (product.categoria !== "Tuberia" && product.categoria !== "Perfil")) {
    return {
      ok: false,
      reason: `El producto "${product.nombre}" no está configurado para corte lineal.`,
    };
  }

  const standardLengthM = product.largoEstandarM ?? 6;
  const qty = Math.max(1, Math.min(200, Math.round(quantity)));

  if (cutLengthM <= 0.04) {
    return {
      ok: false,
      reason: "El largo del corte es demasiado pequeño. Ingresa al menos 5 cm (2\").",
    };
  }

  if (cutLengthM > standardLengthM + 0.005) {
    return {
      ok: false,
      reason: `El tramo solicitado (${formatDualLength(cutLengthM)}) supera el largo comercial estándar de ${standardLengthM} m (${formatInches(metersToInches(standardLengthM))}).`,
      suggestion:
        "Puedes solicitar varios tramos para soldar en obra o escribirnos por WhatsApp para revisar existencias de mayor longitud.",
    };
  }

  const isFullLength = Math.abs(cutLengthM - standardLengthM) < 0.015;
  const piecesPerBar = isFullLength
    ? 1
    : Math.max(1, Math.floor((standardLengthM + WORKSHOP_TOLERANCE_M) / cutLengthM));
  const barsRequired = Math.ceil(qty / piecesPerBar);
  const totalMeters = Number((cutLengthM * qty).toFixed(2));

  // Peso teórico en kg
  const linearWeight = product.pesoLinealKgM ?? 5;
  const theoreticalWeightKg = Number((totalMeters * linearWeight).toFixed(1));

  // Material proporcional por metro lineal + referencia por peso teórico en kg
  const materialProportionalCop = roundCop(totalMeters * product.precioUnitarioCop);
  const materialByWeightCop = roundCop(theoreticalWeightKg * product.precioKgCop);

  // Número de cortes: si sale exacto del largo estándar, el último trozo del tubo completo no necesita corte extra
  const rate = findCuttingRate(product, cuttingRates);
  let cutsCount = 0;
  let cuttingFeeCop = 0;
  let cuttingMethodLabel = "Sin cortes adicionales (tramo comercial de 6 m)";

  if (!isFullLength) {
    // Si lleva tramos sueltos: cada tramo requiere 1 corte (si completa exactamente una barra exacta, ahorra 1 corte por barra exacta)
    const exactFit = Math.abs(piecesPerBar * cutLengthM - standardLengthM) < 0.03;
    const fullBars = Math.floor(qty / piecesPerBar);
    const remainder = qty % piecesPerBar;
    cutsCount = exactFit
      ? fullBars * Math.max(0, piecesPerBar - 1) + remainder
      : qty;
    cutsCount = Math.max(1, cutsCount);

    const unitCutRate = rate.tarifaPorCorteCop || 6000;
    cuttingFeeCop = roundCop(Math.max(rate.tarifaMinimaCop, cutsCount * unitCutRate));
    cuttingMethodLabel = `${rate.descripcion} · ${cutsCount} ${cutsCount === 1 ? "corte" : "cortes"}`;
  }

  const estimatedTotalCop = materialProportionalCop + cuttingFeeCop;
  const leftoverM = Number((barsRequired * standardLengthM - totalMeters).toFixed(2));

  let recommendation: string | undefined;
  if (!isFullLength && barsRequired === 1 && leftoverM > 0.05 && totalMeters >= standardLengthM * 0.78) {
    recommendation = `Tu pedido cubre el ${Math.round((totalMeters / standardLengthM) * 100)}% de un tramo de ${standardLengthM} m (sobran ~${leftoverM} m). Puedes confirmar con el dueño si te conviene llevar el tubo completo.`;
  }

  const requestedSummary = `${qty} ${qty === 1 ? "tramo" : "tramos"} de ${formatDualLength(cutLengthM)}`;
  const standardFormatLabel = `Tramo estándar de ${standardLengthM} m (${formatInches(metersToInches(standardLengthM))})`;
  const materialFractionLabel = `${totalMeters} m totales (${piecesPerBar} ${piecesPerBar === 1 ? "pieza" : "piezas"} por tubo · ${barsRequired} ${barsRequired === 1 ? "tubo" : "tubos"} base)`;

  const whatsappMessage = [
    `Hola, quiero confirmar esta cotización de corte en ${product.nombre}:`,
    `• Pedido: ${requestedSummary} (${totalMeters} m totales)`,
    `• Peso teórico aprox.: ${theoreticalWeightKg} kg`,
    `• Corte: ${cuttingMethodLabel}`,
    `• Estimado en web: ${formatCop(estimatedTotalCop)} (material ${formatCop(materialProportionalCop)} + corte ${formatCop(cuttingFeeCop)})`,
    `¿Tienen disponibilidad para recoger en patio?`,
  ].join("\n");

  return {
    ok: true,
    quote: {
      product,
      mode: "tube",
      quantity: qty,
      requestedSummary,
      standardFormatLabel,
      materialFractionLabel,
      unitsRequired: barsRequired,
      piecesPerStandardUnit: piecesPerBar,
      theoreticalWeightKg,
      materialProportionalCop,
      materialByWeightCop,
      cuttingMethodLabel,
      cuttingFeeCop,
      estimatedTotalCop,
      recommendation,
      whatsappMessage,
    },
  };
}
