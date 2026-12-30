import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { AuthStore } from '../../../auth/public-api';
import { IncorporationStore } from '../../state/incorporation/incorporation.store';

/**
 * Aceptación pública de una incorporación de personal (`/incorporacion/:token`).
 * El backend valida el token, crea la cuenta o reutiliza la sesión existente,
 * registra la asignación y devuelve la sesión.
 */
@Component({
  selector: 'app-incorporation',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './incorporation.component.html',
})
export default class IncorporationComponent {
  readonly store = inject(IncorporationStore);
  private readonly auth = inject(AuthStore);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly seoService = injectSeoPage(
    'Aceptar incorporación',
    'Acepta la invitación para unirte al equipo de una empresa.',
  );

  readonly token = signal(this.route.snapshot.paramMap.get('token') ?? '');
  readonly invitation = this.store.invitation;
  readonly loading = this.store.loading;
  readonly accepting = this.store.accepting;
  readonly accepted = this.store.accepted;
  readonly error = this.store.error;
  readonly authenticated = computed(() => this.auth.isAuthenticated());
  readonly loginReturnUrl = computed(() => `/incorporacion/${this.token()}`);

  readonly companyName = computed(() => this.invitation()?.companyName?.trim() || 'tu equipo');
  readonly companyInitial = computed(() => this.companyName().charAt(0).toUpperCase() || 'E');
  readonly invitationTypeLabel = computed(() =>
    this.invitation()?.type === 'contratacion' ? 'Contratación' : 'Invitación',
  );
  readonly expiresInLabel = computed(() => {
    const raw = this.invitation()?.expiresAt;
    if (!raw) return 'Sin vencimiento';
    const diff = new Date(raw).getTime() - Date.now();
    if (Number.isNaN(diff)) return 'Fecha por confirmar';
    if (diff <= 0) return 'Invitación vencida';
    const hours = Math.floor(diff / 3_600_000);
    if (hours < 24) return hours <= 1 ? 'Vence en menos de 1 hora' : `Vence en ${hours} horas`;
    const days = Math.ceil(diff / 86_400_000);
    return `Vence en ${days} ${days === 1 ? 'día' : 'días'}`;
  });

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
  });

  private readonly load = effect(() => {
    this.store.load(this.token()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  });

  submit(): void {
    if (this.form.invalid || this.accepting()) {
      this.form.markAllAsTouched();
      return;
    }
    const token = this.token();
    if (!token) return;
    const { name, password } = this.form.getRawValue();
    this.store
      .accept(token, { name, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  acceptExisting(): void {
    const token = this.token();
    if (!token || this.accepting()) return;
    this.store.acceptExisting(token).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  goHome(): void {
    void this.router.navigateByUrl('/app');
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}
