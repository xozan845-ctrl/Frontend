import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SeoService } from '@core/services/seo/seo.service';
import { DEFAULT_STORE_THEME } from '@domains/storefront/public-api';
import { StoreSettingsStore } from '../../state/store-settings/store-settings.store';
import StoreSettingsComponent from './store-settings.component';

const PROFILE = {
  id: 't-1',
  name: 'Tienda Demo',
  slug: 'tienda-demo',
  description: 'Storefront',
  contactEmail: 'hola@tienda.test',
  contactPhone: '+505 8888 0000',
  address: 'Calle 1 #100',
  city: 'Managua',
  department: 'Managua',
  country: 'Nicaragua',
  latitude: 12.1364,
  longitude: -86.2514,
  about: 'Somos',
  announcement: 'Oferta',
  announcementLink: '/promo',
  announcementActive: true,
  sections: [
    { tipo: 'destacados' as const, visible: true, orden: 1 },
    { tipo: 'hero' as const, visible: true, orden: 0 },
  ],
  policies: { envio: 'Envío 24h', devolucion: '30 días', privacidad: 'Privacidad' },
  socials: [{ red: 'instagram' as const, url: 'https://instagram.com/tienda' }],
  template: 'boutique' as const,
  theme: { ...DEFAULT_STORE_THEME, radioBordes: 16 },
  personalizationOrigin: { plantilla: 'tienda' as const, tema: 'empresa' as const },
  heroTitle: 'Hero',
  heroSubtitle: 'Sub',
  heroCtaText: 'Ver',
  heroCtaUrl: '/tienda/t-1/shop',
  seoTitle: 'SEO',
  seoDescription: 'Desc',
  seoImageObjectId: null,
  seoImageUrl: null,
};

describe('StoreSettingsComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const profile = signal(PROFILE);
  const store = {
    profile,
    loading: signal(false),
    saving: signal(false),
    uploadingSeoImage: signal(false),
    error: signal<string | null>(null),
    load: vi.fn(() => Promise.resolve()),
    saveSlug: vi.fn(() => Promise.resolve(true)),
    saveData: vi.fn(() => Promise.resolve(true)),
    saveContent: vi.fn(() => Promise.resolve(true)),
    savePersonalization: vi.fn(() => Promise.resolve(true)),
    uploadSeoImage: vi.fn(() => Promise.resolve('obj-9')),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [StoreSettingsComponent],
      providers: [
        provideRouter([]),
        { provide: SeoService, useValue: seo },
        { provide: StoreSettingsStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(StoreSettingsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    profile.set(PROFILE);
    TestBed.resetTestingModule();
  });

  it('debe mostrar el perfil, slug, contenido y personalización', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="store-settings-page"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="store-settings-data"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="store-settings-slug"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="store-settings-personalization"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="store-settings-origin"]')?.textContent).toContain(
      'Heredado de empresa',
    );
    expect(
      host.querySelector('[data-testid="store-settings-public-link"]')?.getAttribute('href'),
    ).toBe('/tienda/t-1');
  });

  it('debe guardar slug', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="store-settings-save-slug"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(store.saveSlug).toHaveBeenCalledWith('tienda-demo');
  });

  it('debe guardar los datos comerciales y de contacto con trim y coordenadas', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="store-settings-name"]') as HTMLInputElement).value =
      '  Tienda Renovada  ';
    (host.querySelector('[data-testid="store-settings-name"]') as HTMLInputElement).dispatchEvent(
      new Event('input'),
    );
    (
      host.querySelector('[data-testid="store-settings-description"]') as HTMLTextAreaElement
    ).value = '  Nueva descripción  ';
    (
      host.querySelector('[data-testid="store-settings-description"]') as HTMLTextAreaElement
    ).dispatchEvent(new Event('input'));
    (host.querySelector('[data-testid="store-settings-contact-email"]') as HTMLInputElement).value =
      '  nuevo@tienda.test  ';
    (
      host.querySelector('[data-testid="store-settings-contact-email"]') as HTMLInputElement
    ).dispatchEvent(new Event('input'));
    (host.querySelector('[data-testid="store-settings-contact-phone"]') as HTMLInputElement).value =
      '  +505 8888 9999  ';
    (
      host.querySelector('[data-testid="store-settings-contact-phone"]') as HTMLInputElement
    ).dispatchEvent(new Event('input'));
    (host.querySelector('[data-testid="store-settings-address"]') as HTMLInputElement).value =
      '  Calle 2  ';
    (
      host.querySelector('[data-testid="store-settings-address"]') as HTMLInputElement
    ).dispatchEvent(new Event('input'));
    (host.querySelector('[data-testid="store-settings-latitude"]') as HTMLInputElement).value =
      '12.5';
    (
      host.querySelector('[data-testid="store-settings-latitude"]') as HTMLInputElement
    ).dispatchEvent(new Event('input'));
    (host.querySelector('[data-testid="store-settings-save-data"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(store.saveData).toHaveBeenCalledWith({
      name: 'Tienda Renovada',
      description: 'Nueva descripción',
      contactEmail: 'nuevo@tienda.test',
      contactPhone: '+505 8888 9999',
      address: 'Calle 2',
      city: 'Managua',
      department: 'Managua',
      country: 'Nicaragua',
      latitude: 12.5,
      longitude: -86.2514,
    });
  });

  it('debe bloquear datos inválidos antes de guardar', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="store-settings-name"]') as HTMLInputElement).value = 'X';
    (host.querySelector('[data-testid="store-settings-name"]') as HTMLInputElement).dispatchEvent(
      new Event('input'),
    );
    (host.querySelector('[data-testid="store-settings-contact-email"]') as HTMLInputElement).value =
      'no-es-correo';
    (
      host.querySelector('[data-testid="store-settings-contact-email"]') as HTMLInputElement
    ).dispatchEvent(new Event('input'));
    (host.querySelector('[data-testid="store-settings-save-data"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(store.saveData).not.toHaveBeenCalled();
    expect(
      host.querySelector('[data-testid="store-settings-contact-email"]')?.parentElement
        ?.textContent,
    ).toContain('Introduce un correo válido');
  });

  it('debe guardar contenido completo con políticas, redes y secciones', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="store-settings-about"]') as HTMLTextAreaElement).value =
      '  Nueva historia  ';
    (
      host.querySelector('[data-testid="store-settings-about"]') as HTMLTextAreaElement
    ).dispatchEvent(new Event('input'));
    (
      host.querySelector('[data-testid="store-settings-policy-envio"]') as HTMLTextAreaElement
    ).value = 'Envío express';
    (
      host.querySelector('[data-testid="store-settings-policy-envio"]') as HTMLTextAreaElement
    ).dispatchEvent(new Event('input'));
    (host.querySelector('[data-testid="store-settings-add-social"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (host.querySelector('[data-testid="store-settings-social-red-1"]') as HTMLSelectElement).value =
      'facebook';
    (
      host.querySelector('[data-testid="store-settings-social-red-1"]') as HTMLSelectElement
    ).dispatchEvent(new Event('change'));
    (host.querySelector('[data-testid="store-settings-social-url-1"]') as HTMLInputElement).value =
      'https://facebook.com/tienda';
    (
      host.querySelector('[data-testid="store-settings-social-url-1"]') as HTMLInputElement
    ).dispatchEvent(new Event('input'));
    (
      host.querySelector('[data-testid="store-settings-save-content"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(store.saveContent).toHaveBeenCalledWith({
      about: 'Nueva historia',
      announcement: 'Oferta',
      announcementLink: '/promo',
      announcementActive: true,
      policies: { envio: 'Envío express', devolucion: '30 días', privacidad: 'Privacidad' },
      socials: [
        { red: 'instagram', url: 'https://instagram.com/tienda' },
        { red: 'facebook', url: 'https://facebook.com/tienda' },
      ],
      sections: expect.arrayContaining([
        expect.objectContaining({ tipo: 'hero', visible: true }),
        expect.objectContaining({ tipo: 'destacados', visible: true }),
      ]),
    });
  });

  it('debe guardar personalización con los campos editados', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="store-settings-template"]') as HTMLSelectElement).value =
      'minimal';
    (
      host.querySelector('[data-testid="store-settings-template"]') as HTMLSelectElement
    ).dispatchEvent(new Event('change'));
    (host.querySelector('[data-testid="store-settings-hero-title"]') as HTMLInputElement).value =
      'Nuevo hero';
    (
      host.querySelector('[data-testid="store-settings-hero-title"]') as HTMLInputElement
    ).dispatchEvent(new Event('input'));
    (
      host.querySelector('[data-testid="store-settings-save-personalization"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(store.savePersonalization).toHaveBeenCalledWith(
      expect.objectContaining({
        template: 'minimal',
        heroTitle: 'Nuevo hero',
        seoImageObjectId: null,
        theme: null,
      }),
    );
  });

  it('debe enviar el tema editado cuando el usuario personaliza un token', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.personalizationForm.controls.theme.controls.colorPrimario.setValue('#112233');
    (
      fixture.nativeElement.querySelector(
        '[data-testid="store-settings-save-personalization"]',
      ) as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(store.savePersonalization).toHaveBeenCalledWith(
      expect.objectContaining({
        theme: expect.objectContaining({ colorPrimario: '#112233', radioBordes: 16 }),
      }),
    );
  });

  it('debe aplicar los preajustes de tema de la guía al formulario', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const host = fixture.nativeElement as HTMLElement;

    (
      host.querySelector(
        '[data-testid="store-settings-theme-preset-casa-lino"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(component.personalizationForm.controls.theme.controls.fuente.value).toBe('playfair');
    expect(component.personalizationForm.controls.theme.controls.colorAcento.value).toBe('#88422D');
    expect(component.personalizationForm.controls.template.value).toBe('boutique');
    expect(component.themeInherited()).toBe(false);

    (
      host.querySelector('[data-testid="store-settings-save-personalization"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();
    expect(store.savePersonalization).toHaveBeenCalledWith(
      expect.objectContaining({
        template: 'boutique',
        theme: expect.objectContaining({
          colorAcento: '#88422D',
          colorFondo: '#FAF8F3',
          fuente: 'playfair',
          radioBordes: 6,
        }),
      }),
    );
  });

  it('debe conservar las secciones heredadas si no se personalizan', async () => {
    profile.set({ ...PROFILE, sections: [] });
    const fixture = await setup();
    (
      fixture.nativeElement.querySelector(
        '[data-testid="store-settings-save-content"]',
      ) as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(store.saveContent).toHaveBeenCalledWith(expect.objectContaining({ sections: [] }));
  });

  it('debe enviar secciones explícitas cuando se edita su visibilidad', async () => {
    profile.set({ ...PROFILE, sections: [] });
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const checkbox = host.querySelector(
      '[data-testid="store-settings-section-visible-hero"]',
    ) as HTMLInputElement;
    checkbox.click();
    (
      host.querySelector('[data-testid="store-settings-save-content"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(store.saveContent).toHaveBeenCalledWith(
      expect.objectContaining({
        sections: expect.arrayContaining([
          expect.objectContaining({ tipo: 'hero', visible: false }),
          expect.objectContaining({ tipo: 'destacados', visible: true }),
        ]),
      }),
    );
    expect(
      (store.saveContent as unknown as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0]?.sections,
    ).toHaveLength(8);
  });

  it('debe enviar null al heredar el tema', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (
      host.querySelector('[data-testid="store-settings-inherit-theme"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(store.savePersonalization).toHaveBeenCalledWith(
      expect.objectContaining({ theme: null }),
    );
  });

  it('debe enviar secciones vacías al usar el orden de la plantilla', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (
      host.querySelector('[data-testid="store-settings-use-template"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(store.saveContent).toHaveBeenCalledWith(expect.objectContaining({ sections: [] }));
  });

  it('debe validar URLs inseguras antes de guardar', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (
      host.querySelector('[data-testid="store-settings-announcement-link"]') as HTMLInputElement
    ).value = 'javascript:alert(1)';
    (
      host.querySelector('[data-testid="store-settings-announcement-link"]') as HTMLInputElement
    ).dispatchEvent(new Event('input'));
    (
      host.querySelector('[data-testid="store-settings-save-content"]') as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(store.saveContent).not.toHaveBeenCalled();
  });

  it('debe subir y quitar la imagen SEO', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const file = new File(['x'], 'seo.png', { type: 'image/png' });

    await component.onSeoImageSelected(file);
    fixture.detectChanges();

    expect(store.uploadSeoImage).toHaveBeenCalledWith(file);
    expect(component.personalizationForm.controls.seoImageObjectId.value).toBe('obj-9');
    expect(component.seoImageUrl()).toContain('obj-9');

    component.removeSeoImage();
    expect(component.personalizationForm.controls.seoImageObjectId.value).toBe('');
    expect(component.seoImageUrl()).toBeNull();
  });

  it('debe reordenar secciones y gestionar redes', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const firstType = component.sections.at(0).controls.tipo.value;
    const secondType = component.sections.at(1).controls.tipo.value;

    component.moveSection(0, 1);
    expect(component.sections.at(0).controls.tipo.value).toBe(secondType);
    expect(component.sections.at(1).controls.tipo.value).toBe(firstType);

    const initial = component.socials.length;
    component.addSocial();
    expect(component.socials.length).toBe(initial + 1);
    component.removeSocial(0);
    expect(component.socials.length).toBe(initial);
  });
});
