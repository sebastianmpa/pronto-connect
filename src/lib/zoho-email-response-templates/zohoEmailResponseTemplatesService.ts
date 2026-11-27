import apiClient from "../apiClient";
import type {
  ZohoEmailResponseTemplate,
  ZohoEmailResponseTemplateFilters,
  ZohoEmailResponseTemplatePayload,
  ZohoEmailResponseTemplateSlot,
} from "./types";

const BASE_PATH = "/zoho-email-response-templates/atc/v0";

const zohoEmailResponseTemplatesService = {
  getCatalog: async (): Promise<ZohoEmailResponseTemplateSlot[]> => {
    const { data } = await apiClient.get<ZohoEmailResponseTemplateSlot[]>(`${BASE_PATH}/catalog`);
    return data;
  },

  list: async (filters: ZohoEmailResponseTemplateFilters = {}): Promise<ZohoEmailResponseTemplate[]> => {
    const { data } = await apiClient.get<ZohoEmailResponseTemplate[]>(BASE_PATH, { params: filters });
    return data;
  },

  create: async (payload: ZohoEmailResponseTemplatePayload): Promise<ZohoEmailResponseTemplate> => {
    const { data } = await apiClient.post<ZohoEmailResponseTemplate>(BASE_PATH, payload);
    return data;
  },

  update: async (
    id: number,
    payload: Partial<Pick<ZohoEmailResponseTemplatePayload, "name" | "content_type" | "content" | "active">>,
  ): Promise<ZohoEmailResponseTemplate> => {
    const { data } = await apiClient.put<ZohoEmailResponseTemplate>(`${BASE_PATH}/${id}`, payload);
    return data;
  },
};

export default zohoEmailResponseTemplatesService;
