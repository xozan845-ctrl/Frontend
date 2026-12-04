import { Component, effect, inject, signal } from '@angular/core';
import { ClinicalRecordsStore } from '../../state/clinical-records/clinical-records.store';
import { ResourceFormComponent } from '../../components/resource-form/resource-form.component';
import { ResourceValuePipe } from '@shared/pipes/resource-value.pipe';
import type { ResourceField } from '../../models/resource-config.model';

/** Registros clínicos/genéricos: parte → registros → alta validada por tipo. */
@Component({
  selector: 'app-clinical-records',
  standalone: true,
  imports: [ResourceFormComponent, ResourceValuePipe],
  templateUrl: './clinical-records.component.html',
})
export default class ClinicalRecordsComponent {
  readonly store = inject(ClinicalRecordsStore);
  readonly showForm = signal(false);
  readonly showSchemaForm = signal(false);
  readonly fields: readonly ResourceField[] = [
    { key: 'tipo', label: 'Tipo de registro', type: 'text', required: true },
    { key: 'titulo', label: 'Título', type: 'text' },
    { key: 'datos', label: 'Datos (JSON)', type: 'json' },
  ];
  readonly schemaFields: readonly ResourceField[] = [
    { key: 'tipo', label: 'Tipo de esquema', type: 'text', required: true },
    { key: 'esquema', label: 'JSON Schema', type: 'json', required: true },
  ];

  private readonly loadRecords = effect(() => {
    void this.store.load();
  });

  onSelectParte(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value) void this.store.selectParte(value);
  }

  async submit(payload: Record<string, unknown>): Promise<void> {
    const saved = await this.store.createRecord(payload);
    if (saved) this.showForm.set(false);
  }

  async submitSchema(payload: Record<string, unknown>): Promise<void> {
    const tipo = String(payload['tipo'] ?? '');
    const esquema = payload['esquema'];
    if (!esquema || typeof esquema !== 'object') return;
    const saved = await this.store.saveSchema(tipo, esquema as Record<string, unknown>);
    if (saved) this.showSchemaForm.set(false);
  }

  toggleForm(): void {
    this.showForm.update((open) => !open);
  }

  toggleSchemaForm(): void {
    this.showSchemaForm.update((open) => !open);
  }
}
