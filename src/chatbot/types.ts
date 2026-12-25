export type ProductCategory = "Tuberia" | "Lamina" | "Perfil" | "CompraMetal" | "Chatarra";

export type CuttingType = "disco" | "cizalla" | "plasma" | "oxicorte" | "";

export type LengthUnit = "in" | "ft" | "cm" | "mm" | "m";

export interface InventoryProduct {
  sku: string;
  categoria: ProductCategory;
  nombre: string;
  diametroPulg: string;
  diametroPulgNum: number | null;
  espesorPulg: string;
  espesorPulgNum: number | null;
  espesorMm: number | null;
  cedula: string;
  largoEstandarM: number | null;
  anchoEstandarM: number | null;
  unidadVenta: string;
  precioUnitarioCop: number;
  precioKgCop: number;
  pesoLinealKgM: number | null;
  permiteCorte: boolean;
  tipoCorte: CuttingType;
  stockEstado: string;
  stockCantidad: string;
  notas: string;
}

export interface CuttingRate {
  tipoCorte: CuttingType;
  aplicaA: string;
  espesorMaxMm: number;
  tarifaPorCorteCop: number;
  tarifaPorMetroLinealCop: number;
  tarifaMinimaCop: number;
  descripcion: string;
}

export interface FaqEntry {
  tema: string;
  palabrasClave: string[];
  respuesta: string;
}

export interface InventoryData {
  products: InventoryProduct[];
  cuttingRates: CuttingRate[];
  faqs: FaqEntry[];
  sourceLabel: string;
  loadedAt: string;
}

export interface CutQuoteBreakdown {
  product: InventoryProduct;
  mode: "sheet" | "tube";
  quantity: number;
  requestedSummary: string;
  standardFormatLabel: string;
  materialFractionLabel: string;
  unitsRequired: number;
  piecesPerStandardUnit: number;
  theoreticalWeightKg: number;
  materialProportionalCop: number;
  materialByWeightCop: number;
  cuttingMethodLabel: string;
  cuttingFeeCop: number;
  estimatedTotalCop: number;
  recommendation?: string;
  whatsappMessage: string;
}

export interface CutQuoteError {
  ok: false;
  reason: string;
  suggestion?: string;
}

export interface CutQuoteSuccess {
  ok: true;
  quote: CutQuoteBreakdown;
}

export type CutQuoteResult = CutQuoteSuccess | CutQuoteError;

export interface ProductSuggestion {
  product: InventoryProduct;
  priceLabel: string;
}

export interface QuickReply {
  label: string;
  prompt: string;
  action?: "open-cut-form";
  cutMode?: "sheet" | "tube";
  sku?: string;
}

export interface BotResponse {
  text: string;
  quote?: CutQuoteBreakdown;
  products?: ProductSuggestion[];
  quickReplies?: QuickReply[];
  whatsappFallback?: {
    label: string;
    message: string;
  };
}

export interface ChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  timestamp: string;
  quote?: CutQuoteBreakdown;
  products?: ProductSuggestion[];
  quickReplies?: QuickReply[];
  whatsappFallback?: {
    label: string;
    message: string;
  };
}

export interface ConversationContext {
  lastProduct?: InventoryProduct;
  pendingCutMode?: "sheet" | "tube";
  pendingQuantity?: number;
}

export interface ChatProvider {
  readonly name: string;
  sendMessage(
    input: string,
    inventory: InventoryData,
    context: ConversationContext
  ): Promise<{ response: BotResponse; nextContext: ConversationContext }>;
}
