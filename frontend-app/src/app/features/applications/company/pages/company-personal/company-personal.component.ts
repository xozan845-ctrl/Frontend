import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  bindAutoCode,
  generateLowerCode,
} from '@core/services/code-generation/code-generation.functions';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { CompanyPortalStore, type CompanyStore } from '@domains/company-sales/public-api';
import { AuthStore } from '../../../auth/public-api';
import { PERSONAL_PERMISSIONS } from '../../constants/personal-permissions.constants';
import type {
  CompanyAssignment,
  CompanyInvitation,
  CompanyInvitationRow,
  CompanyPosition,
  CompanyRole,
  InvitationChannel,
  PersonalPermission,
  PersonalTab,
} from '../../models/personal.model';
import { BusinessContextStore } from '../../state/business-context/business-context.store';
import { CompanyPersonalStore } from '../../state/company-personal/company-personal.store';

const TABS: readonly { id: PersonalTab; label: string; icon: string }[] = [
  { id: 'equipo', label: 'Equipo', icon: 'fa-solid fa-users' },
  { id: 'roles', label: 'Roles', icon: 'fa-solid fa-user-shield' },
  { id: 'puestos', label: 'Puestos', icon: 'fa-solid fa-briefcase' },
  { id: 'invitaciones', label: 'Invitaciones', icon: 'fa-solid fa-envelope' },
];

const TAB_IDS = new Set<PersonalTab>(TABS.map((tab) => tab.id));

const WHATSAPP_PHONE_CHARS = /^\+?[0-9\s-]+$/;
const RESERVED_ROLE_CODES = new Set([
  'empresario',
  'vendedor',
  'platform_admin',
  'super_admin',
  'admin',
]);
const INVITATION_TYPE_LABELS: Readonly<Record<string, string>> = {
  invitacion: 'Invitación',
  contratacion: 'Contratación',
};
const INVITATION_STATUS_LABELS: Readonly<Record<string, string>> = {
  pendiente: 'Pendiente',
  aceptada: 'Aceptada',
  revocada: 'Revocada',
  expirada: 'Expirada',
};

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function whatsappPhoneValidator(control: AbstractControl): ValidationErrors | null {
  const raw = String(control.value ?? '').trim();
  const digits = digitsOnly(raw);
  if (!raw || !WHATSAPP_PHONE_CHARS.test(raw) || digits.length < 7 || digits.length > 15) {
    return { whatsappPhone: true };
  }
  return null;
}

/**
 * Personal de la empresa (ADR-0021): equipo, roles, puestos e invitaciones.
 * La autorización fina vive en identity-service; esta página consume el store
 * lazy de la ruta.
 */
@Component({
  selector: 'app-company-personal',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, RouterLink, SkeletonLoaderComponent],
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
  readonly currentUserId = this.store.currentUserId;
  readonly activeBusinessId = this.businessContext.activeBusinessId;
  readonly businessOptions = this.businessContext.options;
  readonly stores = this.portal.stores;
  readonly businessNames = computed(
    () => new Map(this.businessOptions().map((business) => [business.id, business.label])),
  );
  readonly storeNames = computed(
    () => new Map(this.stores().map((store) => [store.id, store.name])),
  );
  readonly positionMetadataText = computed(
    () =>
      new Map(
        this.positions()
          .filter((position) => !!position.metadata)
          .map((position) => [position.id, JSON.stringify(position.metadata)]),
      ),
  );

  readonly roles = this.store.roles;
  readonly activeRoles = computed(() => this.roles().filter((role) => role.active));
  readonly positions = this.store.positions;
  readonly assignments = this.store.assignments;
  readonly activeAssignments = this.store.activeAssignments;
  readonly historyAssignments = this.store.historyAssignments;
  readonly memberOptions = this.store.memberOptions;
  readonly invitations = this.store.invitations;
  readonly lastInvitation = this.store.lastInvitation;
  readonly storeInvitation = this.store.storeInvitation;
  readonly loading = this.store.loading;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly saveError = this.store.saveError;
  readonly canManage = this.store.canManage;

  readonly creatingRole = signal(false);
  readonly creatingPosition = signal(false);
  readonly creatingAssignment = signal(false);
  readonly creatingInvitation = signal(false);
  readonly editingRole = signal<CompanyRole | null>(null);
  readonly editingPosition = signal<CompanyPosition | null>(null);
  readonly editingAssignment = signal<CompanyAssignment | null>(null);
  readonly transferringAssignment = signal<CompanyAssignment | null>(null);
  readonly editingInvitation = signal<CompanyInvitation | null>(null);
  readonly storeRequiredError = signal(false);
  readonly showHistory = signal(false);
  readonly teamQuery = signal('');
  readonly invitationQuery = signal('');
  readonly invitationStatusFilter = signal('todas');
  readonly invitationChannel = signal<InvitationChannel>('email');
  readonly lastInvitationChannel = signal<InvitationChannel>('email');
  readonly lastInvitationPhone = signal('');
  readonly pendingRevoke = signal<string | null>(null);
  readonly pendingDeleteRoleId = signal<string | null>(null);
  readonly pendingDeletePositionId = signal<string | null>(null);
  readonly pendingRemoveAssignmentId = signal<string | null>(null);
  readonly pendingDeleteInvitationId = signal<string | null>(null);

  rolesForBusiness(businessId: string | null | undefined): CompanyRole[] {
    const scope = businessId || this.activeBusinessId();
    return this.roles().filter((role) => !role.businessId || !scope || role.businessId === scope);
  }

  positionsForBusiness(businessId: string | null | undefined): CompanyPosition[] {
    const scope = businessId || this.activeBusinessId();
    return this.positions().filter(
      (position) => !position.businessId || !scope || position.businessId === scope,
    );
  }

  storesForBusiness(businessId: string | null | undefined): CompanyStore[] {
    const scope = businessId || this.activeBusinessId();
    return this.stores().filter(
      (store) => !store.businessId || !scope || store.businessId === scope,
    );
  }

  private clearFieldIfOutOfScope(
    form: FormGroup,
    field: string,
    options: readonly { id: string }[],
  ): void {
    const control = form.get(field);
    if (control && !options.some((option) => option.id === control.value)) {
      control.setValue('');
    }
  }

  onInvitationBusinessChange(): void {
    this.storeRequiredError.set(false);
    const scope = this.invitationForm.controls.businessId.value;
    this.clearFieldIfOutOfScope(this.invitationForm, 'roleId', this.rolesForBusiness(scope));
    this.clearFieldIfOutOfScope(this.invitationForm, 'storeId', this.storesForBusiness(scope));
    this.clearFieldIfOutOfScope(
      this.invitationForm,
      'positionId',
      this.positionsForBusiness(scope),
    );
  }

  onAssignmentBusinessChange(): void {
    const scope = this.assignmentForm.controls.businessId.value;
    this.clearFieldIfOutOfScope(this.assignmentForm, 'roleId', this.rolesForBusiness(scope));
    this.clearFieldIfOutOfScope(this.assignmentForm, 'storeId', this.storesForBusiness(scope));
    this.clearFieldIfOutOfScope(
      this.assignmentForm,
      'positionId',
      this.positionsForBusiness(scope),
    );
  }

  onTransferBusinessChange(): void {
    const scope = this.transferForm.controls.businessId.value;
    this.clearFieldIfOutOfScope(this.transferForm, 'roleId', this.rolesForBusiness(scope));
    this.clearFieldIfOutOfScope(this.transferForm, 'storeId', this.storesForBusiness(scope));
    this.clearFieldIfOutOfScope(this.transferForm, 'positionId', this.positionsForBusiness(scope));
  }

  onPositionBusinessChange(): void {
    const scope = this.positionForm.controls.businessId.value;
    this.clearFieldIfOutOfScope(this.positionForm, 'storeId', this.storesForBusiness(scope));
  }

  readonly invitationStatusOptions = [
    { value: 'todas', label: 'Todas' },
    { value: 'pendiente', label: 'Pendientes' },
    { value: 'aceptada', label: 'Aceptadas' },
    { value: 'revocada', label: 'Revocadas' },
    { value: 'expirada', label: 'Expiradas' },
  ] as const;

  readonly filteredActiveAssignments = computed(() => {
    const query = this.teamQuery().trim().toLowerCase();
    if (!query) return this.activeAssignments();
    return this.activeAssignments().filter((assignment) =>
      [
        assignment.userName,
        assignment.userEmail,
        assignment.roleName,
        assignment.positionName,
        assignment.storeName,
        assignment.status,
      ].some((value) =>
        String(value ?? '')
          .toLowerCase()
          .includes(query),
      ),
    );
  });

  readonly invitationRows = computed<CompanyInvitationRow[]>(() => {
    const status = this.invitationStatusFilter();
    const query = this.invitationQuery().trim().toLowerCase();
    const stores = this.stores();
    const positions = this.positions();
    const businesses = this.businessOptions();
    return this.invitations()
      .filter((invitation) => status === 'todas' || invitation.status === status)
      .filter(
        (invitation) =>
          !query ||
          [invitation.email, invitation.name, invitation.roleName].some((value) =>
            value.toLowerCase().includes(query),
          ),
      )
      .map((invitation) => ({
        invitation,
        typeLabel: INVITATION_TYPE_LABELS[invitation.type] ?? invitation.type,
        statusLabel: INVITATION_STATUS_LABELS[invitation.status] ?? invitation.status,
        channelLabel: invitation.channel === 'whatsapp' ? 'WhatsApp' : 'Correo',
        storeName: stores.find((store) => store.id === invitation.storeId)?.name ?? '—',
        positionName:
          positions.find((position) => position.id === invitation.positionId)?.name ?? '—',
        businessLabel: invitation.businessId
          ? (businesses.find((business) => business.id === invitation.businessId)?.label ??
            'Negocio')
          : 'Toda la empresa',
      }));
  });

  readonly permissionRows = PERSONAL_PERMISSIONS.map((permission) => ({
    ...permission,
    control: this.fb.nonNullable.control(false),
  }));
  private readonly permissionVersion = signal(0);
  readonly permissionModules = computed(() => {
    this.permissionVersion();
    const modules = [...new Set(this.permissionRows.map((row) => row.module))];
    return modules.map((module) => ({
      module,
      rows: this.permissionRows.filter((row) => row.module === module),
    }));
  });

  readonly roleForm = this.fb.group({
    code: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/),
    ]),
    name: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(120),
    ]),
    description: this.fb.nonNullable.control('', [Validators.maxLength(500)]),
    businessId: this.fb.nonNullable.control(''),
    permissions: this.fb.group(
      Object.fromEntries(
        this.permissionRows.map((row, index) => [`permiso_${index}`, row.control]),
      ),
    ),
  });

  readonly positionForm = this.fb.group({
    code: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/),
    ]),
    name: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(2),
      Validators.maxLength(120),
    ]),
    type: this.fb.nonNullable.control('operativo', [
      Validators.required,
      Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/),
    ]),
    storeId: this.fb.nonNullable.control(''),
    businessId: this.fb.nonNullable.control(''),
    metadata: this.fb.nonNullable.control(''),
  });

  private readonly roleAutoCode = bindAutoCode({
    triggers: [this.roleForm.controls.name],
    code: this.roleForm.controls.code,
    generate: () => generateLowerCode(this.roleForm.controls.name.value, 40),
    isEnabled: () => this.editingRole() === null,
  });

  private readonly positionAutoCode = bindAutoCode({
    triggers: [this.positionForm.controls.name],
    code: this.positionForm.controls.code,
    generate: () => generateLowerCode(this.positionForm.controls.name.value, 40),
    isEnabled: () => this.editingPosition() === null,
  });

  readonly assignmentForm = this.fb.group({
    userId: this.fb.nonNullable.control(''),
    roleId: this.fb.nonNullable.control('', [Validators.required]),
    storeId: this.fb.nonNullable.control(''),
    positionId: this.fb.nonNullable.control(''),
    businessId: this.fb.nonNullable.control(''),
  });

  readonly transferForm = this.fb.group({
    businessId: this.fb.nonNullable.control('', [Validators.required]),
    roleId: this.fb.nonNullable.control('', [Validators.required]),
    storeId: this.fb.nonNullable.control(''),
    positionId: this.fb.nonNullable.control(''),
  });

  readonly invitationForm = this.fb.group({
    channel: this.fb.nonNullable.control<InvitationChannel>('email', [Validators.required]),
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
    whatsappPhone: this.fb.nonNullable.control(''),
    name: this.fb.nonNullable.control('', [Validators.maxLength(120)]),
    type: this.fb.nonNullable.control('invitacion', [Validators.required]),
    roleId: this.fb.nonNullable.control('', [Validators.required]),
    storeId: this.fb.nonNullable.control(''),
    positionId: this.fb.nonNullable.control(''),
    businessId: this.fb.nonNullable.control(''),
  });

  readonly shareMessage = computed(() => {
    const invitation = this.lastInvitation();
    if (!invitation?.url) return '';
    const company = invitation.companyName?.trim() || 'Nuestro equipo';
    const role = invitation.roleName?.trim();
    const name = invitation.name?.trim();
    const greeting = name ? `Hola, ${name}.` : 'Hola.';
    const intro = `${company} te invita a formar parte de su equipo${role ? ` como ${role}` : ''}.`;
    const details = [`- Empresa: ${company}`];
    if (role) details.push(`- Rol: ${role}`);
    if (invitation.expiresAt) details.push(`- Vence: ${this.formatExpiry(invitation.expiresAt)}`);
    const lines = [
      greeting,
      '',
      intro,
      '',
      'Resumen de la invitación:',
      ...details,
      '',
      'Para aceptar, abre este enlace seguro (si ya tienes cuenta, inicia sesión primero):',
      invitation.url,
      '',
      'Invitación personal de un solo uso. Si no esperabas recibirla, puedes ignorar este mensaje.',
    ];
    return lines.join('\n');
  });

  readonly sharedCompanyName = computed(
    () => this.lastInvitation()?.companyName?.trim() || 'Empresa',
  );
  readonly sharedCompanyInitial = computed(
    () => this.sharedCompanyName().charAt(0).toUpperCase() || 'E',
  );
  readonly sharedRoleName = computed(() => this.lastInvitation()?.roleName?.trim() || 'Equipo');
  readonly lastInvitationEmailFailed = computed(
    () =>
      this.lastInvitationChannel() === 'email' && this.lastInvitation()?.emailDelivered === false,
  );

  readonly whatsappShareUrl = computed(() => {
    const message = this.shareMessage();
    if (!message) return '';
    const phone = digitsOnly(this.lastInvitationPhone());
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  });

  readonly storeInvitationShareMessage = computed(() => {
    const invitation = this.storeInvitation();
    if (!invitation?.url) return '';
    const business =
      this.businessOptions().find((option) => option.id === invitation.businessId)?.label ??
      'nuestro negocio';
    const lines = [
      'Hola.',
      '',
      `Te compartimos un enlace para crear tu tienda en ${business}.`,
      '',
      'Abre este enlace, crea tu cuenta y registra tu tienda:',
      invitation.url,
    ];
    if (invitation.expiresAt) {
      lines.push('', `Vence el ${this.formatExpiry(invitation.expiresAt)}.`);
    }
    return lines.join('\n');
  });

  readonly storeInvitationWhatsappUrl = computed(() => {
    const message = this.storeInvitationShareMessage();
    return message ? `https://wa.me/?text=${encodeURIComponent(message)}` : '';
  });

  readonly emailShareUrl = computed(() => {
    const invitation = this.lastInvitation();
    const message = this.shareMessage();
    if (!invitation || !message) return '';
    const subject = invitation.companyName?.trim()
      ? `Invitación a ${invitation.companyName.trim()}`
      : 'Invitación para unirte al equipo';
    return `mailto:${encodeURIComponent(invitation.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  });

  private loadedCompanyId = '';
  private loadedStoreInvitationKey = '';
  private readonly load = effect(() => {
    const companyId = this.companyId();
    if (!companyId || this.loadedCompanyId === companyId) return;
    this.loadedCompanyId = companyId;
    this.store.load(companyId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.portal.loadStores();
  });

  private readonly loadStoreInvitation = effect(() => {
    const companyId = this.companyId();
    const businessId = this.activeBusinessId();
    const key = `${companyId}:${businessId ?? ''}`;
    if (!companyId || this.loadedStoreInvitationKey === key) return;
    this.loadedStoreInvitationKey = key;
    this.store
      .loadStoreInvitation(companyId, businessId || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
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

  isRoleProtected(role: CompanyRole): boolean {
    return role.code === 'empresario' || role.code === 'vendedor';
  }

  isAssignmentProtected(assignment: CompanyAssignment): boolean {
    return (
      assignment.userId === this.currentUserId() ||
      (assignment.roleCode === 'empresario' && assignment.businessId === null)
    );
  }

  openRole(): void {
    this.applyPermissionCatalogFromStore();
    this.editingRole.set(null);
    this.roleForm.controls.businessId.enable();
    this.roleForm.reset({
      code: '',
      name: '',
      description: '',
      businessId: this.activeBusinessId() || '',
    });
    this.setRolePermissions([]);
    this.store.clearSaveError();
    this.creatingRole.set(true);
  }

  editRole(role: CompanyRole): void {
    if (this.isRoleProtected(role)) return;
    this.applyPermissionCatalogFromStore();
    this.editingRole.set(role);
    this.roleForm.controls.businessId.enable();
    this.roleForm.reset({
      code: role.code,
      name: role.name,
      description: role.description,
      businessId: role.businessId ?? '',
    });
    this.roleForm.controls.businessId.disable();
    this.setRolePermissions(role.permissions);
    this.store.clearSaveError();
    this.creatingRole.set(true);
  }

  closeRole(): void {
    if (this.saving()) return;
    this.creatingRole.set(false);
    this.editingRole.set(null);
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
    const { code, name, description, businessId } = this.roleForm.getRawValue();
    const editing = this.editingRole();
    if (
      RESERVED_ROLE_CODES.has(code.trim().toLowerCase()) &&
      (!editing || editing.code !== code.trim().toLowerCase())
    ) {
      this.notifications.showError('Ese código está reservado para un rol base.');
      return;
    }
    const request = editing
      ? this.store.updateRole(companyId, editing.id, {
          code,
          name,
          description,
          permissions,
        })
      : this.store.createRole(companyId, {
          code,
          name,
          description,
          permissions,
          businessId: businessId || null,
        });
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((role) => {
      if (!role) return;
      this.creatingRole.set(false);
      this.editingRole.set(null);
    });
  }

  toggleRole(role: CompanyRole): void {
    const companyId = this.companyId();
    if (!companyId || this.isRoleProtected(role)) return;
    this.store
      .toggleRole(companyId, role.id, !role.active)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  requestDeleteRole(role: CompanyRole): void {
    if (this.isRoleProtected(role)) return;
    this.pendingDeleteRoleId.set(role.id);
  }

  cancelDeleteRole(): void {
    this.pendingDeleteRoleId.set(null);
  }

  confirmDeleteRole(role: CompanyRole): void {
    const companyId = this.companyId();
    if (!companyId || this.isRoleProtected(role)) return;
    this.store
      .deleteRole(companyId, role.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((deleted) => {
        if (deleted) this.pendingDeleteRoleId.set(null);
      });
  }

  openPosition(): void {
    this.editingPosition.set(null);
    this.positionForm.controls.businessId.enable();
    this.positionForm.reset({
      code: '',
      name: '',
      type: 'operativo',
      storeId: '',
      businessId: this.activeBusinessId() || '',
      metadata: '',
    });
    this.store.clearSaveError();
    this.creatingPosition.set(true);
  }

  editPosition(position: CompanyPosition): void {
    this.editingPosition.set(position);
    this.positionForm.controls.businessId.enable();
    this.positionForm.reset({
      code: position.code,
      name: position.name,
      type: position.type || 'operativo',
      storeId: position.storeId ?? '',
      businessId: position.businessId ?? '',
      metadata: position.metadata ? JSON.stringify(position.metadata) : '',
    });
    this.positionForm.controls.businessId.disable();
    this.store.clearSaveError();
    this.creatingPosition.set(true);
  }

  closePosition(): void {
    if (this.saving()) return;
    this.creatingPosition.set(false);
    this.editingPosition.set(null);
    this.store.clearSaveError();
  }

  submitPosition(): void {
    const companyId = this.companyId();
    if (!companyId || this.positionForm.invalid || this.saving()) {
      this.positionForm.markAllAsTouched();
      return;
    }
    const { code, name, type, storeId, businessId, metadata } = this.positionForm.getRawValue();
    const parsedMetadata = this.parseMetadata(metadata);
    if (parsedMetadata === undefined) {
      this.notifications.showError('La metadata debe ser un objeto JSON válido.');
      return;
    }
    const editing = this.editingPosition();
    const request = editing
      ? this.store.updatePosition(companyId, editing.id, {
          code,
          name,
          type,
          storeId: storeId || null,
          ...(parsedMetadata ? { metadata: parsedMetadata } : {}),
        })
      : this.store.createPosition(companyId, {
          code,
          name,
          type,
          storeId: storeId || null,
          businessId: businessId || null,
          ...(parsedMetadata ? { metadata: parsedMetadata } : {}),
        });
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((position) => {
      if (!position) return;
      this.creatingPosition.set(false);
      this.editingPosition.set(null);
    });
  }

  togglePosition(position: CompanyPosition): void {
    const companyId = this.companyId();
    if (!companyId || this.saving()) return;
    this.store
      .updatePosition(companyId, position.id, { active: !position.active })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  requestDeletePosition(position: CompanyPosition): void {
    this.pendingDeletePositionId.set(position.id);
  }

  cancelDeletePosition(): void {
    this.pendingDeletePositionId.set(null);
  }

  confirmDeletePosition(position: CompanyPosition): void {
    const companyId = this.companyId();
    if (!companyId) return;
    this.store
      .deletePosition(companyId, position.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((deleted) => {
        if (deleted) this.pendingDeletePositionId.set(null);
      });
  }

  openCreateAssignment(): void {
    this.editingAssignment.set(null);
    this.creatingAssignment.set(true);
    const candidates = this.memberOptions().filter(
      (member) => member.userId !== this.currentUserId(),
    );
    const firstMember = candidates[0] ?? this.memberOptions()[0];
    const businessId = this.activeBusinessId() || '';
    const firstRole = this.rolesForBusiness(businessId).find((role) => role.active);
    this.assignmentForm.reset({
      userId: firstMember?.userId ?? '',
      roleId: firstRole?.id ?? '',
      storeId: '',
      positionId: '',
      businessId,
    });
    this.store.clearSaveError();
  }

  openEditAssignment(assignment: CompanyAssignment): void {
    if (this.isAssignmentProtected(assignment) || assignment.status === 'finalizada') return;
    this.creatingAssignment.set(false);
    this.editingAssignment.set(assignment);
    this.assignmentForm.reset({
      userId: assignment.userId,
      roleId: assignment.roleId,
      storeId: assignment.storeId ?? '',
      positionId: assignment.positionId ?? '',
      businessId: assignment.businessId ?? '',
    });
    this.store.clearSaveError();
  }

  closeAssignment(): void {
    if (this.saving()) return;
    this.creatingAssignment.set(false);
    this.editingAssignment.set(null);
    this.store.clearSaveError();
  }

  submitAssignment(): void {
    const companyId = this.companyId();
    const editing = this.editingAssignment();
    const creating = this.creatingAssignment();
    if (!companyId || (!editing && !creating) || this.assignmentForm.invalid || this.saving()) {
      this.assignmentForm.markAllAsTouched();
      return;
    }
    const { userId, roleId, storeId, positionId, businessId } = this.assignmentForm.getRawValue();
    if (!storeId && !positionId) {
      this.notifications.showError('Elige una tienda o un puesto para la asignación.');
      return;
    }
    if (creating) {
      if (!userId) {
        this.notifications.showError('Selecciona una persona del equipo.');
        return;
      }
      this.store
        .createAssignment(companyId, {
          userId,
          roleId,
          storeId: storeId || null,
          positionId: positionId || null,
          businessId: businessId || null,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          if (created) {
            this.creatingAssignment.set(false);
            this.editingAssignment.set(null);
          }
        });
      return;
    }
    if (!editing) return;
    this.store
      .updateAssignment(companyId, editing.id, {
        roleId,
        storeId: storeId || null,
        positionId: positionId || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) this.editingAssignment.set(null);
      });
  }

  toggleAssignmentStatus(assignment: CompanyAssignment): void {
    if (
      this.isAssignmentProtected(assignment) ||
      assignment.status === 'finalizada' ||
      this.saving()
    ) {
      return;
    }
    const companyId = this.companyId();
    if (!companyId) return;
    const status = assignment.status === 'suspendida' ? 'activa' : 'suspendida';
    this.store
      .setAssignmentStatus(companyId, assignment.id, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  openTransfer(assignment: CompanyAssignment): void {
    if (!assignment.businessId || this.businessOptions().length < 2 || this.saving()) return;
    const destination =
      this.businessOptions().find((business) => business.id !== assignment.businessId)?.id ?? '';
    this.transferringAssignment.set(assignment);
    this.transferForm.reset({
      businessId: destination,
      roleId: assignment.roleId,
      storeId: assignment.storeId ?? '',
      positionId: assignment.positionId ?? '',
    });
    this.onTransferBusinessChange();
    this.store.clearSaveError();
  }

  closeTransfer(): void {
    if (this.saving()) return;
    this.transferringAssignment.set(null);
    this.store.clearSaveError();
  }

  submitTransfer(): void {
    const companyId = this.companyId();
    const assignment = this.transferringAssignment();
    if (!companyId || !assignment || this.transferForm.invalid || this.saving()) {
      this.transferForm.markAllAsTouched();
      return;
    }
    const { businessId, roleId, storeId, positionId } = this.transferForm.getRawValue();
    if (!assignment.businessId) return;
    this.store
      .transferAssignment(companyId, assignment.userId, {
        originBusinessId: assignment.businessId,
        destinationBusinessId: businessId,
        roleId,
        storeId: storeId || null,
        positionId: positionId || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((transferred) => {
        if (transferred) this.transferringAssignment.set(null);
      });
  }

  requestRemoveAssignment(assignment: CompanyAssignment): void {
    if (this.isAssignmentProtected(assignment)) return;
    this.pendingRemoveAssignmentId.set(assignment.id);
  }

  cancelRemoveAssignment(): void {
    this.pendingRemoveAssignmentId.set(null);
  }

  confirmRemoveAssignment(assignment: CompanyAssignment): void {
    const companyId = this.companyId();
    if (!companyId || this.isAssignmentProtected(assignment)) return;
    this.store
      .deleteAssignment(companyId, assignment.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((deleted) => {
        if (deleted) this.pendingRemoveAssignmentId.set(null);
      });
  }

  /** Los roles que gestionan ofertas necesitan una tienda asignada. */
  roleRequiresStore(roleId: string): boolean {
    const role = this.roles().find((item) => item.id === roleId);
    return !!role?.permissions?.includes('tiendas.ofertas.gestionar');
  }

  private defaultStoreForRole(roleId: string, businessId?: string | null): string {
    if (!this.roleRequiresStore(roleId)) return '';
    const stores = this.storesForBusiness(businessId);
    return stores.length === 1 ? stores[0].id : '';
  }

  onInvitationRoleChange(): void {
    this.storeRequiredError.set(false);
    const roleId = this.invitationForm.controls.roleId.value;
    if (!this.invitationForm.controls.storeId.value) {
      const storeId = this.defaultStoreForRole(
        roleId,
        this.invitationForm.controls.businessId.value,
      );
      if (storeId) this.invitationForm.controls.storeId.setValue(storeId);
    }
  }

  openInvitation(): void {
    this.editingInvitation.set(null);
    this.storeRequiredError.set(false);
    this.invitationForm.controls.businessId.enable();
    const businessId = this.activeBusinessId() || '';
    const firstActiveRole = this.rolesForBusiness(businessId).find((role) => role.active);
    const roleId = firstActiveRole?.id ?? '';
    this.invitationForm.reset({
      channel: 'email',
      email: '',
      whatsappPhone: '',
      name: '',
      type: 'invitacion',
      roleId,
      storeId: this.defaultStoreForRole(roleId, businessId),
      positionId: '',
      businessId,
    });
    this.invitationChannel.set('email');
    this.syncWhatsappPhoneValidator();
    this.lastInvitationChannel.set('email');
    this.lastInvitationPhone.set('');
    this.store.clearSaveError();
    this.store.clearLastInvitation();
    this.creatingInvitation.set(true);
  }

  editInvitation(invitation: CompanyInvitation): void {
    if (invitation.status !== 'pendiente') return;
    this.editingInvitation.set(invitation);
    this.storeRequiredError.set(false);
    this.invitationForm.controls.businessId.enable();
    this.invitationForm.reset({
      channel: 'email',
      email: invitation.email,
      whatsappPhone: '',
      name: invitation.name,
      type: invitation.type === 'contratacion' ? 'contratacion' : 'invitacion',
      roleId: invitation.roleId,
      storeId: invitation.storeId ?? '',
      positionId: invitation.positionId ?? '',
      businessId: invitation.businessId ?? '',
    });
    this.invitationForm.controls.businessId.disable();
    this.invitationChannel.set('email');
    this.syncWhatsappPhoneValidator();
    this.store.clearSaveError();
    this.creatingInvitation.set(true);
  }

  onChannelChange(): void {
    const channel: InvitationChannel =
      this.invitationForm.controls.channel.value === 'whatsapp' ? 'whatsapp' : 'email';
    this.invitationChannel.set(channel);
    this.syncWhatsappPhoneValidator();
  }

  closeInvitation(): void {
    if (this.saving()) return;
    this.storeRequiredError.set(false);
    this.creatingInvitation.set(false);
    this.editingInvitation.set(null);
    this.store.clearSaveError();
  }

  submitInvitation(): void {
    const companyId = this.companyId();
    const editing = this.editingInvitation();
    const {
      channel: channelRaw,
      email,
      whatsappPhone,
      name,
      type,
      roleId,
      storeId,
      positionId,
      businessId,
    } = this.invitationForm.getRawValue();
    const channel: InvitationChannel = channelRaw === 'whatsapp' ? 'whatsapp' : 'email';
    if (this.invitationChannel() !== channel) {
      this.invitationChannel.set(channel);
      this.syncWhatsappPhoneValidator();
    }
    if (!companyId || this.invitationForm.invalid || this.saving()) {
      this.invitationForm.markAllAsTouched();
      return;
    }
    if (this.roleRequiresStore(roleId) && !storeId) {
      this.storeRequiredError.set(true);
      this.notifications.showError('Selecciona una tienda para este rol.');
      return;
    }
    this.storeRequiredError.set(false);
    const normalizedName = name.trim();
    const normalizedType: 'invitacion' | 'contratacion' =
      type === 'contratacion' ? 'contratacion' : 'invitacion';
    if (editing) {
      this.store
        .updateInvitation(companyId, editing.id, {
          name: normalizedName || null,
          type: normalizedType,
          roleId,
          storeId: storeId || null,
          positionId: positionId || null,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((invitation) => {
          if (!invitation) return;
          this.creatingInvitation.set(false);
          this.editingInvitation.set(null);
        });
      return;
    }
    this.store
      .createInvitation(companyId, {
        email,
        ...(normalizedName ? { name: normalizedName } : {}),
        type: normalizedType,
        roleId,
        storeId: storeId || null,
        positionId: positionId || null,
        businessId: businessId || null,
        channel,
        ...(channel === 'whatsapp' ? { whatsappPhone: whatsappPhone.trim() } : {}),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((invitation) => {
        if (!invitation) return;
        this.lastInvitationChannel.set(channel);
        this.lastInvitationPhone.set(channel === 'whatsapp' ? whatsappPhone.trim() : '');
        this.creatingInvitation.set(false);
      });
  }

  resendInvitation(invitation: CompanyInvitation): void {
    const companyId = this.companyId();
    if (!companyId || this.saving()) return;
    this.store
      .resendInvitation(companyId, invitation.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((resent) => {
        if (!resent) return;
        this.lastInvitationChannel.set(resent.channel ?? 'email');
        this.lastInvitationPhone.set(resent.whatsappPhone ?? '');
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

  requestDeleteInvitation(invitation: CompanyInvitation): void {
    this.pendingDeleteInvitationId.set(invitation.id);
  }

  cancelDeleteInvitation(): void {
    this.pendingDeleteInvitationId.set(null);
  }

  confirmDeleteInvitation(invitation: CompanyInvitation): void {
    const companyId = this.companyId();
    if (!companyId) return;
    this.store
      .deleteInvitation(companyId, invitation.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((deleted) => {
        if (deleted) this.pendingDeleteInvitationId.set(null);
      });
  }

  createStoreInvitation(): void {
    const companyId = this.companyId();
    if (!companyId || this.saving()) return;
    this.store
      .createStoreInvitation(companyId, this.activeBusinessId() || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  revokeStoreInvitation(): void {
    const companyId = this.companyId();
    if (!companyId || this.saving()) return;
    this.store
      .revokeStoreInvitation(companyId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  async copyInvitationUrl(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.notifications.showSuccess('Enlace copiado al portapapeles.');
    } catch {
      this.notifications.showError('No se pudo copiar el enlace.');
    }
  }

  onTeamQuery(event: Event): void {
    this.teamQuery.set((event.target as HTMLInputElement).value ?? '');
  }

  toggleHistory(): void {
    this.showHistory.update((value) => !value);
  }

  onInvitationQuery(event: Event): void {
    this.invitationQuery.set((event.target as HTMLInputElement).value ?? '');
  }

  onInvitationStatusChange(event: Event): void {
    this.invitationStatusFilter.set((event.target as HTMLSelectElement).value || 'todas');
  }

  invalid(
    form: 'role' | 'position' | 'invitation' | 'assignment' | 'transfer',
    field: string,
  ): boolean {
    const control =
      form === 'role'
        ? this.roleForm.get(field)
        : form === 'position'
          ? this.positionForm.get(field)
          : form === 'transfer'
            ? this.transferForm.get(field)
            : form === 'assignment'
              ? this.assignmentForm.get(field)
              : this.invitationForm.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  private parseMetadata(raw: string): Record<string, unknown> | null | undefined {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined;
      return parsed as Record<string, unknown>;
    } catch {
      return undefined;
    }
  }

  private setRolePermissions(codes: readonly string[]): void {
    const enabled = new Set(codes);
    this.permissionRows.forEach((row) => row.control.setValue(enabled.has(row.code)));
  }

  private applyPermissionCatalog(permissions: PersonalPermission[]): void {
    const group = this.roleForm.controls.permissions;
    for (const permission of permissions) {
      const existing = this.permissionRows.find((row) => row.code === permission.code);
      if (existing) {
        existing.module = permission.module;
        existing.label = permission.label;
        existing.description = permission.description;
        continue;
      }
      const control = this.fb.nonNullable.control(false);
      group.addControl(`permiso_${this.permissionRows.length}`, control);
      this.permissionRows.push({ ...permission, control });
    }
    this.permissionVersion.update((version) => version + 1);
  }

  private applyPermissionCatalogFromStore(): void {
    const permissions =
      typeof this.store.permissions === 'function' ? this.store.permissions() : [];
    if (permissions.length > 0) this.applyPermissionCatalog(permissions);
  }

  private syncWhatsappPhoneValidator(): void {
    const control = this.invitationForm.controls.whatsappPhone;
    control.setValidators(
      this.invitationChannel() === 'whatsapp' ? [Validators.required, whatsappPhoneValidator] : [],
    );
    control.updateValueAndValidity({ emitEvent: false });
  }

  private formatExpiry(raw: string): string {
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return 'la fecha indicada';
    return new Intl.DateTimeFormat('es-NI', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }

  private initialTab(): PersonalTab {
    const requested = this.route.snapshot.queryParamMap.get('tab') as PersonalTab | null;
    return requested && TAB_IDS.has(requested) ? requested : 'equipo';
  }
}
