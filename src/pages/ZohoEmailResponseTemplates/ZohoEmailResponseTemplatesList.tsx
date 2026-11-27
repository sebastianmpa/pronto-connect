import ComponentCard from "../../components/common/ComponentCard";
import PageBreadcrumb from "../../components/common/PageBreadCrumb";
import PageMeta from "../../components/common/PageMeta";
import ZohoEmailResponseTemplatesManager from "../../components/zoho-email-response-templates/ZohoEmailResponseTemplatesManager";

export default function ZohoEmailResponseTemplatesList() {
  return (
    <>
      <PageMeta title="Respuestas automáticas Zoho | Pronto Connect" description="Administra las respuestas de la automatización de tickets Zoho Desk" />
      <PageBreadcrumb pageTitle="Respuestas automáticas Zoho" />
      <div className="space-y-5 sm:space-y-6">
        <ComponentCard title="Plantillas de respuesta de Zoho Desk">
          <ZohoEmailResponseTemplatesManager />
        </ComponentCard>
      </div>
    </>
  );
}
