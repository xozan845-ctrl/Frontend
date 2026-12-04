import type { ResourceField, ResourceOption } from '../../models/resource-config.model';

export interface FieldView {
  field: ResourceField;
  options: ResourceOption[];
}
