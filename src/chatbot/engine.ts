import { business } from "../config/business";
import {
  formatCop,
  formatInches,
  normalizeText,
  parseMeasurementsFromQuery,
  type ParsedQueryMeasurements,
} from "./measurements";
import { calculateSheetCutQuote, calculateTubeCutQuote } from "./quoteCalculator";
import type {
  BotResponse,
  ChatProvider,
  ConversationContext,
  InventoryData,
  InventoryProduct,
  ProductCategory,
  ProductSuggestion,
  QuickReply,
} from "./types";

function formatProductPrice(p: InventoryProduct): string {
  const unitLabel =
    p.unidadVenta === "metro"
      ? "/ m"
      : p.unidadVenta === "lamina"
        ? "/ lámina (4×8 pies)"
        : p.unidadVenta === "kilo"
          ? "/ kg (compra)"
          : `/ ${p.unidadVenta}`;
  return `${formatCop(p.precioUnitarioCop)} ${unitLabel}`;
}

function toSuggestion(product: InventoryProduct): ProductSuggestion {
  return {
    product,
    priceLabel: formatProductPrice(product),
  };
}

function detectCategoryFromText(text: string): ProductCategory | null {
  if (/\b(cobre|bronce|aluminio|no ferroso)\b/.test(text)) return "CompraMetal";
  if (/\b(chatarra|desmantelamiento|reciclaje|vender metal|compran)\b/.test(text)) return "Chatarra";
  if (/\b(lamina|plancha|placa|hoja|cold rolled|hot rolled|\bhr\b|\bcr\b|calibre|cal\.?\s*\d+)\b/.test(text)) {
    return "Lamina";
  }
  if (/\b(angulo|viga|canal|ipe|perfil|perfileria)\b/.test(text)) return "Perfil";
  if (/\b(tubo|tuberia|cedula|ced\.?|sch\s*\d+|pilote|estructural)\b/.test(text)) return "Tuberia";
  return null;
}

function isCutIntent(text: string, m: ParsedQueryMeasurements, ctx: ConversationContext): boolean {
  if (/\b(cort|a medida|a la medida|tramo|tramos|pedazo|pedazos|pieza|piezas|fraccion|retal)\b/.test(text)) {
    return true;
  }
  if (m.sheetDimensions || m.cutLengthM) return true;
  if (ctx.pendingCutMode && (m.diameterInches || m.thicknessInches || m.thicknessMm)) return true;
  return false;
}

function scoreProductMatch(
  product: InventoryProduct,
  text: string,
  category: ProductCategory | null,
  m: ParsedQueryMeasurements
): number {
  let score = 0;

  if (category && product.categoria === category) {
    score += 30;
  } else if (category && product.categoria !== category) {
    // Si pide explícitamente lámina y el producto es tubería, penalizar fuerte
    return -100;
  }

  const nameNorm = normalizeText(`${product.nombre} ${product.cedula} ${product.notas} ${product.sku}`);

  // Coincidencia de palabras clave específicas (cobre, bronce, aluminio, ángulo, canal, viga)
  for (const kw of ["cobre", "bronce", "aluminio", "angulo", "canal", "viga", "ipe", "cold rolled", "estructural"]) {
    if (text.includes(kw)) {
      if (nameNorm.includes(kw)) score += 45;
      else if (category === "CompraMetal" || category === "Perfil") score -= 15;
    }
  }

  // Cédula (Sch 40 / Sch 80)
  if (m.schedule) {
    if (normalizeText(product.cedula) === normalizeText(m.schedule)) {
      score += 40;
    } else if (product.categoria === "Tuberia") {
      score -= 10;
    }
  }

  // Calibre
  if (m.gauge) {
    if (normalizeText(product.cedula).includes(`cal ${m.gauge}`)) {
      score += 55;
    }
  }

  // Diámetro en pulgadas (tubería / perfiles)
  if (m.diameterInches && product.diametroPulgNum !== null) {
    const diff = Math.abs(product.diametroPulgNum - m.diameterInches);
    if (diff < 0.05) {
      score += 65;
    } else if (diff <= 0.55) {
      score += 18;
    } else {
      score -= 20;
    }
  }

  // Espesor en pulgadas o mm (láminas / tubos estructurales / ángulos)
  if (m.thicknessInches && product.espesorPulgNum !== null) {
    const diff = Math.abs(product.espesorPulgNum - m.thicknessInches);
    if (diff < 0.02) {
      score += 65;
    } else if (diff <= 0.13) {
      score += 15;
    } else {
      score -= 20;
    }
  } else if (m.thicknessMm && product.espesorMm !== null) {
    const diff = Math.abs(product.espesorMm - m.thicknessMm);
    if (diff <= 0.4) {
      score += 55;
    } else if (diff <= 1.8) {
      score += 15;
    } else {
      score -= 15;
    }
  }

  return score;
}

function findExactAndAlternativeMatches(
  products: InventoryProduct[],
  text: string,
  category: ProductCategory | null,
  m: ParsedQueryMeasurements
): { best: InventoryProduct | null; exactSize: boolean; matches: InventoryProduct[] } {
  const scored = products
    .map((p) => ({ product: p, score: scoreProductMatch(p, text, category, m) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return { best: null, exactSize: false, matches: [] };
  }

  const top = scored[0].product;

  // Verificar si la medida solicitada (diámetro en tubo o espesor en lámina) coincide exactamente
  let exactSize = true;
  if (m.diameterInches && (category === "Tuberia" || category === "Perfil")) {
    exactSize =
      top.diametroPulgNum !== null && Math.abs(top.diametroPulgNum - m.diameterInches) < 0.05;
  } else if (m.thicknessInches && category === "Lamina") {
    exactSize =
      top.espesorPulgNum !== null && Math.abs(top.espesorPulgNum - m.thicknessInches) < 0.02;
  } else if (m.thicknessMm && category === "Lamina") {
    exactSize = top.espesorMm !== null && Math.abs(top.espesorMm - m.thicknessMm) <= 0.4;
  }

  // Si no hubo medida exacta, ordenar por cercanía dimensional para ofrecer alternativas reales
  if (!exactSize && category) {
    const sameCat = products.filter((p) => p.categoria === category);
    const byProximity = [...sameCat].sort((a, b) => {
      if (m.diameterInches && a.diametroPulgNum !== null && b.diametroPulgNum !== null) {
        return Math.abs(a.diametroPulgNum - m.diameterInches) - Math.abs(b.diametroPulgNum - m.diameterInches);
      }
      if (m.thicknessMm && a.espesorMm !== null && b.espesorMm !== null) {
        return Math.abs(a.espesorMm - m.thicknessMm) - Math.abs(b.espesorMm - m.thicknessMm);
      }
      return 0;
    });
    return {
      best: byProximity[0] ?? top,
      exactSize: false,
      matches: byProximity.slice(0, 3),
    };
  }

  return {
    best: top,
    exactSize: true,
    matches: scored.slice(0, 5).map((s) => s.product),
  };
}

function matchFaq(text: string, inventory: InventoryData): string | null {
  let bestAnswer: string | null = null;
  let bestHits = 0;

  for (const faq of inventory.faqs) {
    let hits = 0;
    for (const kw of faq.palabrasClave) {
      if (kw && text.includes(kw)) hits++;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestAnswer = faq.respuesta;
    }
  }

  return bestHits > 0 ? bestAnswer : null;
}

export const INITIAL_QUICK_REPLIES: QuickReply[] = [
  { label: "📐 Cotizar corte a medida", prompt: "Quiero cotizar un corte a medida", action: "open-cut-form" },
  { label: "Tubería en pulgadas", prompt: "¿Qué tubería de acero tienen disponible?" },
  { label: "Láminas 4×8 pies", prompt: "Muéstrame las láminas disponibles y precios" },
  { label: "Vender cobre / chatarra", prompt: "¿Cuánto pagan por cobre, aluminio y chatarra?" },
  { label: "Horarios y ubicación", prompt: "¿Cuáles son los horarios y la dirección?" },
];

export const PERSISTENT_SHORTCUTS: QuickReply[] = [
  { label: "📐 Corte", prompt: "Cotizar corte", action: "open-cut-form" },
  { label: "Tubos", prompt: "¿Qué tubería tienen disponible?" },
  { label: "Láminas", prompt: "Muéstrame las láminas disponibles" },
  { label: "Perfiles", prompt: "¿Qué ángulos, canales y vigas tienen?" },
  { label: "Metales", prompt: "¿Cuánto pagan por cobre, bronce y aluminio?" },
  { label: "Horarios", prompt: "¿Cuáles son los horarios de atención?" },
  { label: "Ubicación", prompt: "¿Cuál es la dirección?" },
];

export class LocalExcelChatProvider implements ChatProvider {
  readonly name = "LocalExcelChatProvider";

  async sendMessage(
    rawInput: string,
    inventory: InventoryData,
    context: ConversationContext
  ): Promise<{ response: BotResponse; nextContext: ConversationContext }> {
    const input = rawInput.trim();
    const text = normalizeText(input);

    // 1. Saludo o solicitud de ayuda
    if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|menu|ayuda|inicio)\b/.test(text) && text.length < 28) {
      return {
        response: {
          text: `¡Hola! Soy el asistente de **${business.shortName}**. Puedo consultar nuestro catálogo (${inventory.products.length} referencias), calcular cortes personalizados de láminas y tubos en pulgadas o centímetros, y resolver dudas de horarios o ubicación.`,
          quickReplies: INITIAL_QUICK_REPLIES,
        },
        nextContext: {},
      };
    }

    // 1b. Agradecimientos o cierres amables
    if (
      /^(gracias|muchas gracias|mil gracias|ok|okay|listo|vale|perfecto|excelente|genial|super|de una|chao|adios|hasta luego|todo claro)\b/.test(
        text
      ) &&
      text.length < 32
    ) {
      return {
        response: {
          text: `¡Con mucho gusto! Cuando quieras confirmar disponibilidad o negociar precio por volumen, puedes escribirle directo al dueño por WhatsApp. Aquí sigo si necesitas otra medida o cotización.`,
          quickReplies: [
            { label: "📐 Cotizar otro corte", prompt: "Cotizar corte", action: "open-cut-form" },
            { label: "Horarios y ubicación", prompt: "¿Cuáles son los horarios y la dirección?" },
          ],
          whatsappFallback: {
            label: "Escribir al dueño por WhatsApp",
            message: business.defaultWhatsappMessage,
          },
        },
        nextContext: context,
      };
    }

    const measurements = parseMeasurementsFromQuery(input);
    const detectedCategory = detectCategoryFromText(text);
    const wantsCut = isCutIntent(text, measurements, context);

    // 2. Preguntas frecuentes de negocio (si NO está pidiendo un corte o medida concreta)
    const isDirectMeasureQuery = Boolean(
      measurements.sheetDimensions ||
        measurements.cutLengthM ||
        measurements.diameterInches ||
        measurements.thicknessInches ||
        measurements.gauge
    );

    if (!isDirectMeasureQuery && !detectedCategory) {
      const faqAnswer = matchFaq(text, inventory);
      if (faqAnswer) {
        return {
          response: {
            text: faqAnswer,
            quickReplies: [
              { label: "📐 Cotizar corte a medida", prompt: "Cotizar corte", action: "open-cut-form" },
              { label: "Ver tubería", prompt: "¿Qué tubería tienen?" },
              { label: "Ver láminas", prompt: "¿Qué láminas tienen?" },
            ],
            whatsappFallback: {
              label: "Hablar con el dueño por WhatsApp",
              message: `Hola, tengo una consulta sobre ${business.shortName}: ${input}`,
            },
          },
          nextContext: context,
        };
      }
    }

    // 3. Compra de metales no ferrosos y chatarra
    if (detectedCategory === "CompraMetal" || detectedCategory === "Chatarra") {
      const { matches } = findExactAndAlternativeMatches(
        inventory.products,
        text,
        null,
        measurements
      );
      const buyProducts =
        matches.filter((p) => p.categoria === "CompraMetal" || p.categoria === "Chatarra");
      const list =
        buyProducts.length > 0
          ? buyProducts
          : inventory.products.filter((p) => p.categoria === "CompraMetal" || p.categoria === "Chatarra");

      return {
        response: {
          text: "Compramos cobre, bronce, aluminio y chatarra industrial con pesaje a la vista en nuestro patio. Estos son los precios referenciales de compra hoy (sujetos a limpieza, clasificación y volumen):",
          products: list.map(toSuggestion),
          whatsappFallback: {
            label: "Cotizar venta de material por WhatsApp",
            message: `Hola, quiero vender metal / chatarra en ${business.shortName}. Consulta: ${input}`,
          },
        },
        nextContext: {},
      };
    }

    // 4. Flujo de corte personalizado (lámina o tubería/perfil)
    const effectiveCategory: ProductCategory | null =
      detectedCategory ??
      (measurements.sheetDimensions
        ? "Lamina"
        : measurements.cutLengthM && context.lastProduct
          ? context.lastProduct.categoria
          : context.pendingCutMode === "sheet"
            ? "Lamina"
            : context.pendingCutMode === "tube"
              ? "Tuberia"
              : null);

    if (wantsCut) {
      let targetProduct: InventoryProduct | null = null;
      let exactSize = true;
      let alternatives: InventoryProduct[] = [];

      // Si el usuario dio especificación de producto en este turno, buscarla; si no, reusar lastProduct del contexto
      const specifiesProduct = Boolean(
        detectedCategory ||
          measurements.diameterInches ||
          measurements.thicknessInches ||
          measurements.thicknessMm ||
          measurements.gauge ||
          measurements.schedule
      );

      if (specifiesProduct) {
        const found = findExactAndAlternativeMatches(
          inventory.products.filter((p) => p.permiteCorte),
          text,
          effectiveCategory,
          measurements
        );
        targetProduct = found.best;
        exactSize = found.exactSize;
        alternatives = found.matches;
      } else if (context.lastProduct && context.lastProduct.permiteCorte) {
        targetProduct = context.lastProduct;
      }

      // Si pidió una medida exacta (ej. tubo de 5" o lámina de 5/16") que no está en Excel, ofrecer alternativas
      if (targetProduct && !exactSize && alternatives.length > 0) {
        const askedLabel = measurements.diameterInches
          ? formatInches(measurements.diameterInches)
          : measurements.thicknessInches
            ? formatInches(measurements.thicknessInches)
            : `${measurements.thicknessMm} mm`;

        return {
          response: {
            text: `En este momento no tenemos la medida exacta de ${askedLabel} registrada en el inventario, pero podemos asesorarte con estas medidas equivalentes disponibles:`,
            products: alternatives.map(toSuggestion),
            quickReplies: alternatives.slice(0, 2).map((alt) => ({
              label: `📐 Cotizar corte en ${alt.diametroPulg || alt.espesorPulg}"`,
              prompt: `Cotizar corte en ${alt.nombre}`,
              action: "open-cut-form",
              cutMode: alt.categoria === "Lamina" ? "sheet" : "tube",
              sku: alt.sku,
            })),
            whatsappFallback: {
              label: `Consultar medida ${askedLabel} por WhatsApp`,
              message: `Hola, estoy buscando ${input}. ¿Tienen disponibilidad o una medida equivalente?`,
            },
          },
          nextContext: { lastProduct: alternatives[0], pendingCutMode: effectiveCategory === "Lamina" ? "sheet" : "tube" },
        };
      }

      // Caso A: Corte de lámina con dimensiones 2D listas
      if (targetProduct && targetProduct.categoria === "Lamina" && measurements.sheetDimensions) {
        const qty = measurements.quantity ?? context.pendingQuantity ?? 1;
        const result = calculateSheetCutQuote({
          product: targetProduct,
          widthM: measurements.sheetDimensions.widthM,
          lengthM: measurements.sheetDimensions.lengthM,
          quantity: qty,
          cuttingRates: inventory.cuttingRates,
        });

        if (!result.ok) {
          return {
            response: {
              text: `${result.reason}${result.suggestion ? ` ${result.suggestion}` : ""}`,
              quickReplies: [
                {
                  label: "📐 Ajustar medidas en cotizador",
                  prompt: "Abrir cotizador",
                  action: "open-cut-form",
                  cutMode: "sheet",
                  sku: targetProduct.sku,
                },
              ],
              whatsappFallback: {
                label: "Consultar corte especial por WhatsApp",
                message: `Hola, necesito un corte especial en ${targetProduct.nombre}: ${input}`,
              },
            },
            nextContext: { lastProduct: targetProduct, pendingCutMode: "sheet" },
          };
        }

        return {
          response: {
            text: `Aquí tienes la cotización estimada para tu corte personalizado en ${targetProduct.nombre}:`,
            quote: result.quote,
            quickReplies: [
              {
                label: "📐 Cambiar medidas",
                prompt: "Ajustar medidas",
                action: "open-cut-form",
                cutMode: "sheet",
                sku: targetProduct.sku,
              },
              { label: "Ver otras láminas", prompt: "¿Qué otras láminas tienen?" },
            ],
          },
          nextContext: { lastProduct: targetProduct },
        };
      }

      // Caso B: Corte de tubería o perfil con largo lineal listo
      if (
        targetProduct &&
        (targetProduct.categoria === "Tuberia" || targetProduct.categoria === "Perfil") &&
        measurements.cutLengthM
      ) {
        const qty = measurements.quantity ?? context.pendingQuantity ?? 1;
        const result = calculateTubeCutQuote({
          product: targetProduct,
          cutLengthM: measurements.cutLengthM,
          quantity: qty,
          cuttingRates: inventory.cuttingRates,
        });

        if (!result.ok) {
          return {
            response: {
              text: `${result.reason}${result.suggestion ? ` ${result.suggestion}` : ""}`,
              quickReplies: [
                {
                  label: "📐 Ajustar largo en cotizador",
                  prompt: "Abrir cotizador",
                  action: "open-cut-form",
                  cutMode: "tube",
                  sku: targetProduct.sku,
                },
              ],
              whatsappFallback: {
                label: "Consultar largo especial por WhatsApp",
                message: `Hola, necesito un corte especial en ${targetProduct.nombre}: ${input}`,
              },
            },
            nextContext: { lastProduct: targetProduct, pendingCutMode: "tube" },
          };
        }

        return {
          response: {
            text: `Aquí tienes la cotización estimada para tu corte a medida en ${targetProduct.nombre}:`,
            quote: result.quote,
            quickReplies: [
              {
                label: "📐 Cambiar largo o cantidad",
                prompt: "Ajustar corte",
                action: "open-cut-form",
                cutMode: "tube",
                sku: targetProduct.sku,
              },
              { label: "Ver otra tubería", prompt: "¿Qué otra tubería tienen?" },
            ],
          },
          nextContext: { lastProduct: targetProduct },
        };
      }

      // Caso C: Faltan medidas o falta elegir el producto -> guiar al usuario y ofrecer mini-asistente
      if (targetProduct) {
        const isSheet = targetProduct.categoria === "Lamina";
        return {
          response: {
            text: isSheet
              ? `Perfecto, trabajamos corte a medida en **${targetProduct.nombre}** (hoja 4×8 pies). Indícame el ancho × largo y cuántas piezas necesitas (por ejemplo: *"2 piezas de 24\\" x 36\\""* o *"60 x 80 cm"*), o usa el cotizador guiado:`
              : `Perfecto, hacemos corte a medida en **${targetProduct.nombre}** (tramo estándar de ${targetProduct.largoEstandarM ?? 6} m). Indícame el largo de cada tramo y la cantidad (por ejemplo: *"4 tramos de 1.5 m"* o *"3 piezas de 40 pulgadas"*), o usa el cotizador guiado:`,
            quickReplies: [
              {
                label: "📐 Abrir cotizador de corte",
                prompt: "Abrir cotizador",
                action: "open-cut-form",
                cutMode: isSheet ? "sheet" : "tube",
                sku: targetProduct.sku,
              },
              isSheet
                ? { label: 'Ej: 2 piezas de 24" × 36"', prompt: '2 piezas de 24" x 36"' }
                : { label: "Ej: 4 tramos de 1.5 m", prompt: "4 tramos de 1.5 metros" },
            ],
          },
          nextContext: {
            lastProduct: targetProduct,
            pendingCutMode: isSheet ? "sheet" : "tube",
            pendingQuantity: measurements.quantity,
          },
        };
      }

      // Pidió un corte sin especificar si es lámina o tubo
      return {
        response: {
          text: "¡Claro! Hacemos cortes personalizados de láminas (formato 4×8 pies) y tubería o perfiles (tramos de 6 m), aceptando medidas en pulgadas, centímetros o metros. Dime qué material necesitas o abre el cotizador guiado:",
          quickReplies: [
            {
              label: "📐 Corte de lámina",
              prompt: "Cotizar corte de lámina",
              action: "open-cut-form",
              cutMode: "sheet",
            },
            {
              label: "📐 Corte de tubería / perfil",
              prompt: "Cotizar corte de tubería",
              action: "open-cut-form",
              cutMode: "tube",
            },
            { label: 'Ej: Lámina 3/16" 24"×36"', prompt: 'Cuánto vale un corte de lámina 3/16" de 24" x 36"' },
            { label: 'Ej: Tubo 2" · 4 tramos 1.5m', prompt: 'Cotizar tubo de 2" sch 40, 4 tramos de 1.5 metros' },
          ],
        },
        nextContext: {},
      };
    }

    // 5. Consulta general de catálogo / precios / disponibilidad
    const wantsCatalog =
      detectedCategory !== null ||
      isDirectMeasureQuery ||
      /\b(catalogo|productos|lista|inventario|tienen|disponible|precio|precios|cuanto vale|cuanto cuesta)\b/.test(text);

    if (wantsCatalog) {
      const { best, exactSize, matches } = findExactAndAlternativeMatches(
        inventory.products,
        text,
        detectedCategory,
        measurements
      );

      if (matches.length > 0) {
        const askedSize = measurements.diameterInches
          ? formatInches(measurements.diameterInches)
          : measurements.thicknessInches
            ? formatInches(measurements.thicknessInches)
            : measurements.thicknessMm
              ? `${measurements.thicknessMm} mm`
              : null;

        const intro =
          !exactSize && askedSize
            ? `No encontré la medida exacta de ${askedSize} en el inventario, pero estas son las referencias equivalentes más cercanas:`
            : matches.length === 1 && best
              ? `Sí, tenemos esta referencia en catálogo (precio estimado negociable por volumen):`
              : `Estas son las referencias más relevantes de nuestro inventario (precios referenciales en COP):`;

        const cuttable = matches.find((p) => p.permiteCorte);
        const quickReplies: QuickReply[] = [];
        if (cuttable) {
          quickReplies.push({
            label: `📐 Cotizar corte en ${cuttable.categoria === "Lamina" ? cuttable.espesorPulg : cuttable.diametroPulg}"`,
            prompt: `Cotizar corte en ${cuttable.nombre}`,
            action: "open-cut-form",
            cutMode: cuttable.categoria === "Lamina" ? "sheet" : "tube",
            sku: cuttable.sku,
          });
        }
        quickReplies.push({ label: "Horarios y ubicación", prompt: "¿Cuáles son los horarios y la dirección?" });

        return {
          response: {
            text: intro,
            products: matches.map(toSuggestion),
            quickReplies,
            whatsappFallback: {
              label: "Confirmar stock y precio por WhatsApp",
              message: `Hola, quisiera confirmar disponibilidad y precio sobre: ${input}`,
            },
          },
          nextContext: best ? { lastProduct: best } : context,
        };
      }

      // Pidió catálogo general sin categoría concreta -> mostrar resumen por categorías
      const sample = [
        inventory.products.find((p) => p.sku === "TUB-AC-2-S40"),
        inventory.products.find((p) => p.sku === "TUB-AC-4-S40"),
        inventory.products.find((p) => p.sku === "LAM-HR-3-16"),
        inventory.products.find((p) => p.sku === "LAM-HR-1-4"),
        inventory.products.find((p) => p.sku === "ANG-2-3-16"),
      ].filter((p): p is InventoryProduct => Boolean(p));

      return {
        response: {
          text: `Manejamos ${inventory.products.length} referencias en inventario entre tubería de acero (1/2" a 12"), láminas HR/CR (4×8 pies), perfiles estructurales y compra de metales. Aquí tienes algunas destacadas:`,
          products: sample.map(toSuggestion),
          quickReplies: INITIAL_QUICK_REPLIES,
        },
        nextContext: {},
      };
    }

    // 6. Respaldo amigable si no se reconoce la intención
    return {
      response: {
        text: "Puedo ayudarte a consultar tubería en pulgadas, láminas 4×8 pies, ángulos/vigas, precios de compra de metales o calcular cortes personalizados a medida. Elige una opción o escríbenos directo por WhatsApp:",
        quickReplies: INITIAL_QUICK_REPLIES,
        whatsappFallback: {
          label: "Enviar esta consulta por WhatsApp",
          message: `Hola, tengo esta consulta para ${business.shortName}: ${input}`,
        },
      },
      nextContext: context,
    };
  }
}

/**
 * Conector preparado para Fase 3 (IA generativa remota).
 * Si se configura VITE_CHAT_API_URL, puede delegar al backend manteniendo
 * LocalExcelChatProvider como motor determinista o fallback sin romper GitHub Pages.
 */
export function createChatProvider(): ChatProvider {
  const localProvider = new LocalExcelChatProvider();
  const remoteEndpoint = import.meta.env?.VITE_CHAT_API_URL as string | undefined;

  if (!remoteEndpoint) {
    return localProvider;
  }

  return {
    name: "HybridRemoteAiChatProvider",
    async sendMessage(input, inventory, context) {
      try {
        const res = await fetch(remoteEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input, context }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          response: BotResponse;
          nextContext?: ConversationContext;
        };
        return {
          response: data.response,
          nextContext: data.nextContext ?? context,
        };
      } catch {
        return localProvider.sendMessage(input, inventory, context);
      }
    },
  };
}
