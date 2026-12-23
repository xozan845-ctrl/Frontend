import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BrandingService } from '@core/services/branding/branding.service';
import { SeoService } from '@core/services/seo/seo.service';
import {
  EMPTY_MEDIA_BACKGROUND,
  type MediaBackgroundConfig,
} from '@core/models/media-background.model';
import {
  DEFAULT_STORE_THEME,
  ProductStore,
  type Store,
  type StoreTemplate,
  type StoreTheme,
} from '@domains/storefront/public-api';
import StorefrontShellComponent from './storefront-shell.component';

const background: MediaBackgroundConfig = {
  ...EMPTY_MEDIA_BACKGROUND,
  objectId: 'fondo-1',
  mediaType: 'imagen',
  url: 'https://cdn.test/fondo.jpg',
  active: true,
};

const store: Store = {
  id: 'tienda-1',
  vendorId: 'v-1',
  name: 'Tienda Demo',
  description: 'Descripción',
  seoTitle: 'SEO Tienda',
  seoDescription: 'Descripción SEO',
  seoImageUrl: 'https://cdn.test/seo.jpg',
  logoUrl: 'https://cdn.test/logo.png',
  personalizationOrigin: { plantilla: 'defecto', tema: 'defecto' },
};

describe('StorefrontShellComponent', () => {
  const storeSignal = signal<Store | null>(store);
  const themeSignal = signal<StoreTheme>({ ...DEFAULT_STORE_THEME, colorAcento: '#123456' });
  const templateSignal = signal<StoreTemplate>('boutique');
  const backgroundSignal = signal<MediaBackgroundConfig | null>(null);
  const backgroundMobileSignal = signal<MediaBackgroundConfig | null>(null);
  const announcementSignal = signal('');
  const announcementLinkSignal = signal('');
  const productStore = {
    store: storeSignal.asReadonly(),
    theme: themeSignal.asReadonly(),
    template: templateSignal.asReadonly(),
    background: backgroundSignal.asReadonly(),
    backgroundMobile: backgroundMobileSignal.asReadonly(),
    announcement: announcementSignal.asReadonly(),
    announcementLink: announcementLinkSignal.asReadonly(),
  };
  const branding = { setLogo: vi.fn(), reset: vi.fn() };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [StorefrontShellComponent],
      providers: [
        provideRouter([]),
        { provide: ProductStore, useValue: productStore },
        { provide: BrandingService, useValue: branding },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(StorefrontShellComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    storeSignal.set(store);
    themeSignal.set({ ...DEFAULT_STORE_THEME, colorAcento: '#123456' });
    templateSignal.set('boutique');
    backgroundSignal.set(null);
    backgroundMobileSignal.set(null);
    announcementSignal.set('');
    announcementLinkSignal.set('');
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('style');
    delete document.documentElement.dataset['storefrontPlantilla'];
    delete document.documentElement.dataset['storefrontMode'];
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    document.documentElement.classList.remove('dark');
  });

  it('debe aplicar variables CSS, plantilla, modo oscuro, branding y SEO base', async () => {
    storeSignal.set({
      ...store,
      personalizationOrigin: { plantilla: 'tienda', tema: 'tienda' },
    });
    themeSignal.set({ ...DEFAULT_STORE_THEME, colorAcento: '#123456', modo: 'oscuro' });
    await setup();
    const root = document.documentElement;

    expect(root.style.getPropertyValue('--tienda-color-acento')).toBe('#123456');
    expect(root.style.getPropertyValue('--tienda-radio-bordes')).toBe('12px');
    expect(root.dataset['storefrontPlantilla']).toBe('boutique');
    expect(root.dataset['storefrontMode']).toBe('oscuro');
    expect(root.classList.contains('dark')).toBe(true);
    expect(branding.setLogo).toHaveBeenCalledWith('https://cdn.test/logo.png');
    expect(seo.setPage).toHaveBeenCalledWith(
      'SEO Tienda',
      'Descripción SEO',
      undefined,
      'https://cdn.test/seo.jpg',
      'Tienda Demo',
    );
  });

  it('debe pintar el anuncio con enlace externo seguro', async () => {
    announcementSignal.set('Envío gratis');
    announcementLinkSignal.set('https://example.com/promo');
    const fixture = await setup();
    const announcement = fixture.nativeElement.querySelector(
      '[data-testid="storefront-announcement"] a',
    ) as HTMLAnchorElement;

    expect(announcement).not.toBeNull();
    expect(announcement.textContent).toContain('Envío gratis');
    expect(announcement.getAttribute('href')).toBe('https://example.com/promo');
    expect(announcement.getAttribute('target')).toBe('_blank');
    expect(announcement.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('debe ignorar enlaces de anuncio inseguros', async () => {
    announcementSignal.set('Promo');
    announcementLinkSignal.set('javascript:alert(1)');
    const fixture = await setup();
    const container = fixture.nativeElement.querySelector(
      '[data-testid="storefront-announcement"]',
    );

    expect(container.querySelector('a')).toBeNull();
    expect(container.textContent).toContain('Promo');
  });

  it('debe renderizar los fondos de escritorio y móvil cuando existen', async () => {
    backgroundSignal.set(background);
    backgroundMobileSignal.set({ ...background, objectId: 'movil-1' });
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="storefront-background-image"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="storefront-background-mobile-image"]'),
    ).not.toBeNull();
  });

  it('debe respetar la preferencia oscura del usuario cuando el tema es heredado', async () => {
    document.documentElement.classList.add('dark');
    themeSignal.set({ ...DEFAULT_STORE_THEME, modo: 'claro' });
    await setup();

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('debe respetar la preferencia clara del usuario cuando el tema por defecto es oscuro resuelto', async () => {
    themeSignal.set({ ...DEFAULT_STORE_THEME, modo: 'oscuro' });
    await setup();

    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('debe aplicar el modo heredado cuando empresa o plataforma definen el tema', async () => {
    storeSignal.set({
      ...store,
      personalizationOrigin: { plantilla: 'empresa', tema: 'empresa' },
    });
    themeSignal.set({ ...DEFAULT_STORE_THEME, modo: 'oscuro' });
    await setup();

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('debe aplicar el modo heredado de plataforma con preferencia clara del usuario', async () => {
    storeSignal.set({
      ...store,
      personalizationOrigin: { plantilla: 'plataforma', tema: 'plataforma' },
    });
    themeSignal.set({ ...DEFAULT_STORE_THEME, modo: 'oscuro' });
    await setup();

    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('debe limpiar tema, datasets, brand y SEO al destruirse', async () => {
    storeSignal.set({
      ...store,
      personalizationOrigin: { plantilla: 'tienda', tema: 'tienda' },
    });
    themeSignal.set({ ...DEFAULT_STORE_THEME, modo: 'oscuro' });
    const fixture = await setup();
    fixture.destroy();
    const root = document.documentElement;
    expect(root.classList.contains('dark')).toBe(false);
    expect(root.style.getPropertyValue('--tienda-color-acento')).toBe('');
    expect(root.dataset['storefrontPlantilla']).toBeUndefined();
    expect(root.dataset['storefrontMode']).toBeUndefined();
    expect(branding.reset).toHaveBeenCalled();
    expect(seo.reset).toHaveBeenCalled();
  });
});
