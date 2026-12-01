import type { ZohoEmailIntent } from "./types";

export const ZOHO_EMAIL_INTENT_ORDER: ZohoEmailIntent[] = [
  "order_status",
  "parts_lookup",
  "return",
  "claim",
  "cancellation",
  "tax_question",
  "coupon_question",
  "international_shipping",
  "rfq",
  "shipping_cost",
];

export const ZOHO_EMAIL_INTENT_LABELS: Record<ZohoEmailIntent, string> = {
  order_status: "Estado de orden",
  parts_lookup: "Disponibilidad de partes",
  return: "Devoluciones",
  claim: "Reclamos",
  cancellation: "Cancelaciones",
  tax_question: "Impuestos",
  coupon_question: "Cupones",
  international_shipping: "Envíos internacionales",
  rfq: "Cotizaciones (RFQ)",
  shipping_cost: "Costo de envío",
};
