import type { FaasDocument, FormType } from '../types/faas';

export const DEFAULT_BUILDING_FIELDS: Record<string, string> = {
  b_loc_city: 'PARAÑAQUE CITY',
  b_loc_province: 'METRO MANILA'
};

export const DEFAULT_LAND_FIELDS: Record<string, string> = {
  l_loc_city: 'PARAÑAQUE CITY',
  l_loc_province: 'METRO MANILA'
};

export function createNewDocument(formType: FormType, title?: string): FaasDocument {
  const id = `faas_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const defaults = formType === 'building' ? DEFAULT_BUILDING_FIELDS : DEFAULT_LAND_FIELDS;
  return {
    id,
    title: title || (formType === 'building' ? 'Untitled Building FAAS' : 'Untitled Land FAAS'),
    formType,
    updatedAt: new Date().toISOString(),
    fields: { ...defaults },
    checkboxes: {},
    labels: {},
    fieldStyles: {},
    sketches: {}
  };
}
