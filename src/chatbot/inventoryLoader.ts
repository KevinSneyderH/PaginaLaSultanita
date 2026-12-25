import readXlsxFile, { type Row } from "read-excel-file/universal-single-thread";
import { normalizeText, parseFractionOrNumber } from "./measurements";
import type {
  CuttingRate,
  CuttingType,
  FaqEntry,
  InventoryData,
  InventoryProduct,
  ProductCategory,
} from "./types";

function toStr(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).trim();
}

function toNum(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/[$,\s]/g, "").trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function normalizeCategory(raw: string): ProductCategory {
  const n = normalizeText(raw);
  if (n.includes("lamina") || n.includes("plancha")) return "Lamina";
  if (n.includes("perfil") || n.includes("angulo") || n.includes("viga") || n.includes("canal")) {
    return "Perfil";
  }
  if (n.includes("compra") || n.includes("no ferroso") || n.includes("cobre")) return "CompraMetal";
  if (n.includes("chatarra")) return "Chatarra";
  return "Tuberia";
}

function normalizeCuttingType(raw: string): CuttingType {
  const n = normalizeText(raw);
  if (n === "disco" || n === "cizalla" || n === "plasma" || n === "oxicorte") return n;
  return "";
}

function rowsToRecords(rows: Row[]): Record<string, unknown>[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map((cell) => normalizeText(toStr(cell)).replace(/\s+/g, "_"));
  const records: Record<string, unknown>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((cell) => cell === null || cell === undefined || toStr(cell) === "")) {
      continue;
    }
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (key) obj[key] = row[c];
    }
    records.push(obj);
  }
  return records;
}

function parseProductsSheet(rows: Row[]): InventoryProduct[] {
  const records = rowsToRecords(rows);
  const items: InventoryProduct[] = [];

  for (const r of records) {
    const sku = toStr(r.sku);
    const nombre = toStr(r.nombre);
    if (!sku && !nombre) continue;

    const diametroPulg = toStr(r.diametro_pulg);
    const espesorPulg = toStr(r.espesor_pulg);
    const permiteRaw = normalizeText(toStr(r.permite_corte));

    items.push({
      sku: sku || `ITEM-${items.length + 1}`,
      categoria: normalizeCategory(toStr(r.categoria)),
      nombre: nombre || sku,
      diametroPulg,
      diametroPulgNum: parseFractionOrNumber(diametroPulg),
      espesorPulg,
      espesorPulgNum: parseFractionOrNumber(espesorPulg),
      espesorMm: toNum(r.espesor_mm),
      cedula: toStr(r.cedula),
      largoEstandarM: toNum(r.largo_estandar_m),
      anchoEstandarM: toNum(r.ancho_estandar_m),
      unidadVenta: toStr(r.unidad_venta) || "unidad",
      precioUnitarioCop: toNum(r.precio_unitario_cop) ?? 0,
      precioKgCop: toNum(r.precio_kg_cop) ?? 0,
      pesoLinealKgM: toNum(r.peso_lineal_kg_m),
      permiteCorte: permiteRaw === "si" || permiteRaw === "yes" || permiteRaw === "true" || permiteRaw === "1",
      tipoCorte: normalizeCuttingType(toStr(r.tipo_corte)),
      stockEstado: toStr(r.stock_estado) || "Consultar",
      stockCantidad: toStr(r.stock_cantidad),
      notas: toStr(r.notas),
    });
  }

  return items;
}

function parseCuttingRatesSheet(rows: Row[]): CuttingRate[] {
  const records = rowsToRecords(rows);
  const rates: CuttingRate[] = [];

  for (const r of records) {
    const tipoCorte = normalizeCuttingType(toStr(r.tipo_corte));
    if (!tipoCorte) continue;

    rates.push({
      tipoCorte,
      aplicaA: toStr(r.aplica_a),
      espesorMaxMm: toNum(r.espesor_max_mm) ?? 50,
      tarifaPorCorteCop: toNum(r.tarifa_por_corte_cop) ?? 0,
      tarifaPorMetroLinealCop: toNum(r.tarifa_por_metro_lineal_cop) ?? 0,
      tarifaMinimaCop: toNum(r.tarifa_minima_cop) ?? 0,
      descripcion: toStr(r.descripcion) || `Corte (${tipoCorte})`,
    });
  }

  return rates;
}

function parseFaqSheet(rows: Row[]): FaqEntry[] {
  const records = rowsToRecords(rows);
  const faqs: FaqEntry[] = [];

  for (const r of records) {
    const tema = toStr(r.tema);
    const respuesta = toStr(r.respuesta);
    if (!tema || !respuesta) continue;

    const palabrasClave = toStr(r.palabras_clave)
      .split(",")
      .map((kw) => normalizeText(kw))
      .filter(Boolean);

    faqs.push({ tema, palabrasClave, respuesta });
  }

  return faqs;
}

/**
 * Parsea un ArrayBuffer o Blob de un archivo .xlsx multi-hoja (Productos, TarifasCorte, PreguntasFrecuentes).
 */
export async function parseInventoryWorkbook(
  input: ArrayBuffer | Blob,
  sourceLabel = "inventario.xlsx"
): Promise<InventoryData> {
  const sheets = await readXlsxFile(input);

  const findSheet = (target: string) =>
    sheets.find((s) => normalizeText(s.sheet) === normalizeText(target));

  const productosSheet = findSheet("Productos") ?? sheets[0];
  const tarifasSheet = findSheet("TarifasCorte");
  const faqSheet = findSheet("PreguntasFrecuentes");

  const products = productosSheet ? parseProductsSheet(productosSheet.data) : [];
  if (products.length === 0) {
    throw new Error("El archivo Excel no contiene productos válidos en la hoja 'Productos'.");
  }

  return {
    products,
    cuttingRates: tarifasSheet ? parseCuttingRatesSheet(tarifasSheet.data) : [],
    faqs: faqSheet ? parseFaqSheet(faqSheet.data) : [],
    sourceLabel,
    loadedAt: new Date().toISOString(),
  };
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Carga el inventario por defecto servido desde public/data/inventario.xlsx
 * respetando el subpath configurado en Vite (GitHub Pages).
 * Si una red/proxy bloquea la descarga directa del .xlsx, usa la copia
 * compilada directamente desde el mismo public/data/inventario.xlsx.
 */
export async function loadDefaultInventory(): Promise<InventoryData> {
  const base = import.meta.env?.BASE_URL ?? "/";
  const url = `${base}data/inventario.xlsx`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const buffer = await response.arrayBuffer();
    return await parseInventoryWorkbook(buffer, "inventario.xlsx");
  } catch {
    const { defaultInventoryBase64 } = await import("virtual:default-inventory-xlsx");
    return parseInventoryWorkbook(base64ToArrayBuffer(defaultInventoryBase64), "inventario.xlsx");
  }
}

/**
 * Permite al dueño/administrador cargar temporalmente otro archivo .xlsx local para probar precios.
 */
export async function parseInventoryFromFile(file: File): Promise<InventoryData> {
  const buffer = await file.arrayBuffer();
  return parseInventoryWorkbook(buffer, file.name);
}
