import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import CompanyStoreWeekChartComponent from '../../components/company-store-week-chart/company-store-week-chart.component';
import { CompanyStoresLinksStore } from '../../state/company-stores-links/company-stores-links.store';

/** Tiendas del negocio activo (ADR-43). */
@Component({
  selector: 'app-company-stores',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    ReactiveFormsModule,
    FocusTrapDirective,
    SkeletonLoaderComponent,
    CompanyStoreWeekChartComponent,
  ],
  templateUrl: './company-stores.component.html',
})
export default class CompanyStoresComponent {
  readonly portal = inject(CompanyPortalStore);
  private readonly links = inject(CompanyStoresLinksStore);
  readonly storeMapLinks = this.links.storeMapLinks;
  readonly storeWhatsAppUrls = this.links.storeWhatsAppUrls;
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly seoService = injectSeoPage(
    'Tiendas del negocio — Empresa',
    'Consulta y crea las tiendas del negocio activo, su participación y su storefront público.',
  );

  readonly creating = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(500)]],
  });

  private readonly loadStores = this.portal.loadStores();
  private readonly loadOrders = this.portal.loadOrders();

  refresh(): void {
    this.portal.loadStores();
    this.portal.loadOrders();
  }

  openCreate(): void {
    this.form.reset({ name: '', description: '' });
    this.portal.clearStoreError();
    this.creating.set(true);
  }

  closeCreate(): void {
    if (this.portal.storeSaving()) return;
    this.creating.set(false);
    this.portal.clearStoreError();
  }

  submit(): void {
    if (this.form.invalid || this.portal.storeSaving()) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, description } = this.form.getRawValue();
    this.portal
      .createStore({ name, description })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((store) => {
        if (store) this.creating.set(false);
      });
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}
