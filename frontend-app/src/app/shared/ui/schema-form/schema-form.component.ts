import { Component, computed, inject, input, output } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  type FormControl,
  type ValidatorFn,
} from '@angular/forms';
import type { FormSchema } from './schema-form.model';

/** Presentacional: el consumidor local decide la acción; el schema no contiene endpoints. */
@Component({
  selector: 'app-schema-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './schema-form.component.html',
})
export class SchemaFormComponent {
  readonly schema = input.required<FormSchema>();
  readonly readOnly = input(false);
  readonly submitted = output<Record<string, string | number | boolean | null>>();
  private readonly fb = inject(FormBuilder);
  readonly view = computed(() => {
    const schema = this.schema();
    const disabled = this.readOnly();
    const controls: Record<string, FormControl<string | number | boolean | null>> = {};
    for (const field of schema.fields) {
      const validators: ValidatorFn[] = [];
      if (field.required && field.type !== 'boolean') validators.push(Validators.required);
      validators.push((control) => {
        const value: unknown = control.value;
        if (value === '' || value === null) return null;
        if (field.type === 'number')
          return typeof value === 'number' && Number.isFinite(value) ? null : { type: true };
        if (field.type === 'boolean') return typeof value === 'boolean' ? null : { type: true };
        if (typeof value !== 'string') return { type: true };
        if (field.type === 'select')
          return field.options?.includes(value) ? null : { option: true };
        if (field.type === 'date')
          return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
            Number.isFinite(Date.parse(value + 'T00:00:00Z'))
            ? null
            : { date: true };
        return null;
      });
      if (field.min !== undefined) validators.push(Validators.min(field.min));
      if (field.max !== undefined) validators.push(Validators.max(field.max));
      if (field.maxLength !== undefined) validators.push(Validators.maxLength(field.maxLength));
      controls[field.key] = this.fb.control<string | number | boolean | null>(
        { value: field.type === 'boolean' ? false : '', disabled },
        validators,
      );
    }
    return {
      form: this.fb.group(controls),
      fields: schema.fields.map((field) => ({ ...field, control: controls[field.key] })),
    };
  });
  submit(): void {
    const view = this.view();
    view.form.markAllAsTouched();
    if (view.form.valid && !this.readOnly()) this.submitted.emit(view.form.getRawValue());
  }
}
