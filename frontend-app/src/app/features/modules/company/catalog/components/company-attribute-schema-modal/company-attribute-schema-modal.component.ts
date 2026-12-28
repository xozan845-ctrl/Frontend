import { Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import type {
  CompanyAttributeField,
  CompanyAttributeSchema,
  CompanyAttributeSchemaFormValue,
  CompanyAttributeType,
} from '@domains/company-catalog/public-api';

/** Modal de alta/edición de esquemas de atributos por categoría. */
@Component({
  selector: 'app-company-attribute-schema-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FocusTrapDirective],
  templateUrl: './company-attribute-schema-modal.component.html',
  styleUrl: './company-attribute-schema-modal.component.css',
})
export class CompanyAttributeSchemaModalComponent {
  readonly open = input(false);
  readonly item = input<CompanyAttributeSchema | null>(null);
  readonly saving = input(false);
  readonly error = input<string | null>(null);

  readonly save = output<CompanyAttributeSchemaFormValue>();
  readonly dismiss = output<void>();

  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    type: ['producto' as 'producto' | 'servicio', [Validators.required]],
    category: ['', [Validators.required, Validators.maxLength(80)]],
    fields: this.fb.array<ReturnType<typeof this.fieldGroup>>([]),
  });

  private readonly syncForm = effect(() => {
    if (!this.open()) return;
    const item = this.item();
    this.fields.clear();
    this.form.controls.type.setValue(item?.type ?? 'producto');
    this.form.controls.category.setValue(item?.category ?? '');
    for (const field of item?.fields ?? []) this.fields.push(this.fieldGroup(field));
    if (!item || item.fields.length === 0) this.fields.push(this.fieldGroup());
  });

  get fields() {
    return this.form.controls.fields;
  }

  addField(): void {
    this.fields.push(this.fieldGroup());
  }

  removeField(index: number): void {
    this.fields.removeAt(index);
  }

  close(): void {
    if (this.saving()) return;
    this.dismiss.emit();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const fields: CompanyAttributeField[] = raw.fields.map((field) => ({
      key: field.key.trim(),
      label: field.label.trim(),
      type: field.type,
      options: field.options
        .split(',')
        .map((option) => option.trim())
        .filter(Boolean),
      required: field.required,
    }));
    this.save.emit({ type: raw.type, category: raw.category.trim(), fields });
  }

  private fieldGroup(field?: CompanyAttributeField) {
    return this.fb.nonNullable.group({
      key: [
        field?.key ?? '',
        [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9_]{1,39}$/)],
      ],
      label: [field?.label ?? '', [Validators.required]],
      type: [(field?.type ?? 'string') as CompanyAttributeType, [Validators.required]],
      options: [field?.options.join(', ') ?? ''],
      required: [field?.required ?? false],
    });
  }
}
