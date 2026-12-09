import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SeoService } from '@core/services/seo/seo.service';
import { StoreSettingsStore } from '../../state/store-settings/store-settings.store';
import StoreSettingsComponent from './store-settings.component';

describe('StoreSettingsComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const store = {
    profile: signal({
      id: 't-1',
      name: 'Tienda Demo',
      slug: 'tienda-demo',
      description: 'Storefront',
      about: 'Somos',
      announcement: 'Oferta',
      announcementLink: '/promo',
      announcementActive: true,
    }),
    loading: signal(false),
    saving: signal(false),
    error: signal<string | null>(null),
    load: vi.fn(() => Promise.resolve()),
    saveSlug: vi.fn(() => Promise.resolve(true)),
    saveContent: vi.fn(() => Promise.resolve(true)),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [StoreSettingsComponent],
      providers: [
        { provide: SeoService, useValue: seo },
        { provide: StoreSettingsStore, useValue: store },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(StoreSettingsComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe mostrar el perfil y guardar slug', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="store-settings-page"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="store-settings-slug"]')).not.toBeNull();

    (host.querySelector('[data-testid="store-settings-save-slug"]') as HTMLButtonElement).click();
    await Promise.resolve();

    expect(store.saveSlug).toHaveBeenCalledWith('tienda-demo');
  });

  it('debe guardar el contenido editado', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    (host.querySelector('[data-testid="store-settings-about"]') as HTMLTextAreaElement).value =
      '  Nueva historia  ';
    (
      host.querySelector('[data-testid="store-settings-about"]') as HTMLTextAreaElement
    ).dispatchEvent(new Event('input'));
    (
      host.querySelector('[data-testid="store-settings-save-content"]') as HTMLButtonElement
    ).click();
    await Promise.resolve();

    expect(store.saveContent).toHaveBeenCalledWith({
      about: 'Nueva historia',
      announcement: 'Oferta',
      announcementLink: '/promo',
      announcementActive: true,
    });
  });
});
