import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { LocalExcelChatProvider } from "../engine";
import { parseInventoryWorkbook } from "../inventoryLoader";
import {
  formatInches,
  parseFractionOrNumber,
  parseMeasurementsFromQuery,
  toMeters,
} from "../measurements";
import { calculateSheetCutQuote, calculateTubeCutQuote } from "../quoteCalculator";

const XLSX_PATH = resolve(import.meta.dir, "../../../public/data/inventario.xlsx");

async function loadTestInventory() {
  const buf = await Bun.file(XLSX_PATH).arrayBuffer();
  return parseInventoryWorkbook(buf, "inventario.xlsx");
}

describe("measurements parser (imperial & metric)", () => {
  test("parses fractions, mixed numbers, and decimals", () => {
    expect(parseFractionOrNumber("1/2")).toBeCloseTo(0.5, 4);
    expect(parseFractionOrNumber('3/16"')).toBeCloseTo(0.1875, 4);
    expect(parseFractionOrNumber("2 1/2")).toBeCloseTo(2.5, 4);
    expect(parseFractionOrNumber("2-1/2")).toBeCloseTo(2.5, 4);
    expect(parseFractionOrNumber("1,5")).toBeCloseTo(1.5, 4);
  });

  test("formats inches back to workshop fractions", () => {
    expect(formatInches(0.1875)).toBe('3/16"');
    expect(formatInches(2.5)).toBe('2 1/2"');
    expect(formatInches(24)).toBe('24"');
  });

  test("extracts sheet thickness in inches and 2D cut dimensions in inches", () => {
    const parsed = parseMeasurementsFromQuery('Cuánto vale un corte de lámina de 3/16" de 24" x 36"');
    expect(parsed.thicknessInches).toBeCloseTo(0.1875, 4);
    expect(parsed.sheetDimensions).toBeDefined();
    expect(parsed.sheetDimensions!.widthM).toBeCloseTo(toMeters(24, "in"), 3);
    expect(parsed.sheetDimensions!.lengthM).toBeCloseTo(toMeters(36, "in"), 3);
  });

  test("extracts tube diameter in inches, schedule, cut length, and quantity", () => {
    const parsed = parseMeasurementsFromQuery(
      "¿Tienen tubo de 2 pulgadas cédula 40? Necesito 4 tramos de 1.5 metros"
    );
    expect(parsed.diameterInches).toBe(2);
    expect(parsed.schedule).toBe("Sch 40");
    expect(parsed.quantity).toBe(4);
    expect(parsed.cutLengthM).toBeCloseTo(1.5, 3);
  });

  test("extracts spoken Spanish fractions and gauges", () => {
    const spoken = parseMeasurementsFromQuery("Tubo de 2 y media pulgadas cortado a 40 pulgadas");
    expect(spoken.diameterInches).toBeCloseTo(2.5, 3);
    expect(spoken.cutLengthM).toBeCloseTo(toMeters(40, "in"), 3);

    const gauge = parseMeasurementsFromQuery("Lámina calibre 16 de 60 x 80 cm");
    expect(gauge.gauge).toBe(16);
    expect(gauge.thicknessMm).toBe(1.5);
    expect(gauge.sheetDimensions?.widthM).toBeCloseTo(0.6, 3);
    expect(gauge.sheetDimensions?.lengthM).toBeCloseTo(0.8, 3);
  });
});

describe("Excel workbook loading & custom cut calculator", () => {
  test("loads all 3 sheets from public/data/inventario.xlsx", async () => {
    const inv = await loadTestInventory();
    expect(inv.products.length).toBeGreaterThanOrEqual(25);
    expect(inv.cuttingRates.length).toBeGreaterThanOrEqual(4);
    expect(inv.faqs.length).toBeGreaterThanOrEqual(4);
  });

  test("calculates proportional sheet cut + cutting fee + theoretical weight", async () => {
    const inv = await loadTestInventory();
    const sheet = inv.products.find((p) => p.sku === "LAM-HR-3-16")!;
    const res = calculateSheetCutQuote({
      product: sheet,
      widthM: toMeters(24, "in"),
      lengthM: toMeters(36, "in"),
      quantity: 2,
      cuttingRates: inv.cuttingRates,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.quote.piecesPerStandardUnit).toBe(4);
      expect(res.quote.unitsRequired).toBe(1);
      expect(res.quote.theoreticalWeightKg).toBeGreaterThan(35);
      expect(res.quote.cuttingFeeCop).toBeGreaterThanOrEqual(18000);
      expect(res.quote.estimatedTotalCop).toBe(
        res.quote.materialProportionalCop + res.quote.cuttingFeeCop
      );
      expect(res.quote.whatsappMessage).toContain("Lámina Negra HR 3/16");
    }
  });

  test("rejects sheet cut larger than 4x8 ft standard sheet", async () => {
    const inv = await loadTestInventory();
    const sheet = inv.products.find((p) => p.sku === "LAM-HR-1-4")!;
    const res = calculateSheetCutQuote({
      product: sheet,
      widthM: 1.5,
      lengthM: 3.0,
      quantity: 1,
      cuttingRates: inv.cuttingRates,
    });

    expect(res.ok).toBe(false);
  });

  test("calculates tube custom cut (4 tramos de 1.5m = 1 barra exacta de 6m)", async () => {
    const inv = await loadTestInventory();
    const tube = inv.products.find((p) => p.sku === "TUB-AC-2-S40")!;
    const res = calculateTubeCutQuote({
      product: tube,
      cutLengthM: 1.5,
      quantity: 4,
      cuttingRates: inv.cuttingRates,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.quote.piecesPerStandardUnit).toBe(4);
      expect(res.quote.unitsRequired).toBe(1);
      expect(res.quote.theoreticalWeightKg).toBeCloseTo(6 * 5.44, 0);
      expect(res.quote.cuttingMethodLabel).toContain("3 cortes");
      expect(res.quote.estimatedTotalCop).toBe(
        res.quote.materialProportionalCop + res.quote.cuttingFeeCop
      );
    }
  });
});

describe("LocalExcelChatProvider conversational flows", () => {
  test("answers FAQ about delivery policy and Saturday hours", async () => {
    const inv = await loadTestInventory();
    const bot = new LocalExcelChatProvider();

    const delivery = await bot.sendMessage("¿Hacen domicilios?", inv, {});
    expect(delivery.response.text.toLowerCase()).toContain("no prestamos servicio de domicilio");

    const hours = await bot.sendMessage("¿Cuál es el horario los sábados?", inv, {});
    expect(hours.response.text).toContain("12:30 p.m.");
  });

  test("quotes a custom sheet cut in one sentence", async () => {
    const inv = await loadTestInventory();
    const bot = new LocalExcelChatProvider();

    const { response } = await bot.sendMessage(
      'Necesito 2 cortes de lámina de 1/4" de 24" x 36"',
      inv,
      {}
    );
    expect(response.quote).toBeDefined();
    expect(response.quote!.product.sku).toBe("LAM-HR-1-4");
    expect(response.quote!.quantity).toBe(2);
  });

  test("handles multi-turn cut flow (asks for dimensions, then computes)", async () => {
    const inv = await loadTestInventory();
    const bot = new LocalExcelChatProvider();

    const step1 = await bot.sendMessage('Quiero cortar un tubo de 4" cédula 40', inv, {});
    expect(step1.response.quote).toBeUndefined();
    expect(step1.nextContext.lastProduct?.sku).toBe("TUB-AC-4-S40");

    const step2 = await bot.sendMessage("3 tramos de 1.8 metros", inv, step1.nextContext);
    expect(step2.response.quote).toBeDefined();
    expect(step2.response.quote!.product.sku).toBe("TUB-AC-4-S40");
    expect(step2.response.quote!.quantity).toBe(3);
  });

  test("suggests closest alternative sizes when exact inch size is not in stock", async () => {
    const inv = await loadTestInventory();
    const bot = new LocalExcelChatProvider();

    const res = await bot.sendMessage('¿Tienen tubo de 5 pulgadas?', inv, {});
    expect(res.response.products?.length).toBeGreaterThanOrEqual(2);
    expect(res.response.text.toLowerCase()).toContain("equivalentes");
  });

  test("replies warmly to polite thanks/closing messages", async () => {
    const inv = await loadTestInventory();
    const bot = new LocalExcelChatProvider();

    const res = await bot.sendMessage("Muchas gracias!", inv, {});
    expect(res.response.text.toLowerCase()).toContain("con mucho gusto");
    expect(res.response.whatsappFallback).toBeDefined();
  });
});
