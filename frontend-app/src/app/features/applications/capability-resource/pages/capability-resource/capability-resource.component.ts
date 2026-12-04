import { Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CapabilityResourceStore } from '../../state/capability-resource/capability-resource.store';
import { capabilityResourceById } from '../../constants/resource-configs';
import { ResourceFormComponent } from '../../components/resource-form/resource-form.component';
import { ResourceValuePipe } from '@shared/pipes/resource-value.pipe';
import type {
  CapabilityResourceConfig,
  ResourceRow,
  ResourceRowAction,
} from '../../models/resource-config.model';

/**
 * Pantalla declarativa por capacidad. El `configId` llega por `data` de la ruta
 * y el registro de configuraciones decide columnas, campos y acciones.
 */
@Component({
  selector: 'app-capability-resource',
  standalone: true,
  imports: [ResourceFormComponent, ResourceValuePipe],
  templateUrl: './capability-resource.component.html',
})
export default class CapabilityResourceComponent {
  private readonly route = inject(ActivatedRoute);
  readonly store = inject(CapabilityResourceStore);
  readonly config: CapabilityResourceConfig | null = capabilityResourceById(
    this.route.snapshot.data['configId'] as string | undefined,
  );
  readonly showForm = signal(false);
  readonly pendingAction = signal<{ action: ResourceRowAction; row: ResourceRow } | null>(null);
  readonly editingRow = signal<ResourceRow | null>(null);

  private readonly loadResource = effect(() => {
    if (this.config) void this.store.load(this.config);
  });

  async submit(payload: Record<string, unknown>): Promise<void> {
    if (!this.config) return;
    const saved = await this.store.create(this.config, payload);
    if (saved) this.showForm.set(false);
  }

  startAction(action: ResourceRowAction, row: ResourceRow): void {
    if (action.fields?.length) {
      this.pendingAction.set({ action, row });
      return;
    }
    void this.run(action, row);
  }

  async submitAction(payload: Record<string, unknown>): Promise<void> {
    const pending = this.pendingAction();
    if (!pending || !this.config) return;
    const fromRow = Object.fromEntries(
      (pending.action.mergeRow ?? []).map((key) => [key, pending.row[key]]),
    );
    await this.store.runAction(
      this.config,
      { ...pending.action, payload: { ...pending.action.payload, ...fromRow, ...payload } },
      pending.row,
    );
    this.pendingAction.set(null);
  }

  startEdit(row: ResourceRow): void {
    this.editingRow.set(row);
  }

  async submitEdit(payload: Record<string, unknown>): Promise<void> {
    const row = this.editingRow();
    if (!row || !this.config) return;
    const id = row['id'];
    if (id === undefined || id === null) return;
    const saved = await this.store.update(this.config, String(id), payload);
    if (saved) this.editingRow.set(null);
  }

  async run(action: ResourceRowAction, row: ResourceRow): Promise<void> {
    if (!this.config) return;
    await this.store.runAction(this.config, action, row);
  }

  toggleForm(): void {
    this.showForm.update((open) => !open);
  }
}
