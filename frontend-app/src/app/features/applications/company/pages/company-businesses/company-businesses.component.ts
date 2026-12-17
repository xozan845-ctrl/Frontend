import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  bindAutoCode,
  generateLowerCode,
} from '@core/services/code-generation/code-generation.functions';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { AuthStore } from '../../../auth/public-api';
import type { Business } from '../../models/business.model';
import { BusinessContextStore } from '../../state/business-context/business-context.store';
import { CompanyBusinessesStore } from '../../state/company-businesses/company-businesses.store';

/**
 * Administración de negocios de la empresa (ADR-0021): lista, alta, cambio de
 * contexto y archivado. La lista/selector viven en `BusinessContextStore`; el
 * catálogo y las mutaciones en el store lazy de esta página (`R-CX-3`, `R-ST-3`).
 */
@Component({
  selector: 'app-company-businesses',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FocusTrapDirective, SkeletonLoaderComponent],
  templateUrl: './company-businesses.component.html',
})
export default class CompanyBusinessesComponent {
  readonly store = inject(CompanyBusinessesStore);
  readonly businessContext = inject(BusinessContextStore);
  private readonly auth = inject(AuthStore);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly seoService = injectSeoPage(
    'Negocios — Empresa',
    'Administra los negocios de tu empresa: vertical, pack, estado y tiendas.',
  );

  readonly tenantId = computed(() => this.auth.user()?.tenantId ?? '');
  readonly creating = signal(false);
  readonly renaming = signal<Business | null>(null);
  readonly pendingArchive = signal<Business | null>(null);
  readonly activeBusinessId = this.businessContext.activeBusinessId;

  readonly businesses = this.store.businessRows;
  readonly verticals = this.store.verticals;
  readonly packs = this.store.availablePacks;
  readonly loading = this.store.loading;
  readonly catalogLoading = this.store.catalogLoading;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly saveError = this.store.saveError;
  readonly saveErrorRequiresPlan = this.store.saveErrorRequiresPlan;

  readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    verticalId: ['', Validators.required],
    packKey: ['', Validators.required],
  });

  readonly renameForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
  });

  private readonly autoCode = bindAutoCode({
    triggers: [this.form.controls.name],
    code: this.form.controls.code,
    generate: () => generateLowerCode(this.form.controls.name.value, 40),
  });

  private loadedCompanyId = '';
  private readonly load = effect(() => {
    const companyId = this.tenantId();
    if (!companyId || this.loadedCompanyId === companyId) return;
    this.loadedCompanyId = companyId;
    this.store.load(companyId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    if (this.store.verticals().length === 0) this.store.loadVerticals();
  });

  openCreate(): void {
    this.form.reset({ code: '', name: '', verticalId: '', packKey: '' });
    this.store.clearSaveError();
    this.creating.set(true);
  }

  closeCreate(): void {
    if (this.saving()) return;
    this.creating.set(false);
    this.store.clearSaveError();
  }

  onVerticalChange(): void {
    const verticalId = this.form.controls.verticalId.value;
    this.form.controls.packKey.setValue('');
    if (verticalId) this.store.loadPacks(verticalId);
  }

  submit(): void {
    const companyId = this.tenantId();
    if (!companyId || this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const { code, name, verticalId, packKey } = this.form.getRawValue();
    const [packCode, packVersionRaw] = packKey.split('|');
    const packVersion = Number(packVersionRaw) || 1;

    this.store
      .create(companyId, { code, name, verticalId, packCode, packVersion })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((created) => {
        if (!created) return;
        this.creating.set(false);
        this.notifications.showSuccess(`Negocio "${created.name}" creado.`);
      });
  }

  openRename(business: Business): void {
    this.renameForm.setValue({ name: business.name });
    this.store.clearSaveError();
    this.renaming.set(business);
  }

  closeRename(): void {
    if (this.saving()) return;
    this.renaming.set(null);
    this.store.clearSaveError();
  }

  submitRename(): void {
    const business = this.renaming();
    const companyId = this.tenantId();
    if (!business || !companyId || this.renameForm.invalid || this.saving()) {
      this.renameForm.markAllAsTouched();
      return;
    }
    this.store
      .rename(companyId, business.id, this.renameForm.controls.name.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (!updated) return;
        this.renaming.set(null);
        this.notifications.showSuccess(`Negocio "${updated.name}" renombrado.`);
      });
  }

  useBusiness(business: Business): void {
    if (this.activeBusinessId() === business.id) {
      void this.router.navigateByUrl('/app/empresa/inicio');
      return;
    }
    this.businessContext
      .switchBusiness(business.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((switched) => {
        if (switched) void this.router.navigateByUrl('/app/empresa/inicio');
      });
  }

  viewStores(business: Business): void {
    if (this.activeBusinessId() === business.id) {
      void this.router.navigateByUrl('/app/empresa/tiendas');
      return;
    }
    this.businessContext
      .switchBusiness(business.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((switched) => {
        if (switched) void this.router.navigateByUrl('/app/empresa/tiendas');
      });
  }

  requestArchive(business: Business): void {
    this.pendingArchive.set(business);
  }

  cancelArchive(): void {
    this.pendingArchive.set(null);
  }

  confirmArchive(): void {
    const business = this.pendingArchive();
    const companyId = this.tenantId();
    if (!business || !companyId) return;

    this.store
      .changeStatus(companyId, business.id, 'archivado')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (!updated) return;
        this.pendingArchive.set(null);
        this.notifications.showSuccess(`Negocio "${business.name}" archivado.`);
      });
  }

  restore(business: Business): void {
    const companyId = this.tenantId();
    if (!companyId) return;

    this.store
      .changeStatus(companyId, business.id, 'activo')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) this.notifications.showSuccess(`Negocio "${business.name}" reactivado.`);
      });
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}
