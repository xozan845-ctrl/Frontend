import { Component, effect, inject } from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { IntelligenceStore } from '../../state/intelligence/intelligence.store';
import { ResourceValuePipe } from '@shared/pipes/resource-value.pipe';

/** Inteligencia de mercado: resumen, demanda, tendencias, anomalías y score. */
@Component({
  selector: 'app-intelligence',
  standalone: true,
  imports: [KeyValuePipe, ResourceValuePipe],
  templateUrl: './intelligence.component.html',
})
export default class IntelligenceComponent {
  readonly store = inject(IntelligenceStore);

  private readonly loadPanels = effect(() => {
    void this.store.load();
  });
}
