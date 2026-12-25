import type { LengthUnit } from "./types";

export const INCH_TO_MM = 25.4;
export const INCH_TO_M = 0.0254;
export const FOOT_TO_M = 0.3048;

/** Calibres estándar de lámina de acero (mm aproximados usados en Colombia) */
export const GAUGE_TO_MM: Record<number, number> = {
  10: 3.42,
  11: 3.04,
  12: 2.66,
  14: 1.9,
  16: 1.5,
  18: 1.2,
  20: 0.9,
  22: 0.75,
};

export interface ParsedSheetDimensions {
  widthM: number;
  lengthM: number;
  rawUnit: LengthUnit;
  rawWidth: number;
  rawLength: number;
}

export interface ParsedQueryMeasurements {
  /** Dimensión 2D para corte de lámina (ej. 24" x 36", 60x80 cm, 1.2x0.8 m) */
  sheetDimensions?: ParsedSheetDimensions;
  /** Diámetro o medida nominal en pulgadas (ej. tubo de 2", 2 1/2", 4") */
  diameterInches?: number;
  /** Espesor en pulgadas (ej. 3/16", 1/4", 1/8", 3/8", 1/2") */
  thicknessInches?: number;
  /** Espesor en milímetros (ej. 6 mm o Cal 16 -> 1.5 mm) */
  thicknessMm?: number;
  /** Calibre explícito si se mencionó (ej. 16, 18) */
  gauge?: number;
  /** Cédula si se mencionó ("Sch 40" | "Sch 80") */
  schedule?: string;
  /** Largo deseado para corte lineal de tubo o perfil, en metros */
  cutLengthM?: number;
  /** Unidad original del largo de corte */
  cutLengthUnit?: LengthUnit;
  /** Valor original del largo en su unidad */
  cutLengthRaw?: number;
  /** Cantidad de piezas / tramos / láminas solicitadas */
  quantity?: number;
}

/** Normaliza texto eliminando tildes, comillas tipográficas y comas decimales. */
export function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[“”″]/g, '"')
    .replace(/[‘’′]/g, "'")
    .replace(/×/g, "x")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/\s+/g, " ")
    .trim();
}

/** Convierte una cantidad desde la unidad dada a metros. */
export function toMeters(value: number, unit: LengthUnit): number {
  switch (unit) {
    case "in":
      return value * INCH_TO_M;
    case "ft":
      return value * FOOT_TO_M;
    case "cm":
      return value / 100;
    case "mm":
      return value / 1000;
    case "m":
      return value;
  }
}

/** Convierte metros a pulgadas. */
export function metersToInches(meters: number): number {
  return meters / INCH_TO_M;
}

/** Parsea números enteros, decimales, fracciones ("3/16") o mixtos ("2 1/2", "2-1/2"). */
export function parseFractionOrNumber(input: string): number | null {
  const clean = input
    .trim()
    .replace(/[“”″"']/g, "")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/\s+/g, " ");

  if (!clean) return null;

  // Mixto: "2 1/2" o "2-1/2"
  const mixed = clean.match(/^(\d+)\s*[-\s]\s*(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (den > 0) return whole + num / den;
  }

  // Fracción simple: "3/16"
  const frac = clean.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (den > 0) return num / den;
  }

  // Decimal o entero
  const num = Number(clean);
  return Number.isFinite(num) && num > 0 ? num : null;
}

/** Formatea una medida en pulgadas buscando la fracción estándar de taller más cercana (1/16"). */
export function formatInches(inches: number): string {
  const rounded16 = Math.round(inches * 16);
  const whole = Math.floor(rounded16 / 16);
  const rem = rounded16 % 16;

  if (Math.abs(inches - rounded16 / 16) < 0.015) {
    if (rem === 0) return `${whole}"`;
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const d = gcd(rem, 16);
    const frac = `${rem / d}/${16 / d}`;
    return whole > 0 ? `${whole} ${frac}"` : `${frac}"`;
  }

  return `${Number(inches.toFixed(1))}"`;
}

/** Formatea una medida mostrando pulgadas y equivalente métrico (cm o m). */
export function formatDualLength(meters: number): string {
  const inches = formatInches(metersToInches(meters));
  if (meters >= 1) {
    return `${Number(meters.toFixed(2))} m (${inches})`;
  }
  const cm = Number((meters * 100).toFixed(1));
  return `${cm} cm (${inches})`;
}

/** Formatea pesos colombianos en COP sin decimales. */
export function formatCop(amount: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function normalizeUnitToken(token?: string): LengthUnit | null {
  if (!token) return null;
  const t = token.toLowerCase().trim();
  if (t === '"' || t === "''" || t.startsWith("pulg") || t === "in" || t === "inch" || t === "inches") {
    return "in";
  }
  if (t === "'" || t.startsWith("pie") || t === "ft") {
    return "ft";
  }
  if (t === "cm" || t.startsWith("centim")) {
    return "cm";
  }
  if (t === "mm" || t.startsWith("milim")) {
    return "mm";
  }
  if (t === "m" || t === "mt" || t === "mts" || t.startsWith("metro")) {
    return "m";
  }
  return null;
}

/** Reemplaza expresiones habladas de fracciones en español por notación numérica. */
function replaceSpokenFractions(text: string): string {
  return text
    .replace(/\b(\d+)\s+y\s+medi[ao]\b/g, "$1 1/2")
    .replace(/\bun[ao]\s+y\s+medi[ao]\b/g, "1 1/2")
    .replace(/\bmedi[ao]\s+pulgad[as]?\b/g, '1/2"')
    .replace(/\bun\s+cuarto\s+de\s+pulgad[as]?\b/g, '1/4"')
    .replace(/\btres\s+cuartos\s+de\s+pulgad[as]?\b/g, '3/4"')
    .replace(/\btres\s+octavos\s+de\s+pulgad[as]?\b/g, '3/8"')
    .replace(/\bun\s+octavo\s+de\s+pulgad[as]?\b/g, '1/8"')
    .replace(/\bmedio\s+metro\b/g, "0.5 m")
    .replace(/\bun\s+metro\s+y\s+medio\b/g, "1.5 m");
}

const NUM_TOKEN = "(?:\\d+\\s*[-\\s]\\s*\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)";
const UNIT_TOKEN = "(?:\"{1}|''|'|pulgadas?|pulg\\.?|in\\b|pies?|ft\\b|centimetros?|cm\\b|milimetros?|mm\\b|metros?|mts?\\b|m\\b)";

/**
 * Extrae dimensiones, pulgadas, espesores, cédula, largo de corte y cantidad
 * de una consulta en español natural.
 */
export function parseMeasurementsFromQuery(rawQuery: string): ParsedQueryMeasurements {
  const result: ParsedQueryMeasurements = {};
  const text = replaceSpokenFractions(normalizeText(rawQuery));

  // 1. Cédula (Sch 40 / Sch 80)
  const schMatch = text.match(/\b(?:sch|schedule|cedula|ced\.?)\s*(40|80)\b/);
  if (schMatch) {
    result.schedule = `Sch ${schMatch[1]}`;
  }

  // 2. Calibre (Cal 16 / Calibre 18)
  const gaugeMatch = text.match(/\b(?:calibre|cal\.?)\s*(10|11|12|14|16|18|20|22)\b/);
  if (gaugeMatch) {
    const g = Number(gaugeMatch[1]);
    result.gauge = g;
    result.thicknessMm = GAUGE_TO_MM[g];
  }

  // 3. Cantidad explícita (ej. "4 tramos", "2 cortes", "3 piezas", "5 tubos", "2 laminas")
  const qtyMatch = text.match(
    /\b(\d+)\s+(?:tramos?|piezas?|cortes?|pedazos?|tubos?|laminas?|hojas?|placas?|unidades?|perfiles?|angulos?)\b/
  );
  if (qtyMatch) {
    const q = Number(qtyMatch[1]);
    if (q > 0 && q <= 500) {
      result.quantity = q;
    }
  }

  // 4. Dimensiones 2D (ej. 24" x 36", 60 x 40 cm, 1.20 x 0.80 m, 24x36 pulgadas, 60cm por 80cm)
  // Excluimos ángulos tipo 2" x 3/16" donde el segundo número es un espesor (< 1") y se menciona ángulo/perfil.
  let textWithout2D = text;
  const dim2DRegex = new RegExp(
    `(${NUM_TOKEN})\\s*(${UNIT_TOKEN})?\\s*(?:x|por)\\s*(${NUM_TOKEN})\\s*(${UNIT_TOKEN})?`,
    "g"
  );
  const isAngleOrProfile = /\b(angulo|perfil|canal|viga)\b/.test(text);

  for (const match of text.matchAll(dim2DRegex)) {
    const v1 = parseFractionOrNumber(match[1]);
    const u1 = normalizeUnitToken(match[2]);
    const v2 = parseFractionOrNumber(match[3]);
    const u2 = normalizeUnitToken(match[4]);
    if (!v1 || !v2) continue;

    // Ignorar formato estándar "4x8 pies" cuando solo describe la hoja comercial y hay otras medidas,
    // o ángulo "2 x 3/16"
    const unitFinal: LengthUnit = u2 ?? u1 ?? (v1 >= 10 || v2 >= 10 ? "cm" : "m");
    const m1 = toMeters(v1, u1 ?? unitFinal);
    const m2 = toMeters(v2, u2 ?? unitFinal);

    // Si es un ángulo/perfil y la segunda medida es espesor pequeño (<= 25.4 mm = 1"), es especificación del perfil
    if (isAngleOrProfile && m2 <= 0.026 && m1 <= 0.25) {
      result.diameterInches = v1;
      result.thicknessInches = v2;
      result.thicknessMm = Number((v2 * INCH_TO_MM).toFixed(2));
      continue;
    }

    // Si dice "4x8 pies" exactamente, puede estar refiriéndose a la lámina completa estándar
    if ((u2 === "ft" || u1 === "ft") && Math.min(v1, v2) === 4 && Math.max(v1, v2) === 8) {
      if (!result.sheetDimensions) {
        result.sheetDimensions = {
          widthM: toMeters(4, "ft"),
          lengthM: toMeters(8, "ft"),
          rawUnit: "ft",
          rawWidth: 4,
          rawLength: 8,
        };
      }
      continue;
    }

    // Dimensión 2D real de corte de lámina (ambos lados >= 3 cm)
    if (m1 >= 0.03 && m2 >= 0.03) {
      result.sheetDimensions = {
        widthM: Math.min(m1, m2),
        lengthM: Math.max(m1, m2),
        rawUnit: unitFinal,
        rawWidth: v1,
        rawLength: v2,
      };
      textWithout2D = textWithout2D.replace(match[0], " ");
      break;
    }
  }

  // 5. Largo lineal de corte para tubos/perfiles:
  // Busca frases tipo "de 1.5 metros", "a 2 m", "de 40 pulgadas", "tramos de 80 cm", "largo 2.5m"
  const cutLengthRegex = new RegExp(
    `(?:tramos?|piezas?|pedazos?|cortes?|cortad[oa]s?\\s+a|cortar\\s+a|largo(?:\\s+de)?|medida(?:\\s+de)?|a)\\s+(?:de\\s+)?(${NUM_TOKEN})\\s*(${UNIT_TOKEN})`,
    "i"
  );
  let textForSpecs = textWithout2D;
  const cutMatch = textWithout2D.match(cutLengthRegex);
  if (cutMatch) {
    const val = parseFractionOrNumber(cutMatch[1]);
    const unit = normalizeUnitToken(cutMatch[2]);
    if (val && unit) {
      const meters = toMeters(val, unit);
      // Para considerar que es un largo de corte y no un espesor (ej. >= 5 cm)
      if (meters >= 0.05) {
        result.cutLengthM = meters;
        result.cutLengthUnit = unit;
        result.cutLengthRaw = val;
        textForSpecs = textForSpecs.replace(cutMatch[0], " ");
      }
    }
  }

  // 6. Si no hubo frase explícita de corte pero hay una longitud en metros/cm/pies suelta (ej. "tubo de 2 pulgadas 1.5 m")
  if (!result.cutLengthM && !result.sheetDimensions) {
    const looseMetric = textForSpecs.match(
      new RegExp(`(${NUM_TOKEN})\\s*(metros?|mts?\\b|m\\b|centimetros?|cm\\b|pies?|ft\\b)`, "i")
    );
    if (looseMetric) {
      const val = parseFractionOrNumber(looseMetric[1]);
      const unit = normalizeUnitToken(looseMetric[2]);
      if (val && unit) {
        const meters = toMeters(val, unit);
        if (meters >= 0.05) {
          result.cutLengthM = meters;
          result.cutLengthUnit = unit;
          result.cutLengthRaw = val;
          textForSpecs = textForSpecs.replace(looseMetric[0], " ");
        }
      }
    }
  }

  // 7. Espesor en milímetros explícito (ej. "espesor 6 mm", "de 9.5 mm")
  if (!result.thicknessMm) {
    const mmMatch = textForSpecs.match(new RegExp(`(${NUM_TOKEN})\\s*(?:milimetros?|mm\\b)`, "i"));
    if (mmMatch) {
      const val = parseFractionOrNumber(mmMatch[1]);
      if (val && val <= 50) {
        result.thicknessMm = val;
      }
    }
  }

  // 8. Medidas en pulgadas restantes (diámetro de tubo y/o espesor de lámina/pared)
  const mentionsSheet = /\b(lamina|plancha|placa|hoja|hr|cr)\b/.test(text);
  const mentionsTube = /\b(tubo|tuberia|pilote|cano|perfil|angulo|canal|viga)\b/.test(text);

  const inchMatches: number[] = [];
  const explicitInchRegex = new RegExp(
    `(${NUM_TOKEN})\\s*(?:\"{1}|''|pulgadas?|pulg\\.?|in\\b)`,
    "gi"
  );
  for (const m of textForSpecs.matchAll(explicitInchRegex)) {
    const val = parseFractionOrNumber(m[1]);
    if (val) inchMatches.push(val);
  }

  // También capturar fracciones sin símbolo de comilla tras "de" (ej. "lámina de 3/16", "tubo de 2 1/2", "tubo de 4")
  if (inchMatches.length === 0) {
    const deFraction = textForSpecs.match(
      /(?:de|lamina|tubo|tuberia|pared|espesor|angulo)\s+(?:de\s+)?(\d+\s*[-\s]\s*\d+\/\d+|\d+\/\d+)(?!\s*(?:cm|mm|m\b|mt|metro|pie|ft))/i
    );
    if (deFraction) {
      const val = parseFractionOrNumber(deFraction[1]);
      if (val) inchMatches.push(val);
    }
  }

  // O número entero después de "tubo de 4" o "tuberia de 6"
  if (inchMatches.length === 0 && mentionsTube) {
    const deWhole = textForSpecs.match(
      /(?:tubo|tuberia|canal)\s+(?:de\s+)?(?:acero\s+(?:al\s+carbon\s+)?)?(?:estructural\s+)?(?:pesad[ao]\s+)?(?:de\s+)?(\d{1,2})(?!\s*(?:cm|mm|m\b|mt|metro|pie|ft|tramo|pieza|corte))/i
    );
    if (deWhole) {
      const val = Number(deWhole[1]);
      if (val >= 1 && val <= 24) inchMatches.push(val);
    }
  }

  for (const val of inchMatches) {
    if (mentionsSheet && !mentionsTube) {
      if (!result.thicknessInches && val <= 2) {
        result.thicknessInches = val;
        result.thicknessMm = Number((val * INCH_TO_MM).toFixed(2));
      }
    } else if (mentionsTube) {
      // Primer valor suele ser el diámetro; si aparece un segundo <= 1" es el espesor de pared
      if (!result.diameterInches) {
        result.diameterInches = val;
      } else if (!result.thicknessInches && val <= 1) {
        result.thicknessInches = val;
        result.thicknessMm = Number((val * INCH_TO_MM).toFixed(2));
      }
    } else {
      // Sin palabra clave explícita: fracciones típicas de lámina (<= 3/4") como espesor y mayores como diámetro
      if (val <= 0.75 && !result.thicknessInches) {
        result.thicknessInches = val;
        result.thicknessMm = Number((val * INCH_TO_MM).toFixed(2));
      }
      if (!result.diameterInches) {
        result.diameterInches = val;
      }
    }
  }

  return result;
}
