import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { CompanyPortalStore } from '@domains/company-sales/public-api';

/** Tiendas del negocio activo (ADR-43). */
@Component({
  selector: 'app-company-stores',
  standalone: true,
  imports: [RouterLink, DatePipe, SkeletonLoaderComponent],
  templateUrl: './company-stores.component.html',
})
export default class CompanyStoresComponent {
  readonly portal = inject(CompanyPortalStore);
  private readonly seoService = injectSeoPage(
    'Tiendas del negocio — Empresa',
    'Consulta las tiendas del negocio activo, su participación y su storefront público.',
  );

  private readonly loadStores = this.portal.loadStores();
}
