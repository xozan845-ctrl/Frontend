import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { injectSeoPage } from '@core/services/seo/seo.service';
import {
  bindAutoCode,
  generateNumericCode,
} from '@core/services/code-generation/code-generation.functions';
import { CompanyAccountingStore } from '../../state/company-accounting/company-accounting.store';
import type { AccountingTab } from '../../models/company-accounting.model';

const today = (): string => new Date().toISOString().slice(0, 10);

/** Contabilidad y proyecciones de empresa (ADR-23/5C). */
@Component({
  selector: 'app-company-accounting',
  standalone: true,
  imports: [ReactiveFormsModule, AppCurrencyPipe],
  templateUrl: './company-accounting.component.html',
})
export default class CompanyAccountingComponent {
  readonly store = inject(CompanyAccountingStore);
  readonly tab = signal<AccountingTab>('cuentas');

  private readonly fb = inject(FormBuilder);
  private readonly seo = injectSeoPage(
    'Contabilidad — Empresa',
    'Plan de cuentas, asientos, libro mayor y proyecciones financieras de tu empresa.',
  );

  readonly accountForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.maxLength(20)]],
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    type: ['ACTIVO', Validators.required],
    nature: ['DEUDORA', Validators.required],
  });

  private readonly autoCode = bindAutoCode({
    triggers: [this.accountForm.controls.name],
    code: this.accountForm.controls.code,
    generate: () => generateNumericCode(this.accountForm.controls.name.value, 6),
  });

  readonly journalForm = this.fb.nonNullable.group({
    date: [today(), Validators.required],
    concept: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
    debitAccount: ['', Validators.required],
    creditAccount: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
  });

  private readonly load = this.store.load();

  setTab(tab: AccountingTab): void {
    this.tab.set(tab);
  }

  async createAccount(): Promise<void> {
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      return;
    }
    const value = this.accountForm.getRawValue();
    const result = await this.store.createAccount({
      code: value.code,
      name: value.name,
      type: value.type,
      nature: value.nature,
    });
    if (result.ok) {
      this.accountForm.reset({ code: '', name: '', type: 'ACTIVO', nature: 'DEUDORA' });
    }
  }

  async createJournal(): Promise<void> {
    if (this.journalForm.invalid) {
      this.journalForm.markAllAsTouched();
      return;
    }
    const value = this.journalForm.getRawValue();
    if (value.debitAccount === value.creditAccount) {
      return;
    }
    const result = await this.store.createJournal({
      date: value.date,
      concept: value.concept,
      debitAccount: value.debitAccount,
      creditAccount: value.creditAccount,
      amount: Number(value.amount),
    });
    if (result.ok) {
      this.journalForm.reset({
        date: today(),
        concept: '',
        debitAccount: '',
        creditAccount: '',
        amount: 0,
      });
    }
  }

  async annul(id: string): Promise<void> {
    await this.store.annulJournal(id);
  }

  async selectAccount(code: string): Promise<void> {
    await this.store.selectAccount(code);
  }
}
