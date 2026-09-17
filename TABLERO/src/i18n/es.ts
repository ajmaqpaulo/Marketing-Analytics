/**
 * El traductor del tablero.
 *
 * Los datos vienen del pipeline con los nombres del dataset original,
 * en inglés y a veces en jerga (`pct_store`, `AcceptedCmpOverall`,
 * `MntWines`). Quien mira el tablero no tiene por qué saberlos.
 *
 * Aquí se traduce UNA vez y de aquí lee todo el front: encabezados de
 * tabla, ejes, leyendas, tooltips y etiquetas de las gráficas. Si un
 * texto en español aparece escrito a mano en un gráfico, está mal: va
 * aquí.
 *
 * La regla al traducir: el nombre que usaría alguien de marketing, no
 * la traducción literal del campo. `Customer_Days` no es "días de
 * cliente", es la antigüedad. `pct_store` no es "porcentaje tienda",
 * es cuánto compra en tienda.
 */

/** Campos del dataset → cómo se llaman en pantalla. */
export const CAMPOS: Record<string, string> = {
  // identidad y segmento
  record_id:          "ID",
  customer_segment:   "Segmento",
  age_group:          "Edad",
  income_bracket:     "Tramo de ingreso",
  education_level:    "Estudios",
  has_partner:        "Con pareja",
  total_children:     "Hijos",

  // dinero
  Income:             "Ingreso anual",
  MntTotal:           "Gasto total",
  MntRegularProds:    "Gasto regular",

  // comportamiento
  Recency:            "Última compra",
  Customer_Days:      "Antigüedad",
  NumWebVisitsMonth:  "Visitas al sitio",
  NumDealsPurchases:  "Compras con oferta",
  NumWebPurchases:    "Compras web",
  NumCatalogPurchases:"Compras por catálogo",
  NumStorePurchases:  "Compras en tienda",

  // canal
  pct_web:            "Cuota web",
  pct_store:          "Cuota tienda",
  pct_catalog:        "Cuota catálogo",
  pct_deals:          "Cuota ofertas",

  // campañas
  AcceptedCmpOverall: "Campañas aceptadas",
  acceptance_rate:    "Tasa de aceptación",
  Response:           "Respuesta",
  Complain:           "Se quejó",

  // RFM
  rfm_score:          "Score RFM",
  rfm_recency:        "RFM · recencia",
  rfm_frequency:      "RFM · frecuencia",
  rfm_monetary:       "RFM · monto",

  // modelo
  rf_proba:           "Probabilidad",
  lr_proba:           "Probabilidad (control)",
};

/** Valor de `customer_segment` → etiqueta. */
export const SEGMENTOS: Record<string, string> = {
  low_value:  "Bajo valor",
  mid_value:  "Valor medio",
  high_value: "Valor alto",
  top_value:  "Valor máximo",
};

/**
 * El segmento en una palabra.
 *
 * Para ejes estrechos, donde "Valor máximo" no cabe. No sustituye a
 * SEGMENTOS: en una leyenda o un tooltip va el nombre entero.
 */
export const SEGMENTO_CORTO: Record<string, string> = {
  low_value:  "Bajo",
  mid_value:  "Medio",
  high_value: "Alto",
  top_value:  "Máximo",
};

/** Canal de compra. */
export const CANALES: Record<string, string> = {
  pct_web:     "Web",
  pct_store:   "Tienda",
  pct_catalog: "Catálogo",
  pct_deals:   "Ofertas",
};

/** Categorías de gasto del dataset. */
export const CATEGORIAS: Record<string, string> = {
  MntWines:         "Vinos",
  MntFruits:        "Frutas",
  MntMeatProducts:  "Carnes",
  MntFishProducts:  "Pescados",
  MntSweetProducts: "Dulces",
  MntGoldProds:     "Prémium",
};

/** Las campañas. La última es la que el modelo predice. */
export const CAMPANAS: Record<string, string> = {
  AcceptedCmp1: "Campaña 1",
  AcceptedCmp2: "Campaña 2",
  AcceptedCmp3: "Campaña 3",
  AcceptedCmp4: "Campaña 4",
  AcceptedCmp5: "Campaña 5",
  Response:     "Campaña final",
};

/** Tramos de ingreso, tal como los produce el ELT. */
export const TRAMOS: Record<string, string> = {
  low:      "Bajo",
  mid_low:  "Medio bajo",
  mid_high: "Medio alto",
  high:     "Alto",
};

/** Nivel de estudios: el ELT lo deja como número ordinal. */
export const ESTUDIOS: Record<number, string> = {
  0: "Básico",
  1: "2º ciclo",
  2: "Grado",
  3: "Máster",
  4: "Doctorado",
};

/** Textos de interfaz que no son un campo del dataset. */
export const UI = {
  respondio:      "Respondió",
  noRespondio:    "No respondió",
  tasaRespuesta:  "Tasa de respuesta",
  clientes:       "clientes",
  sinDatos:       "Sin datos",
};

/** Traduce un nombre de campo; si no está en la tabla, lo deja igual. */
export function campo(clave: string): string {
  return CAMPOS[clave] ?? clave;
}
