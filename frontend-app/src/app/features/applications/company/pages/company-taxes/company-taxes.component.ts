import { Component, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { TaxStore } from '../../state/company-tax/company-tax.store';
import type { TaxesTab, TaxJurisdiction, TaxRate } from '../../models/company-tax.model';

/** Impuestos de empresa: jurisdicciones, tasas y declaraciones (ADR-23/5B). */
@Component({
  selector: 'app-company-taxes',
  standalone: true,
  imports: [ReactiveFormsModule, AppCurrencyPipe],
  templateUrl: './company-taxes.component.html',
})
export default class TaxesComponent {
  readonly store = inject(TaxStore);
  readonly tab = signal<TaxesTab>('jurisdicciones');
  readonly editing = signal<TaxJurisdiction | null>(null);
  readonly ratesDraft = signal<TaxRate[]>([]);

  private readonly button = signal(false);
  private readonly fb = inject(FormBuilder);
  private readonly seo = injectSeoPage(
    'Impuestos — Empresa',
    'Configura jurisdicciones, tasas y declaraciones fiscales de tu empresa.',
  );

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    vatRate: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
    incomeTaxRate: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
    active: [true],
  });

  private readonly load = this.store.load();

  private readonly syncRates = effect(() => {
    this.ratesDraft.set(this.store.rates().map((rate) => ({ ...rate })));
  });

  setTab(tab: TaxesTab): void {
    this.tab.set(tab);
  }

  openEdit(jurisdiction: TaxJurisdiction): void {
    this.editing.set(jurisdiction);
    this.form.reset({
      name: jurisdiction.name,
      vatRate: jurisdiction.vatRate,
      incomeTaxRate: jurisdiction.incomeTaxRate,
      active: jurisdiction.active,
    });
    this.button.set(false);
  }

  closeEdit(): void {
    this.editing.set(null);
  }

  async saveEdit(): Promise<void> {
    const current = this.editing();
    if (!current || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const result = await this.store.saveJurisdiction(current.code, {
      name: value.name,
      active: value.active,
      vatRate: Number(value.vatRate),
      incomeTaxRate: Number(value.incomeTaxRate),
    });
    if (result.ok) this.editing.set(null);
  }

  async selectJurisdiction(code: string): Promise<void> {
    await this.store.selectJurisdiction(code);
  }

  setRate(index: number, event: Event): void {
    const rate = Math.max(0, Number((event.target as HTMLInputElement).value));
    this.ratesDraft.update((rates) =>
      rates.map((item, current) => (current === index ? { ...item, rate } : item)),
    );
  }

  toggleRate(index: number): void {
    this.ratesDraft.update((rates) =>
      rates.map((item, current) => (current === index ? { ...item, active: !item.active } : item)),
    );
  }

  async saveRates(): Promise<void> {
    const code = this.store.selectedJurisdiction();
    if (!code) return;
    await this.store.saveRates(code, this.ratesDraft());
  }

  async generate(): Promise<void> {
    await this.store.generateDeclarations();
  }

  async present(id: string): Promise<void> {
    await this.store.presentDeclaration(id);
  }

  async pay(id: string): Promise<void> {
    await this.store.payDeclaration(id);
  }
}
