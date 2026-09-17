/**
 * Number / currency / date formatters — powered by d3-format.
 * Single source of truth for all display values in the dashboard.
 */

import { format } from "d3";

// ── Numeric formatters ──────────────────────────────────────────────────

/** 1,234 */
export const fmtInt = format(",d");

/** 1.2k or 1.4M */
export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return format(".2s")(n).replace("G", "B");
  if (n >= 10_000) return format(".1s")(n);
  if (n >= 1_000) return format(".1s")(n);
  return fmtInt(n);
}

/** €1,234 */
export function fmtCurrency(n: number): string {
  return "€" + fmtInt(Math.round(n));
}

/** €1.2k / €3.4M */
export function fmtCurrencyCompact(n: number): string {
  return "€" + fmtCompact(n);
}

/** 15.1% */
export const fmtPct1 = format(".1%");

/** 15% */
export const fmtPct0 = format(".0%");

/** 0.9155 */
export const fmtFloat3 = format(".3f");
export const fmtFloat4 = format(".4f");

/** 0.081 */
export const fmtImportance = format(".3f");

/**
 * Peso de una variable en el modelo, en porcentaje: 0.080 -> "8.0%".
 *
 * Los pesos del Random Forest suman 1 entre todas las variables, asi
 * que el porcentaje dice algo de verdad: "esta variable explica el 8%".
 * "0.080" obliga a saber eso de antemano.
 *
 * OJO: no vale para el coeficiente del modelo de control, que no es una
 * proporcion de nada. Ese sigue con fmtImportance.
 */
export const fmtPeso = format(".1%");

/**
 * Probabilidad, en porcentaje: 0.962 -> "96.2%".
 *
 * El modelo la devuelve entre 0 y 1, que es como se calcula, no como se
 * lee. "0.962" obliga a traducir mentalmente; "96.2%" no.
 */
export function fmtProba(n: number): string {
  return format(".1%")(n);
}

// ── KPI hero values ─────────────────────────────────────────────────────

/**
 * Choose the most readable representation for a KPI card.
 * Automatically selects currency, compact, or pct based on the valueType.
 */
export type KpiFormat = "count" | "currency" | "pct" | "days" | "score";

export function fmtKpi(n: number, type: KpiFormat): string {
  switch (type) {
    case "count":    return fmtInt(Math.round(n));
    case "currency": return fmtCurrencyCompact(n);
    case "pct":      return fmtPct1(n);
    case "days":     return Math.round(n).toString() + " d";
    case "score":    return format(".0f")(n);
    default:         return String(n);
  }
}

// ── Etiquetas ───────────────────────────────────────────────────────────
// Ya no se escriben aqui: viven en i18n/es.ts, que es el unico sitio
// donde se traduce. Estos nombres se conservan porque son los que
// importan las graficas; asi el cambio de idioma no obligo a tocar diez
// archivos.

export {
  CAMPANAS as CAMPAIGN_LABELS,
  CATEGORIAS as SPEND_LABELS,
  CANALES as CHANNEL_LABELS,
  SEGMENTOS as SEGMENT_LABELS,
} from "../i18n/es";

// ── Antiguedad ──────────────────────────────────────────────────────────

/**
 * `Customer_Days` viene en dias y va de 2,159 a 2,858 -medido sobre el
 * CSV-: entre seis y ocho años. En dias no se lee -nadie piensa "2,512
 * dias de cliente"-, asi que se muestra en años con un decimal.
 */
export function fmtAntiguedad(dias: number): string {
  return (dias / 365).toFixed(1).replace(".", ",") + " años";
}

/** Dias desde la ultima compra. Aqui el dia SI es la unidad util. */
export function fmtDias(d: number): string {
  return fmtInt(Math.round(d)) + " d";
}
