import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { IncorporationStore } from '../../state/incorporation/incorporation.store';

/**
 * Aceptación pública de una incorporación de personal (`/incorporacion/:token`).
 * El backend valida el token, crea la cuenta, la asignación y devuelve la sesión.
 */
@Component({
  selector: 'app-incorporation',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, RouterLink, SkeletonLoaderComponent],
  templateUrl: './incorporation.component.html',
})
export default class IncorporationComponent {
  readonly store = inject(IncorporationStore);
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

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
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

  goHome(): void {
    void this.router.navigateByUrl('/app');
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && (control.dirty || control.touched);
  }
}
