import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import DOMPurify from "dompurify";
import { formatDateTime } from "../../utils/date";
import { Modal } from "../ui/modal";
import Switch from "../form/switch/Switch";
import {
  ZOHO_EMAIL_INTENT_LABELS,
  ZOHO_EMAIL_INTENT_ORDER,
} from "../../lib/zoho-email-response-templates/intentLabels";
import zohoEmailResponseTemplatesService from "../../lib/zoho-email-response-templates/zohoEmailResponseTemplatesService";
import type {
  ActiveFlag,
  ZohoEmailContentType,
  ZohoEmailIntent,
  ZohoEmailResponseTemplate,
  ZohoEmailResponseTemplateSlot,
} from "../../lib/zoho-email-response-templates/types";

const PencilIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const inputClass = "h-10 w-full rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";
const textAreaClass = "min-h-64 w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 font-mono text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

const PREVIEW_STORES = {
  smallengines: { label: "Small Engines Pro Dealer", domain: "www.smallenginesprodealer.com" },
  echo: { label: "Echo Parts Online", domain: "www.echopartsonline.com" },
} as const;

const previewSampleValues: Record<string, string> = {
  customer_name: "Alex",
  order_number: "540001187",
  status: "PARTIALLY SHIPPED",
  customer_message: "We have shipped the available items from your order.",
  part_number: "604324",
  candidate_options: "1. HST — 604324: CS .250-20 X .75 HX FLG\n\n2. MTD — 604324: CS .250-20 X .75 H",
  manufacturer: "HST",
  availability_description: "In stock. Ships in 24–48 business hours.",
  intro: "Please provide the information below so our team can help with your request.",
  fields_html: "<tr><td style=\"padding:12px\">1.</td><td style=\"padding:12px\"><strong>Order number</strong><div>Enter the order number.</div></td></tr>",
  form_id: "5376",
};

const placeholderLabels: Record<string, string> = {
  customer_name: "Nombre del cliente",
  order_status_url: "Enlace de estado de orden",
  returns_form_url: "Enlace al formulario de devolución",
  returns_policy_url: "Enlace a políticas de devolución",
  claims_form_url: "Enlace al formulario de reclamo",
  store_url: "Sitio de la tienda",
  order_number: "Número de orden",
  status: "Estado",
  customer_message: "Mensaje de estado",
  part_number: "Número de parte",
  candidate_options: "Opciones de partes",
  manufacturer: "Fabricante",
  availability_description: "Disponibilidad",
  intro: "Introducción",
  fields_html: "Campos solicitados",
  form_id: "Número de solicitud ATC",
};

export default function ZohoEmailResponseTemplatesManager() {
  const [catalog, setCatalog] = useState<ZohoEmailResponseTemplateSlot[]>([]);
  const [items, setItems] = useState<ZohoEmailResponseTemplate[]>([]);
  const [intent, setIntent] = useState<"" | ZohoEmailIntent>("");
  const [status, setStatus] = useState<"active" | "inactive" | "all">("all");
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [switchReset, setSwitchReset] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ZohoEmailResponseTemplate | null>(null);
  const [selectedSlotKey, setSelectedSlotKey] = useState("");
  const [name, setName] = useState("");
  const [contentType, setContentType] = useState<ZohoEmailContentType>("plainText");
  const [content, setContent] = useState("");
  const [previewStore, setPreviewStore] = useState<keyof typeof PREVIEW_STORES>("smallengines");
  const [saving, setSaving] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const selectedSlot = useMemo(
    () => catalog.find((slot) => slot.response_key === selectedSlotKey) ?? null,
    [catalog, selectedSlotKey],
  );
  const previewValues = useMemo<Record<string, string>>(() => {
    const domain = PREVIEW_STORES[previewStore].domain;
    return {
      ...previewSampleValues,
      order_status_url: `https://${domain}/order-status/`,
      returns_form_url: `https://${domain}/returns-form/`,
      returns_policy_url: `https://${domain}/returns/`,
      claims_form_url: `https://${domain}/claims-form/`,
      store_url: `https://${domain}/`,
    };
  }, [previewStore]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters = {
        ...(intent ? { intent } : {}),
        ...(status === "active" ? { active: "Y" as ActiveFlag } : {}),
        ...(status === "inactive" ? { active: "N" as ActiveFlag } : {}),
        ...(query ? { query } : {}),
      };
      setItems(await zohoEmailResponseTemplatesService.list(filters));
    } catch (loadError) {
      setItems([]);
      setError(getErrorMessage(loadError, "No se pudieron cargar las respuestas automáticas."));
    } finally {
      setLoading(false);
    }
  }, [intent, query, status]);

  useEffect(() => {
    zohoEmailResponseTemplatesService
      .getCatalog()
      .then(setCatalog)
      .catch((catalogError) => setError(getErrorMessage(catalogError, "No se pudo cargar el catálogo de respuestas.")));
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openCreate = () => {
    setEditing(null);
    setSelectedSlotKey("");
    setName("");
    setContentType("plainText");
    setContent("");
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (template: ZohoEmailResponseTemplate) => {
    setEditing(template);
    setSelectedSlotKey(template.response_key);
    setName(template.name);
    setContentType(template.content_type);
    setContent(template.content);
    setError(null);
    setFormOpen(true);
  };

  const selectSlot = (responseKey: string) => {
    const slot = catalog.find((candidate) => candidate.response_key === responseKey);
    setSelectedSlotKey(responseKey);
    setName(slot ? `${slot.label} — nueva versión` : "");
    setContentType(slot?.content_type ?? "plainText");
    setContent(slot?.default_content ?? "");
  };

  const insertTag = (key: string) => {
    const tag = key === "fields_html" ? `{{{${key}}}}` : `{{${key}}}`;
    const textarea = contentRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? start;
    const nextContent = `${content.slice(0, start)}${tag}${content.slice(end)}`;
    setContent(nextContent);
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(start + tag.length, start + tag.length);
    });
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setQuery(queryInput.trim());
  };

  const saveTemplate = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !content.trim() || (!editing && !selectedSlot)) return;

    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await zohoEmailResponseTemplatesService.update(editing.id, {
          name: name.trim(),
          content_type: contentType,
          content,
        });
        setNotice("Respuesta actualizada.");
      } else if (selectedSlot) {
        await zohoEmailResponseTemplatesService.create({
          intent: selectedSlot.intent,
          response_key: selectedSlot.response_key,
          name: name.trim(),
          content_type: contentType,
          content,
          active: "N",
        });
        setNotice("Versión creada como inactiva. Actívala cuando esté lista.");
      }
      setFormOpen(false);
      await refresh();
    } catch (saveError) {
      setError(getErrorMessage(saveError, "No se pudo guardar la respuesta."));
    } finally {
      setSaving(false);
    }
  };

  const setTemplateActive = async (template: ZohoEmailResponseTemplate, active: boolean) => {
    setBusyId(template.id);
    setError(null);
    try {
      await zohoEmailResponseTemplatesService.update(template.id, { active: active ? "Y" : "N" });
      setNotice(active ? "Versión activada para este flujo." : "Plantilla desactivada. No se enviará esta respuesta automática.");
      await refresh();
    } catch (updateError) {
      setError(getErrorMessage(updateError, "No se pudo cambiar el estado de la respuesta."));
      setSwitchReset((version) => version + 1);
    } finally {
      setBusyId(null);
    }
  };

  const previewContent = useMemo(() =>
    content.replace(/\{\{\{?\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}?\}\}/g, (_match, key: string) =>
      previewValues[key] ?? `[${key}]`),
  [content]);
  const safePreview = useMemo(() =>
    DOMPurify.sanitize(previewContent, {
      FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "img"],
      FORBID_ATTR: ["src", "srcset", "onerror", "onclick"],
    }),
  [previewContent]);

  return (
    <section className="space-y-5">
      <div className="rounded-xl border border-blue-light-200 bg-blue-light-50 px-4 py-3 text-sm text-blue-light-800 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
        Cada respuesta usa la versión activa de su flujo. Si desactivas la plantilla activa, esa respuesta automática no se enviará.
      </div>

      <form onSubmit={submitSearch} className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 dark:border-white/[0.05] sm:flex-row sm:flex-wrap sm:items-end">
        <label className="min-w-56 flex-1 text-xs font-medium text-gray-600 dark:text-gray-300">
          Buscar
          <input className={`${inputClass} mt-1`} value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="Nombre, flujo o texto" />
        </label>
        <label className="min-w-48 text-xs font-medium text-gray-600 dark:text-gray-300">
          Tipo de respuesta
          <select className={`${inputClass} mt-1`} value={intent} onChange={(event) => setIntent(event.target.value as "" | ZohoEmailIntent)}>
            <option value="">Todos los flujos</option>
            {ZOHO_EMAIL_INTENT_ORDER.map((value) => <option key={value} value={value}>{ZOHO_EMAIL_INTENT_LABELS[value]}</option>)}
          </select>
        </label>
        <label className="min-w-40 text-xs font-medium text-gray-600 dark:text-gray-300">
          Estado
          <select className={`${inputClass} mt-1`} value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
            <option value="all">Activas e inactivas</option>
            <option value="active">Activas</option>
            <option value="inactive">Inactivas</option>
          </select>
        </label>
        <button type="submit" className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-600">Buscar</button>
        <button type="button" onClick={openCreate} className="h-10 rounded-lg border border-brand-500 px-4 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10 sm:ml-auto">+ Nueva versión</button>
      </form>

      {notice && <div role="status" className="rounded-lg bg-success-50 px-4 py-3 text-sm text-success-700 dark:bg-success-500/10 dark:text-success-400">{notice}</div>}
      {error && <div role="alert" className="rounded-lg bg-red-100 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-white/[0.05]">
        <table className="min-w-full border-collapse text-left">
          <thead className="bg-gray-50 dark:bg-white/[0.03]">
            <tr>{["Flujo", "Versión", "Formato", "Actualizada", "Activa", "Acciones"].map((label) => <th key={label} className="whitespace-nowrap border-b border-gray-100 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-white/[0.05] dark:text-gray-400">{label}</th>)}</tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-gray-500">Cargando respuestas…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-gray-500">No hay respuestas para estos filtros.</td></tr>
            ) : items.map((item) => (
              <tr key={item.id} className="border-b border-gray-100 last:border-b-0 dark:border-white/[0.05]">
                <td className="min-w-56 px-4 py-3 align-top">
                  <p className="text-sm font-medium text-gray-800 dark:text-white/90">
                    {catalog.some((slot) => slot.response_key === item.response_key)
                      ? slotLabel(catalog, item.response_key)
                      : "Plantilla anterior"}
                  </p>
                  <p className="mt-1 font-mono text-xs text-gray-500 dark:text-gray-400">{item.response_key}</p>
                  {catalog.some((slot) => slot.response_key === item.response_key) ? (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ZOHO_EMAIL_INTENT_LABELS[item.intent]}</p>
                  ) : (
                    <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                      Respuesta heredada sin uso automático. Puedes desactivarla con el interruptor.
                    </p>
                  )}
                </td>
                <td className="min-w-56 px-4 py-3 align-top">
                  <p className="text-sm text-gray-700 dark:text-gray-300">{item.name}{item.is_default && <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-white/[0.08] dark:text-gray-300">Inicial</span>}</p>
                  <p className="mt-1 line-clamp-2 max-w-md whitespace-pre-wrap text-xs text-gray-500 dark:text-gray-400">{item.content}</p>
                </td>
                <td className="px-4 py-3 align-top text-xs text-gray-600 dark:text-gray-400">{item.content_type === "html" ? "HTML" : "Texto"}</td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-xs text-gray-600 dark:text-gray-400">{formatDateTime(item.updated_at)}<div className="mt-1">por {item.updated_by}</div></td>
                <td className="px-4 py-3 align-top">
                  <Switch
                    key={`${item.id}-${item.active}-${switchReset}`}
                    defaultChecked={item.active === "Y"}
                    disabled={busyId === item.id}
                    onChange={(checked) => void setTemplateActive(item, checked)}
                  />
                </td>
                <td className="px-4 py-3 align-top">
                  {catalog.some((slot) => slot.response_key === item.response_key) ? (
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      title={`Editar ${item.name}`}
                      aria-label={`Editar ${item.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-brand-50 hover:text-brand-500 dark:hover:bg-brand-500/10"
                    >
                      <PencilIcon />
                    </button>
                  ) : (
                    <span className="text-xs text-gray-500">Solo desactivar</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={formOpen} onClose={() => !saving && setFormOpen(false)} className="max-w-5xl p-5 sm:p-7">
        <form onSubmit={saveTemplate} className="space-y-5 pt-5">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{editing ? "Editar respuesta" : "Crear versión de respuesta"}</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Los cambios se aplican a los próximos correos que procese la automatización.</p>
          </div>
          {error && <div role="alert" className="rounded-lg bg-red-100 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400">{error}</div>}
          {!editing && <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Flujo de respuesta
            <select className={`${inputClass} mt-1`} value={selectedSlotKey} onChange={(event) => selectSlot(event.target.value)} required>
              <option value="">Selecciona qué respuesta versionar</option>
              {catalog.map((slot) => <option key={slot.response_key} value={slot.response_key}>{ZOHO_EMAIL_INTENT_LABELS[slot.intent]} · {slot.label}</option>)}
            </select>
          </label>}
          {selectedSlot && <div className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-white/[0.04] dark:text-gray-400">{selectedSlot.description}</div>}
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nombre de la versión
            <input className={`${inputClass} mt-1`} value={name} onChange={(event) => setName(event.target.value)} maxLength={160} required />
          </label>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="zoho-email-response-content">Contenido</label>
              <div className="mb-1 mt-1 flex items-center gap-3">
                <select className={`${inputClass} max-w-48`} value={contentType} onChange={(event) => setContentType(event.target.value as ZohoEmailContentType)} aria-label="Formato del contenido">
                  <option value="plainText">Texto sin formato</option>
                  <option value="html">HTML</option>
                </select>
                <span className="text-xs text-gray-500">Máximo 50.000 caracteres</span>
              </div>
              <textarea id="zoho-email-response-content" ref={contentRef} className={textAreaClass} value={content} onChange={(event) => setContent(event.target.value)} required maxLength={50000} spellCheck={false} />
              <div className="mt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Etiquetas disponibles</p>
                <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">Selecciona una etiqueta para insertarla en el cursor.</p>
                <div className="flex flex-wrap gap-2">
                  {(selectedSlot?.placeholders ?? []).map((key) => (
                    <button key={key} type="button" onClick={() => insertTag(key)} title={`Insertar ${key}`} className="rounded-full border border-warning-200 bg-warning-50 px-3 py-1.5 text-xs font-medium text-warning-700 transition-colors hover:bg-warning-100 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-300">
                      {placeholderLabels[key] ?? key} <code className="ml-1 font-mono">{key === "fields_html" ? `{{{${key}}}}` : `{{${key}}}`}</code>
                    </button>
                  ))}
                  {!selectedSlot?.placeholders.length && <span className="text-xs text-gray-500">Este flujo no usa variables.</span>}
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Vista previa</p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">El HTML se sanitiza antes de mostrar la vista previa.</p>
              {selectedSlot?.placeholders.some((key) => key.endsWith("_url")) && (
                <label className="mt-2 flex max-w-sm items-center gap-3 text-xs font-medium text-gray-600 dark:text-gray-300">
                  Tienda de vista previa
                  <select className={`${inputClass} h-9`} value={previewStore} onChange={(event) => setPreviewStore(event.target.value as keyof typeof PREVIEW_STORES)}>
                    {Object.entries(PREVIEW_STORES).map(([key, store]) => <option key={key} value={key}>{store.label}</option>)}
                  </select>
                </label>
              )}
              <div className="mt-2 min-h-64 overflow-auto rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200">
                {contentType === "html" ? <div className="prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: safePreview }} /> : <pre className="whitespace-pre-wrap font-sans leading-6">{previewContent}</pre>}
              </div>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-white/[0.05] sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setFormOpen(false)} disabled={saving} className="h-10 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300">Cancelar</button>
            <button type="submit" disabled={saving || !name.trim() || !content.trim() || (!editing && !selectedSlot)} className="h-10 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white disabled:opacity-50">{saving ? "Guardando…" : "Guardar cambios"}</button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

function slotLabel(catalog: ZohoEmailResponseTemplateSlot[], key: string) {
  return catalog.find((slot) => slot.response_key === key)?.label ?? key;
}

function getErrorMessage(error: unknown, fallback: string) {
  const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}
