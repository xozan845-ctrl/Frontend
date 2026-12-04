import { Component, computed, effect, input, output } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import type {
  ResourceField,
  ResourceOption,
  ResourceRow,
} from '../../models/resource-config.model';
import type { FieldView } from './resource-form.types';

function readPath(row: ResourceRow, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (current && typeof current === 'object') {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, row);
}

/**
 * Formulario declarativo: pinta los campos de la configuración y emite un
 * payload plano. No conoce reglas de rubro ni endpoints.
 */
@Component({
  selector: 'app-resource-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './resource-form.component.html',
})
export class ResourceFormComponent {
  readonly fields = input.required<readonly ResourceField[]>();
  readonly options = input<Record<string, ResourceRow[]>>({});
  readonly saving = input(false);
  /** Valores iniciales para edición; si falta una clave se usa el default. */
  readonly initial = input<Record<string, unknown> | null>(null);

  readonly submitted = output<Record<string, unknown>>();

  readonly form = new FormGroup<Record<string, AbstractControl>>({});

  readonly fieldsView = computed<FieldView[]>(() =>
    this.fields().map((field) => ({ field, options: this.optionsFor(field) })),
  );

  private readonly rebuild = effect(() => {
    const fields = this.fields();
    for (const key of Object.keys(this.form.controls)) {
      this.form.removeControl(key);
    }
    const initial = this.initial();
    for (const field of fields) {
      const validators = field.required ? [Validators.required] : [];
      const raw = initial?.[field.key];
      const value =
        raw === undefined || raw === null
          ? this.defaultValue(field)
          : this.initialValue(field, raw);
      this.form.addControl(
        field.key,
        new FormControl(value, {
          nonNullable: true,
          validators,
        }),
      );
    }
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: Record<string, unknown> = {};
    for (const field of this.fields()) {
      const value = raw[field.key];
      if (value === '' || value === null || value === undefined) {
        if (field.required) return;
        continue;
      }
      payload[field.key] = this.serialize(field, value);
    }
    this.submitted.emit(payload);
  }

  private initialValue(field: ResourceField, raw: unknown): string | number | boolean {
    if (field.type === 'json') {
      return typeof raw === 'string' ? raw : JSON.stringify(raw, null, 2);
    }
    if (field.type === 'number') return Number(raw) || 0;
    if (field.type === 'checkbox') return Boolean(raw);
    return String(raw);
  }

  private defaultValue(field: ResourceField): string | number | boolean {
    if (field.defaultValue !== undefined) return field.defaultValue;
    if (field.type === 'checkbox') return false;
    if (field.type === 'json') return '{}';
    return '';
  }

  private serialize(field: ResourceField, value: unknown): unknown {
    if (field.type === 'json') {
      try {
        return JSON.parse(String(value));
      } catch {
        return {};
      }
    }
    if (field.type === 'number') return Number(value);
    if (field.type === 'checkbox') return Boolean(value);
    return value;
  }

  private optionsFor(field: ResourceField): ResourceOption[] {
    if (field.options?.length) return [...field.options];
    if (!field.optionsSource) return [];

    const rows = this.options()[field.key] ?? [];
    const valuePath = field.optionsSource.valuePath ?? 'id';
    const labelPath = field.optionsSource.labelPath ?? 'nombre';
    return rows
      .map((row) => {
        const value = readPath(row, valuePath);
        const label = readPath(row, labelPath);
        return {
          value: typeof value === 'number' ? value : String(value ?? ''),
          label: String(label ?? value ?? ''),
        };
      })
      .filter((option) => option.value !== '');
  }
}
