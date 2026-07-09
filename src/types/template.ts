import type { AspectRatio, Slide, ContentKind, CarouselBrandingOverride } from "./carousel";

export type TemplateScope = "global" | "brand" | "account";

export interface Template {
  id: string;
  name: string;
  description: string;
  aspectRatio: AspectRatio;
  kind?: ContentKind;
  slides: Omit<Slide, "previousVersions">[];
  tags: string[];
  scope?: TemplateScope;
  brandId?: string;
  accountId?: string;
  /** Draft carousel this template was built from via the Template Generator — lets the gallery offer an "Editar" action. Only set for templates created from an accountless draft. */
  sourceCarouselId?: string;
  /** Account (@handle) that was active when this template was saved — for global templates, only this account may delete it. */
  createdByAccountId?: string;
  brandingOverride?: CarouselBrandingOverride;
  createdAt: string;
  updatedAt: string;
}

export interface TemplatesData {
  templates: Template[];
}
