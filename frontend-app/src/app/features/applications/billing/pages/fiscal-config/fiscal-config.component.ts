import { Component, computed, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { FiscalConfigStore } from '../../state/fiscal-config/fiscal-config.store';

/** Configuración fiscal y de facturación electrónica (ADR-23/9). */
@Component({
  selector: 'app-billing-fiscal-config',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './fiscal-config.component.html',
})
export default class FiscalConfigComponent {
  readonly store = inject(FiscalConfigStore);
  private readonly capabilities = inject(CapabilitiesStore);
  private readonly fb = inject(FormBuilder);
  private readonly seo = injectSeoPage(
    'Configuración fiscal — Facturación',
    'Activa la facturación electrónica, el PDF y el proveedor fiscal de tu empresa.',
  );

  readonly canConfigure = computed(
    () =>
      this.capabilities.ready() && this.capabilities.hasFeature('finanzas.facturacion_electronica'),
  );

  readonly form = this.fb.nonNullable.group({
    eInvoicing: [false],
    pdfFormat: [false],
    provider: ['simulado'],
    environment: ['pruebas'],
    taxActive: [false],
    pricesIncludeTax: [true],
  });

  private readonly load = this.store.load();

  private readonly syncConfig = effect(() => {
    const config = this.store.config();
    if (!config) return;
    this.form.reset({
      eInvoicing: config.eInvoicing,
      pdfFormat: config.pdfFormat,
      provider: config.provider,
      environment: config.environment,
      taxActive: config.taxActive,
      pricesIncludeTax: config.pricesIncludeTax,
    });
  });

  async save(): Promise<void> {
    if (!this.canConfigure() || this.form.invalid) return;
    const value = this.form.getRawValue();
    await this.store.save({
      jurisdiction: this.store.config()?.jurisdiction ?? '',
      eInvoicing: value.eInvoicing,
      pdfFormat: value.pdfFormat,
      provider: value.provider,
      environment: value.environment,
      taxActive: value.taxActive,
      pricesIncludeTax: value.pricesIncludeTax,
    });
  }
}
