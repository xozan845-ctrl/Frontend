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
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import { AuthStore } from '../../../auth/public-api';
import CompanyVendorsComponent from '../company-vendors/company-vendors.component';
import {
  PERSONAL_PERMISSION_MODULES,
  PERSONAL_PERMISSIONS,
} from '../../constants/personal-permissions.constants';
import type {
  CompanyInvitation,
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
  readonly invitationChannel = signal<InvitationChannel>('email');
  readonly lastInvitationChannel = signal<InvitationChannel>('email');
  readonly lastInvitationPhone = signal('');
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
    channel: ['email' as InvitationChannel, Validators.required],
    email: ['', [Validators.required, Validators.email]],
    whatsappPhone: [''],
    name: ['', [Validators.maxLength(120)]],
    type: ['invitacion', Validators.required],
    roleId: ['', Validators.required],
    storeId: [''],
    positionId: [''],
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
      channel: 'email',
      email: '',
      whatsappPhone: '',
      name: '',
      type: 'invitacion',
      roleId: this.roles()[0]?.id ?? '',
      storeId: '',
      positionId: '',
    });
    this.invitationChannel.set('email');
    this.syncWhatsappPhoneValidator();
    this.lastInvitationChannel.set('email');
    this.lastInvitationPhone.set('');
    this.store.clearSaveError();
    this.store.clearLastInvitation();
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
    this.store.clearSaveError();
  }

  submitInvitation(): void {
    const companyId = this.companyId();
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
    this.store
      .createInvitation(companyId, {
        email,
        ...(name.trim() ? { name: name.trim() } : {}),
        type: type === 'contratacion' ? 'contratacion' : 'invitacion',
        roleId,
        storeId: storeId || null,
        positionId: positionId || null,
        businessId: this.activeBusinessId() || null,
        channel,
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
