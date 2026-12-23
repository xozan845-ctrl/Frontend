import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import {
  ProductStore,
  STORE_FONT_FAMILIES,
  STORE_THEME_CSS_VARS,
  isExternalStoreUrl,
  isSafeStoreUrl,
} from '@domains/storefront/public-api';
import { BrandingService } from '@core/services/branding/branding.service';
import { SeoService } from '@core/services/seo/seo.service';
import { MediaBackgroundComponent } from '@shared/ui/media-background/media-background.component';

/**
 * Shell del storefront público `/tienda/:storeId`: aplica la plantilla, tema,
 * fondo, anuncio, branding y SEO base de la tienda activa.
 */
@Component({
  selector: 'app-storefront-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, MediaBackgroundComponent],
  templateUrl: './storefront-shell.component.html',
  styleUrl: './storefront-shell.component.css',
})
export default class StorefrontShellComponent {
  readonly productStore = inject(ProductStore);
  private readonly doc = inject(DOCUMENT);
  private readonly branding = inject(BrandingService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly darkQuery =
    this.doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
  private readonly prefersDark = signal(this.darkQuery?.matches ?? false);
  private previousDark: boolean | null = null;

  readonly announcementVm = computed(() => {
    const text = this.productStore.announcement();
    if (!text) return null;
    const link = this.productStore.announcementLink().trim();
    const safe = isSafeStoreUrl(link);
    return {
      text,
      link: safe ? link : '',
      external: safe && isExternalStoreUrl(link),
    };
  });

  private readonly listenColorScheme = this.watchColorScheme();

  private readonly applyStorefrontTheme = effect(() => {
    const store = this.productStore.store();
    if (!store) return;
    const root = this.doc.documentElement;
    const theme = this.productStore.theme();
    root.style.setProperty('--tienda-color-primario', theme.colorPrimario);
    root.style.setProperty('--tienda-color-secundario', theme.colorSecundario);
    root.style.setProperty('--tienda-color-acento', theme.colorAcento);
    root.style.setProperty('--tienda-color-fondo', theme.colorFondo);
    root.style.setProperty('--tienda-color-texto', theme.colorTexto);
    root.style.setProperty('--tienda-fuente', STORE_FONT_FAMILIES[theme.fuente]);
    root.style.setProperty('--tienda-radio-bordes', `${theme.radioBordes}px`);
    root.style.setProperty('--tienda-modo', theme.modo);
    root.dataset['storefrontPlantilla'] = this.productStore.template();
    root.dataset['storefrontMode'] = theme.modo;

    const hasThemeOverride = Boolean(
      store.personalizationOrigin?.tema && store.personalizationOrigin.tema !== 'defecto',
    );
    if (hasThemeOverride) {
      if (this.previousDark === null) {
        this.previousDark = root.classList.contains('dark');
      }
      const dark = theme.modo === 'oscuro' || (theme.modo === 'auto' && this.prefersDark());
      root.classList.toggle('dark', dark);
    } else if (this.previousDark !== null) {
      root.classList.toggle('dark', this.previousDark);
      this.previousDark = null;
    }
  });

  private readonly syncBranding = effect(() => {
    const store = this.productStore.store();
    this.branding.setLogo(store?.logoUrl ?? null);
  });

  private readonly syncBaseSeo = effect(() => {
    const store = this.productStore.store();
    if (!store) return;
    this.seo.setPage(
      store.seoTitle?.trim() || store.name,
      store.seoDescription?.trim() || store.description,
      undefined,
      store.seoImageUrl ?? undefined,
      store.name,
    );
  });

  private readonly cleanup = this.destroyRef.onDestroy(() => {
    const root = this.doc.documentElement;
    for (const property of STORE_THEME_CSS_VARS) root.style.removeProperty(property);
    delete root.dataset['storefrontPlantilla'];
    delete root.dataset['storefrontMode'];
    if (this.previousDark !== null) root.classList.toggle('dark', this.previousDark);
    this.branding.reset();
    this.seo.reset();
  });

  private watchColorScheme(): void {
    const query = this.darkQuery;
    if (!query) return;
    const onChange = (event: MediaQueryListEvent) => this.prefersDark.set(event.matches);
    query.addEventListener?.('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener?.('change', onChange));
  }
}
