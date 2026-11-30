export interface SchemaField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'date' | 'select';
  required: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  options?: readonly string[];
}
export interface FormSchema {
  id: string;
  featureKey: string;
  title: string;
  fields: readonly SchemaField[];
}
export interface FormConfiguration {
  status: 'absent' | 'supported' | 'unsupported' | 'invalid';
  forms: readonly FormSchema[];
}
