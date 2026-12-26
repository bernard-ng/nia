import { formatDay } from "~/core/lib/dates";
import { Property, PropertyCard, PropertyPanel } from "~/core/ui/components/property-panel";
import { StatusDot } from "~/core/ui/components/status-dot";
import { formatFileSize } from "~/core/ui/lib/format";

import type { DocumentSummary } from "../document.contracts";
import { fileFormat } from "../model/document-files";
import { DOCUMENT_CATEGORY_LABELS, DOCUMENT_LANGUAGE_LABELS } from "../model/document-labels";

type DocumentPropertiesProps = { document: DocumentSummary };

export function DocumentProperties({ document }: DocumentPropertiesProps) {
  return (
    <PropertyPanel label="Document properties">
      <PropertyCard title="Properties">
        <Property label="Category">{DOCUMENT_CATEGORY_LABELS[document.category]}</Property>
        <Property label="Rendition">{document.rendition}</Property>
        <Property label="Language">{DOCUMENT_LANGUAGE_LABELS[document.language]}</Property>
        <Property label="Certification">
          <StatusDot className="text-sm" tone={document.certified ? "success" : "neutral"}>
            {document.certified ? "Certified" : "Not certified"}
          </StatusDot>
        </Property>
      </PropertyCard>
      <PropertyCard title="File">
        <Property label="Format">{fileFormat(document)}</Property>
        <Property label="Size">{formatFileSize(document.byteSize)}</Property>
        <Property label="Version">{document.version}</Property>
        <Property label="Updated">{formatDay(document.updatedAt)}</Property>
      </PropertyCard>
    </PropertyPanel>
  );
}
