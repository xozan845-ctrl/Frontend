import { Component, effect, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStore } from '../../../auth/public-api';

const STORE_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

/**
 * Entrada del motor: la landing pública decide el recorrido y envía aquí con
 * `?tienda`, `?vertical`/`?pack` o `?intent`. Esta pantalla solo resuelve el
 * destino; no repite el selector comercial de la landing.
 */
@Component({
  selector: 'app-root-redirect',
  standalone: true,
  templateUrl: './root-redirect.component.html',
})
export default class RootRedirectComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authStore = inject(AuthStore);

  private readonly redirect = effect(() => {
    const query = this.route.snapshot.queryParamMap;
    const storeId = query.get('tienda')?.trim() ?? '';
    const vertical = query.get('vertical')?.trim().toLowerCase() ?? '';
    const pack = query.get('pack')?.trim().toLowerCase() ?? '';
    const intent = query.get('intent')?.trim().toLowerCase() ?? '';

    if (storeId && STORE_ID_PATTERN.test(storeId)) {
      void this.router.navigate(['/tienda', storeId, 'shop'], { replaceUrl: true });
      return;
    }

    if (intent === 'logistics') {
      void this.router.navigate(['/app/logistica/crear'], { replaceUrl: true });
      return;
    }

    if (vertical || intent === 'create') {
      void this.router.navigate(['/crear-empresa'], {
        queryParams: {
          ...(vertical ? { vertical } : {}),
          ...(pack ? { pack } : {}),
          ...(intent ? { intent } : {}),
        },
        replaceUrl: true,
      });
      return;
    }

    if (this.authStore.isAuthenticated()) {
      void this.router.navigate(['/app'], { replaceUrl: true });
      return;
    }

    void this.router.navigate(['/login'], { replaceUrl: true });
  });
}
