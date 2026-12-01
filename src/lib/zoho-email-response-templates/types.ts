export type ZohoEmailIntent = "order_status" | "parts_lookup" | "return" | "claim" | "cancellation" | "tax_question" | "coupon_question" | "international_shipping" | "rfq" | "shipping_cost";
export type ZohoEmailContentType = "plainText" | "html";
export type ActiveFlag = "Y" | "N";

export interface ZohoEmailResponseTemplateSlot {
  intent: ZohoEmailIntent;
  response_key: string;
  label: string;
  description: string;
  content_type: ZohoEmailContentType;
  placeholders: string[];
  default_content: string;
}

export interface ZohoEmailResponseTemplate {
  id: number;
  intent: ZohoEmailIntent;
  response_key: string;
  name: string;
  content_type: ZohoEmailContentType;
  content: string;
  active: ActiveFlag;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
}

export interface ZohoEmailResponseTemplatePayload {
  intent: ZohoEmailIntent;
  response_key: string;
  name: string;
  content_type: ZohoEmailContentType;
  content: string;
  active: ActiveFlag;
}

export interface ZohoEmailResponseTemplateFilters {
  intent?: ZohoEmailIntent;
  active?: ActiveFlag;
  query?: string;
}
