import type { ZohoEmailIntent } from "./types";

export const ZOHO_EMAIL_INTENT_ORDER: ZohoEmailIntent[] = [
  "order_status",
  "parts_lookup",
  "return",
  "claim",
  "cancellation",
];

export const ZOHO_EMAIL_INTENT_LABELS: Record<ZohoEmailIntent, string> = {
  order_status: "Estado de orden",
  parts_lookup: "Disponibilidad de partes",
  return: "Devoluciones",
  claim: "Reclamos",
  cancellation: "Cancelaciones",
};
