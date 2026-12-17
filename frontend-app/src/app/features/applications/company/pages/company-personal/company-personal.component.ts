import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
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
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import { AuthStore } from '../../../auth/public-api';
import {
  PERSONAL_PERMISSION_MODULES,
  PERSONAL_PERMISSIONS,
} from '../../constants/personal-permissions.constants';
import type {
  CompanyAssignment,
  CompanyInvitation,
  CompanyPosition,
  CompanyRole,
  InvitationChannel,
  PersonalTab,
} from '../../models/personal.model';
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

const WHATSAPP_PHONE_CHARS = /^\+?[0-9\s-]+$/;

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
 * Personal de la empresa (ADR-0021): equipo, roles, puestos, invitaciones y
 * participación sobre ventas. La autorización fina vive en identity-service;
 * esta página consume el store lazy de la ruta.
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
  readonly stores = this.portal.stores;

  readonly roles = this.store.roles;
  readonly positions = this.store.positions;
  readonly assignments = this.store.assignments;
  readonly activeAssignments = this.store.activeAssignments;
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
  readonly editingRole = signal<CompanyRole | null>(null);
  readonly editingPosition = signal<CompanyPosition | null>(null);
  readonly editingAssignment = signal<CompanyAssignment | null>(null);
  readonly editingInvitation = signal<CompanyInvitation | null>(null);
  readonly invitationChannel = signal<InvitationChannel>('email');
  readonly lastInvitationChannel = signal<InvitationChannel>('email');
  readonly lastInvitationPhone = signal('');
  readonly pendingRevoke = signal<string | null>(null);
  readonly pendingDeleteRoleId = signal<string | null>(null);
  readonly pendingDeletePositionId = signal<string | null>(null);
  readonly pendingRemoveAssignmentId = signal<string | null>(null);
  readonly pendingDeleteInvitationId = signal<string | null>(null);

  readonly permissionRows = PERSONAL_PERMISSIONS.map((permission) => ({
    ...permission,
    control: this.fb.nonNullable.control(false),
  }));
  readonly permissionModules = PERSONAL_PERMISSION_MODULES.map((module) => ({
    module,
    rows: this.permissionRows.filter((row) => row.module === module),
  }));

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
    permissions: this.fb.group(
      Object.fromEntries(this.permissionRows.map((row) => [row.code, row.control])),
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
    roleId: this.fb.nonNullable.control('', [Validators.required]),
    storeId: this.fb.nonNullable.control(''),
    positionId: this.fb.nonNullable.control(''),
    participationPercentage: this.fb.control<number | null>(null, [
      Validators.min(0),
      Validators.max(100),
    ]),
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
    participationPercentage: this.fb.control<number | null>(null, [
      Validators.min(0),
      Validators.max(100),
    ]),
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
      'Para aceptar, crea tu cuenta en este enlace seguro:',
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

  readonly whatsappShareUrl = computed(() => {
    const message = this.shareMessage();
    if (!message) return '';
    const phone = digitsOnly(this.lastInvitationPhone());
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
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

  isRoleProtected(role: CompanyRole): boolean {
    return role.code === 'empresario';
  }

  isAssignmentProtected(assignment: CompanyAssignment): boolean {
    return (
      assignment.userId === this.currentUserId() ||
      (assignment.roleCode === 'empresario' && assignment.businessId === null)
    );
  }

  openRole(): void {
    this.editingRole.set(null);
    this.roleForm.reset({ code: '', name: '', description: '' });
    this.setRolePermissions([]);
    this.store.clearSaveError();
    this.creatingRole.set(true);
  }

  editRole(role: CompanyRole): void {
    if (this.isRoleProtected(role)) return;
    this.editingRole.set(role);
    this.roleForm.reset({
      code: role.code,
      name: role.name,
      description: role.description,
    });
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
    const { code, name, description } = this.roleForm.getRawValue();
    const editing = this.editingRole();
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
          businessId: this.activeBusinessId() || null,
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
    this.positionForm.reset({ code: '', name: '', type: 'operativo', storeId: '' });
    this.store.clearSaveError();
    this.creatingPosition.set(true);
  }

  editPosition(position: CompanyPosition): void {
    this.editingPosition.set(position);
    this.positionForm.reset({
      code: position.code,
      name: position.name,
      type: position.type || 'operativo',
      storeId: position.storeId ?? '',
    });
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
    const { code, name, type, storeId } = this.positionForm.getRawValue();
    const editing = this.editingPosition();
    const request = editing
      ? this.store.updatePosition(companyId, editing.id, {
          code,
          name,
          type,
          storeId: storeId || null,
        })
      : this.store.createPosition(companyId, {
          code,
          name,
          type,
          storeId: storeId || null,
          businessId: this.activeBusinessId() || null,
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

  openEditAssignment(assignment: CompanyAssignment): void {
    if (this.isAssignmentProtected(assignment) || assignment.status === 'finalizada') return;
    this.editingAssignment.set(assignment);
    this.assignmentForm.reset({
      roleId: assignment.roleId,
      storeId: assignment.storeId ?? '',
      positionId: assignment.positionId ?? '',
      participationPercentage: assignment.participationPercentage,
    });
    this.store.clearSaveError();
  }

  closeAssignment(): void {
    if (this.saving()) return;
    this.editingAssignment.set(null);
    this.store.clearSaveError();
  }

  submitAssignment(): void {
    const companyId = this.companyId();
    const editing = this.editingAssignment();
    if (!companyId || !editing || this.assignmentForm.invalid || this.saving()) {
      this.assignmentForm.markAllAsTouched();
      return;
    }
    const parsed = this.parsePercentage(this.assignmentForm.controls.participationPercentage.value);
    if (parsed === undefined) {
      this.assignmentForm.controls.participationPercentage.markAsTouched();
      this.notifications.showError('La participación debe ser un número entero entre 0 y 100.');
      return;
    }
    const { roleId, storeId, positionId } = this.assignmentForm.getRawValue();
    this.store
      .updateAssignment(companyId, editing.id, {
        roleId,
        storeId: storeId || null,
        positionId: positionId || null,
        participationPercentage: parsed,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) this.editingAssignment.set(null);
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

  openInvitation(): void {
    this.editingInvitation.set(null);
    this.invitationForm.reset({
      channel: 'email',
      email: '',
      whatsappPhone: '',
      name: '',
      type: 'invitacion',
      roleId: this.roles()[0]?.id ?? '',
      storeId: '',
      positionId: '',
      participationPercentage: null,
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
    this.invitationForm.reset({
      channel: 'email',
      email: invitation.email,
      whatsappPhone: '',
      name: invitation.name,
      type: invitation.type === 'contratacion' ? 'contratacion' : 'invitacion',
      roleId: invitation.roleId,
      storeId: invitation.storeId ?? '',
      positionId: invitation.positionId ?? '',
      participationPercentage: invitation.participationPercentage,
    });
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
    const parsed = this.parsePercentage(this.invitationForm.controls.participationPercentage.value);
    if (parsed === undefined) {
      this.invitationForm.controls.participationPercentage.markAsTouched();
      this.notifications.showError('La participación debe ser un número entero entre 0 y 100.');
      return;
    }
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
          participationPercentage: parsed,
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
        businessId: this.activeBusinessId() || null,
        channel,
        ...(parsed !== null ? { participationPercentage: parsed } : {}),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((invitation) => {
        if (!invitation) return;
        this.lastInvitationChannel.set(channel);
        this.lastInvitationPhone.set(channel === 'whatsapp' ? whatsappPhone.trim() : '');
        this.creatingInvitation.set(false);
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

  async copyInvitationUrl(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.notifications.showSuccess('Enlace copiado al portapapeles.');
    } catch {
      this.notifications.showError('No se pudo copiar el enlace.');
    }
  }

  invalid(form: 'role' | 'position' | 'invitation' | 'assignment', field: string): boolean {
    const control =
      form === 'role'
        ? this.roleForm.get(field)
        : form === 'position'
          ? this.positionForm.get(field)
          : form === 'assignment'
            ? this.assignmentForm.get(field)
            : this.invitationForm.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  private parsePercentage(raw: number | string | null | undefined): number | null | undefined {
    if (raw === null || raw === undefined || `${raw}`.trim() === '') return null;
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) return undefined;
    return parsed;
  }

  private setRolePermissions(codes: readonly string[]): void {
    const enabled = new Set(codes);
    this.permissionRows.forEach((row) => row.control.setValue(enabled.has(row.code)));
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
