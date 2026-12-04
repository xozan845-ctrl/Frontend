import { Component, effect, inject } from '@angular/core';
import { LoyaltyProgramStore } from '../../state/loyalty-program/loyalty-program.store';
import { ResourceFormComponent } from '../../components/resource-form/resource-form.component';
import type { ResourceField } from '../../models/resource-config.model';

/** Configuración del programa de puntos y canjes del negocio. */
@Component({
  selector: 'app-loyalty-program',
  standalone: true,
  imports: [ResourceFormComponent],
  templateUrl: './loyalty-program.component.html',
})
export default class LoyaltyProgramComponent {
  readonly store = inject(LoyaltyProgramStore);
  readonly fields: readonly ResourceField[] = [
    { key: 'nombre', label: 'Nombre del programa', type: 'text', required: true },
    { key: 'activo', label: 'Activo', type: 'checkbox', defaultValue: true },
    {
      key: 'puntos_por_unidad',
      label: 'Puntos por unidad de moneda',
      type: 'number',
      min: 0,
      defaultValue: 1,
    },
    { key: 'expira_meses', label: 'Expiración (meses)', type: 'number', min: 1 },
    { key: 'config', label: 'Configuración (JSON)', type: 'json' },
  ];

  private readonly loadProgram = effect(() => {
    void this.store.load();
  });

  async submit(payload: Record<string, unknown>): Promise<void> {
    await this.store.save(payload);
  }
}
