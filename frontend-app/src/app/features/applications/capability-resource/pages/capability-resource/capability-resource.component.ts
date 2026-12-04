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

  private readonly loadResource = effect(() => {
    if (this.config) void this.store.load(this.config);
  });

  async submit(payload: Record<string, unknown>): Promise<void> {
    if (!this.config) return;
    const saved = await this.store.create(this.config, payload);
    if (saved) this.showForm.set(false);
  }

  async run(action: ResourceRowAction, row: ResourceRow): Promise<void> {
    if (!this.config) return;
    await this.store.runAction(this.config, action, row);
  }

  toggleForm(): void {
    this.showForm.update((open) => !open);
  }
}
