import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { AuthStore } from '../../../auth/public-api';
import { StoreInvitationStore } from '../../state/store-invitation/store-invitation.store';

/**
 * Aceptación pública de un enlace para crear tienda (`/crear-tienda/:token`):
 * valida el token, crea la cuenta (o usa la sesión actual) y registra la tienda
 * dentro de la empresa y negocio del enlace.
 */
@Component({
  selector: 'app-store-invitation',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SkeletonLoaderComponent],
  templateUrl: './store-invitation.component.html',
})
export default class StoreInvitationComponent {
  readonly store = inject(StoreInvitationStore);
  private readonly auth = inject(AuthStore);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly seoService = injectSeoPage(
    'Crear mi tienda',
    'Abre el enlace de tu negocio, crea tu cuenta y registra tu tienda.',
  );

  readonly token = signal(this.route.snapshot.paramMap.get('token') ?? '');
  readonly invitation = this.store.invitation;
  readonly loading = this.store.loading;
  readonly accepting = this.store.accepting;
  readonly accepted = this.store.accepted;
  readonly savingStore = this.store.savingStore;
  readonly createdStore = this.store.createdStore;
  readonly sessionRefreshed = this.store.sessionRefreshed;
  readonly error = this.store.error;
  readonly storeError = this.store.storeError;

  readonly authenticated = computed(() => this.auth.isAuthenticated());
  readonly hasStore = computed(() => !!this.auth.user()?.storeId);
  readonly loginReturnUrl = computed(() => `/crear-tienda/${this.token()}`);
  readonly companyInitial = computed(
    () => this.invitation()?.companyName?.trim().charAt(0).toUpperCase() || 'N',
  );
  readonly expiresInLabel = computed(() => {
    const raw = this.invitation()?.expiresAt;
    if (!raw) return 'Sin vencimiento';
    const diff = new Date(raw).getTime() - Date.now();
    if (Number.isNaN(diff)) return 'Fecha por confirmar';
    if (diff <= 0) return 'Enlace vencido';
    const hours = Math.floor(diff / 3_600_000);
    if (hours < 24) return hours <= 1 ? 'Vence en menos de 1 hora' : `Vence en ${hours} horas`;
    const days = Math.ceil(diff / 86_400_000);
    return `Vence en ${days} ${days === 1 ? 'día' : 'días'}`;
  });

  readonly accountForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
  });

  readonly storeForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(500)]],
  });

  private readonly load = effect(() => {
    this.store.load(this.token()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  });

  submitAccount(): void {
    if (this.accountForm.invalid || this.accepting()) {
      this.accountForm.markAllAsTouched();
      return;
    }
    const { name, email, password } = this.accountForm.getRawValue();
    this.store
      .accept(this.token(), { name, email, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  continueWithAccount(): void {
    if (!this.token() || this.accepting()) return;
    this.store.acceptExisting(this.token()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  submitStore(): void {
    if (this.storeForm.invalid || this.savingStore()) {
      this.storeForm.markAllAsTouched();
      return;
    }
    const { name, description } = this.storeForm.getRawValue();
    this.store
      .createStore({ name, description })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((created) => {
        if (created && this.sessionRefreshed()) {
          void this.router.navigateByUrl('/app/tienda/inicio');
        }
      });
  }

  goToWorkspace(): void {
    void this.router.navigateByUrl('/app/tienda/inicio');
  }

  invalid(form: 'account' | 'store', field: string): boolean {
    const control = form === 'account' ? this.accountForm.get(field) : this.storeForm.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}
