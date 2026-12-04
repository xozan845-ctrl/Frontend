import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { RuntimeConfigService } from './core/config/runtime-config.service';
import { authInterceptor } from './features/applications/auth/interceptors/auth/auth.interceptor';
import { aiScraperAuthInterceptor } from './features/applications/ai-scraper/interceptors/ai-scraper-auth/ai-scraper-auth.interceptor';
import { PRODUCT_REPOSITORY } from './features/domains/storefront/public-api';
import { ProductService } from './features/domains/storefront/public-api';
import { ORDER_REPOSITORY } from './features/applications/cart/repositories/order.repository';
import { OrderService } from './features/applications/cart/services/order/order.service';
import { AUTH_REPOSITORY, AuthService } from './features/domains/session/public-api';
import { CART_REPOSITORY } from './features/domains/storefront/public-api';
import { CartService } from './features/domains/storefront/public-api';
import {
  CAPABILITY_MANIFEST_REPOSITORY,
  CapabilityManifestService,
  VERTICAL_PACK_REPOSITORY,
  VerticalPackService,
} from './features/domains/capabilities/public-api';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor, aiScraperAuthInterceptor])),
    // Configuración de despliegue en runtime (`/config.json`) antes de crear
    // los servicios que leen `environment` (R-AR-11, R-CD-4).
    provideAppInitializer(() => inject(RuntimeConfigService).load()),
    // Inversión de Dependencias (DIP - Clean Architecture):
    // El dominio y la capa de aplicación dependen de interfaces abstractas.
    // Aquí se conectan a sus implementaciones de infraestructura (HTTP/Mocks).
    { provide: PRODUCT_REPOSITORY, useClass: ProductService },
    { provide: ORDER_REPOSITORY, useClass: OrderService },
    { provide: AUTH_REPOSITORY, useClass: AuthService },
    { provide: CART_REPOSITORY, useClass: CartService },
    { provide: CAPABILITY_MANIFEST_REPOSITORY, useClass: CapabilityManifestService },
    { provide: VERTICAL_PACK_REPOSITORY, useClass: VerticalPackService },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
