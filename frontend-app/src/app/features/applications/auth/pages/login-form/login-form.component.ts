import { NgOptimizedImage } from '@angular/common';
import { Component, inject, effect, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStore } from '@domains/session/public-api';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { MediaBackgroundComponent } from '@shared/ui/media-background/media-background.component';
import { QUANTUM_ACCESS_BACKGROUND } from '@shared/ui/media-background/quantum-access-background.config';

@Component({
  selector: 'app-login-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, NgOptimizedImage, MediaBackgroundComponent],
  templateUrl: './login-form.component.html',
  styleUrl: './login-form.component.css',
})
export class LoginFormComponent {
  readonly accessBackground = QUANTUM_ACCESS_BACKGROUND;
  private readonly fb = inject(FormBuilder);
  readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly seoService = injectSeoPage(
    'Iniciar sesión',
    'Accede a tu cuenta de Quantum Store.',
  );

  /** Origen pedido por el guard (p. ej. `/app/tienda/inicio`). */
  private readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '';
  /** Intención de vendedor (ADR-22): la llegada viene del panel de vendedor. */
  readonly isVendorIntent = /^(?:\/vendedor|\/app\/tienda)(\/|$)/.test(this.returnUrl);
  /** Parámetros del alta: conservan el origen y piden la cuenta de vendedor. */
  readonly registerQueryParams: Record<string, string> = this.isVendorIntent
    ? { returnUrl: this.returnUrl, rol: 'seller' }
    : {};

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  showPassword = signal(false);

  /** Redirige al usuario autenticado (a `returnUrl` o al origen multi-tienda). */
  private readonly redirectWhenAuthenticated = effect(() => {
    if (this.authStore.isAuthenticated()) {
      this.redirectAfterAuth();
    }
  });

  /** Vuelve a la ruta protegida de origen (`returnUrl`) o a la entrada raíz. */
  private redirectAfterAuth(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const safeUrl = returnUrl && returnUrl.startsWith('/') ? returnUrl : '/';
    this.router.navigateByUrl(safeUrl);
  }

  onSubmit() {
    if (this.loginForm.valid) {
      const { email, password } = this.loginForm.value;
      if (email && password) {
        this.authStore.login({ email, password });
      }
    }
  }
}
export default LoginFormComponent;
