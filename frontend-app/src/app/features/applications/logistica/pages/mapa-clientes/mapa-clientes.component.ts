import { Component, inject } from '@angular/core';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import MapPanelComponent from '../../components/map-panel/map-panel.component';
import { ClienteLogistico, clienteHasLocation, clienteTypeLabel } from '../../models/cliente.model';
import { ClientesStore } from '../../state/clientes/clientes.store';

/** Mapa de clientes de logística de campo (ADR-100). */
@Component({
  selector: 'app-mapa-clientes-page',
  standalone: true,
  imports: [MapPanelComponent, SkeletonLoaderComponent],
  templateUrl: './mapa-clientes.component.html',
})
export default class MapaClientesComponent {
  readonly store = inject(ClientesStore);
  private readonly seoService = injectSeoPage(
    'Mapa de clientes — Logística',
    'Consulta y geolocaliza los clientes de logística de campo.',
  );

  readonly typeLabel = clienteTypeLabel;
  readonly hasLocation = clienteHasLocation;

  private readonly loadClientes = this.store.load();

  onQueryInput(event: Event): void {
    this.store.setQuery((event.target as HTMLInputElement).value);
  }

  selectCliente(cliente: ClienteLogistico): void {
    this.store.selectCliente(cliente.id);
  }
}
