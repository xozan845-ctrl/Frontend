import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { NotificationService } from '@core/services/notification/notification.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import { AuthStore } from '../../../auth/public-api';
import CompanyVendorsComponent from '../company-vendors/company-vendors.component';
import {
  PERSONAL_PERMISSION_MODULES,
  PERSONAL_PERMISSIONS,
} from '../../constants/personal-permissions.constants';
import type { CompanyInvitation, CompanyRole, PersonalTab } from '../../models/personal.model';
import { BusinessContextStore } from '../../state/business-context/business-context.store';
import { CompanyPersonalStore } from '../../state/company-personal/company-personal.store';

const TABS: readonly { id: PersonalTab; label: string; icon: string }[] = [
  { id: 'equipo', label: 'Equipo', icon: 'fa-solid fa-users' },
  { id: 'roles', label: 'Roles', icon: 'fa-solid fa-user-shield' },
  { id: 'puestos', label: 'Puestos', icon: 'fa-solid fa-briefcase' },
  { id: 'invitaciones', label: 'Invitaciones', icon: 'fa-solid fa-envelope' },
  { id: 'participacion', label: 'Participación', icon: 'fa-solid fa-handshake' },
];

const TAB_IDS = new Set<PersonalTab>(TABS.map((tab) => tab.id));

/**
 * Personal de la empresa (ADR-0021): equipo, roles, puestos, invitaciones y el
 * flujo legacy de participación de vendedores. La autorización fina vive en
 * identity-service; esta página consume el store lazy de la ruta.
 */
@Component({
  selector: 'app-company-personal',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    RouterLink,
    SkeletonLoaderComponent,
    CompanyVendorsComponent,
  ],
  templateUrl: './company-personal.component.html',
})
export default class CompanyPersonalComponent {
  readonly store = inject(CompanyPersonalStore);
  readonly portal = inject(CompanyPortalStore);
  readonly businessContext = inject(BusinessContextStore);
  private readonly auth = inject(AuthStore);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly seoService = injectSeoPage(
    'Personal — Empresa',
    'Gestiona el equipo, los roles, los puestos y las invitaciones de tu empresa.',
  );

  readonly tabs = TABS;
  readonly tab = signal<PersonalTab>(this.initialTab());
  readonly companyId = computed(() => this.auth.user()?.tenantId ?? '');
  readonly activeBusinessId = this.businessContext.activeBusinessId;
  readonly stores = this.portal.stores;

  readonly roles = this.store.roles;
  readonly positions = this.store.positions;
  readonly assignments = this.store.assignments;
  readonly invitations = this.store.invitations;
  readonly lastInvitation = this.store.lastInvitation;
  readonly loading = this.store.loading;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly saveError = this.store.saveError;
  readonly canManage = this.store.canManage;

  readonly creatingRole = signal(false);
  readonly creatingPosition = signal(false);
  readonly creatingInvitation = signal(false);
  readonly pendingRevoke = signal<string | null>(null);

  readonly permissionRows = PERSONAL_PERMISSIONS.map((permission) => ({
    ...permission,
    control: this.fb.nonNullable.control(false),
  }));
  readonly permissionModules = PERSONAL_PERMISSION_MODULES.map((module) => ({
    module,
    rows: this.permissionRows.filter((row) => row.module === module),
  }));

  readonly roleForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(500)]],
    permissions: this.fb.nonNullable.group(
      Object.fromEntries(this.permissionRows.map((row) => [row.code, row.control])),
    ),
  });

  readonly positionForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    type: ['operativo', [Validators.required, Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/)]],
    storeId: [''],
  });

  readonly invitationForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    name: ['', [Validators.maxLength(120)]],
    type: ['invitacion', Validators.required],
    roleId: ['', Validators.required],
    storeId: [''],
    positionId: [''],
  });

  private loadedCompanyId = '';
  private readonly load = effect(() => {
    const companyId = this.companyId();
    if (!companyId || this.loadedCompanyId === companyId) return;
    this.loadedCompanyId = companyId;
    this.store.load(companyId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.portal.loadStores();
  });

  setTab(tab: PersonalTab): void {
    this.tab.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  openRole(): void {
    this.roleForm.reset({ code: '', name: '', description: '' });
    this.permissionRows.forEach((row) => row.control.setValue(false));
    this.store.clearSaveError();
    this.creatingRole.set(true);
  }

  closeRole(): void {
    if (this.saving()) return;
    this.creatingRole.set(false);
    this.store.clearSaveError();
  }

  submitRole(): void {
    const companyId = this.companyId();
    const permissions = this.permissionRows
      .filter((row) => row.control.value)
      .map((row) => row.code);
    if (!companyId || this.roleForm.invalid || permissions.length === 0 || this.saving()) {
      this.roleForm.markAllAsTouched();
      if (permissions.length === 0) {
        this.notifications.showError('Selecciona al menos una acción para el rol.');
      }
      return;
    }
    const { code, name, description } = this.roleForm.getRawValue();
    this.store
      .createRole(companyId, {
        code,
        name,
        description,
        permissions,
        businessId: this.activeBusinessId() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((role) => {
        if (role) this.creatingRole.set(false);
      });
  }

  toggleRole(role: CompanyRole): void {
    const companyId = this.companyId();
    if (!companyId) return;
    this.store
      .toggleRole(companyId, role.id, !role.active)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  openPosition(): void {
    this.positionForm.reset({ code: '', name: '', type: 'operativo', storeId: '' });
    this.store.clearSaveError();
    this.creatingPosition.set(true);
  }

  closePosition(): void {
    if (this.saving()) return;
    this.creatingPosition.set(false);
    this.store.clearSaveError();
  }

  submitPosition(): void {
    const companyId = this.companyId();
    if (!companyId || this.positionForm.invalid || this.saving()) {
      this.positionForm.markAllAsTouched();
      return;
    }
    const { code, name, type, storeId } = this.positionForm.getRawValue();
    this.store
      .createPosition(companyId, {
        code,
        name,
        type,
        storeId: storeId || null,
        businessId: this.activeBusinessId() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((position) => {
        if (position) this.creatingPosition.set(false);
      });
  }

  openInvitation(): void {
    this.invitationForm.reset({
      email: '',
      name: '',
      type: 'invitacion',
      roleId: this.roles()[0]?.id ?? '',
      storeId: '',
      positionId: '',
    });
    this.store.clearSaveError();
    this.store.clearLastInvitation();
    this.creatingInvitation.set(true);
  }

  closeInvitation(): void {
    if (this.saving()) return;
    this.creatingInvitation.set(false);
    this.store.clearSaveError();
  }

  submitInvitation(): void {
    const companyId = this.companyId();
    if (!companyId || this.invitationForm.invalid || this.saving()) {
      this.invitationForm.markAllAsTouched();
      return;
    }
    const { email, name, type, roleId, storeId, positionId } = this.invitationForm.getRawValue();
    this.store
      .createInvitation(companyId, {
        email,
        ...(name.trim() ? { name: name.trim() } : {}),
        type: type === 'contratacion' ? 'contratacion' : 'invitacion',
        roleId,
        storeId: storeId || null,
        positionId: positionId || null,
        businessId: this.activeBusinessId() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((invitation) => {
        if (invitation) this.creatingInvitation.set(false);
      });
  }

  requestRevoke(invitation: CompanyInvitation): void {
    this.pendingRevoke.set(invitation.id);
  }

  cancelRevoke(): void {
    this.pendingRevoke.set(null);
  }

  confirmRevoke(invitation: CompanyInvitation): void {
    const companyId = this.companyId();
    if (!companyId) return;
    this.store
      .revokeInvitation(companyId, invitation.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((revoked) => {
        if (revoked) this.pendingRevoke.set(null);
      });
  }

  async copyInvitationUrl(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.notifications.showSuccess('Enlace copiado al portapapeles.');
    } catch {
      this.notifications.showError('No se pudo copiar el enlace.');
    }
  }

  invalid(form: 'role' | 'position' | 'invitation', field: string): boolean {
    const control =
      form === 'role'
        ? this.roleForm.get(field)
        : form === 'position'
          ? this.positionForm.get(field)
          : this.invitationForm.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  private initialTab(): PersonalTab {
    const requested = this.route.snapshot.queryParamMap.get('tab') as PersonalTab | null;
    return requested && TAB_IDS.has(requested) ? requested : 'equipo';
  }
}
