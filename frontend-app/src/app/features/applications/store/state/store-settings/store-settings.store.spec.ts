import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { VENDOR_STORE_PROFILE_REPOSITORY } from '@domains/store-sales/public-api';
import { StoreSettingsStore } from './store-settings.store';

const PROFILE = {
  id: 't-1',
  name: 'Tienda Demo',
  slug: 'tienda-demo',
  description: 'Storefront',
  about: 'Somos',
  announcement: 'Oferta',
  announcementLink: '/promo',
  announcementActive: true,
};

describe('StoreSettingsStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    getProfile: vi.fn(() => of(PROFILE)),
    updateSlug: vi.fn(() => of({ ...PROFILE, slug: 'nuevo-slug' })),
    updateContent: vi.fn(() => of({ ...PROFILE, about: 'Nueva' })),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        StoreSettingsStore,
        { provide: VENDOR_STORE_PROFILE_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(StoreSettingsStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar el perfil', async () => {
    const store = setup();
    await store.load();

    expect(store.profile()?.slug).toBe('tienda-demo');
    expect(store.error()).toBeNull();
  });

  it('debe guardar slug y contenido', async () => {
    const store = setup();
    await store.load();

    expect(await store.saveSlug('nuevo-slug')).toBe(true);
    expect(store.profile()?.slug).toBe('nuevo-slug');

    expect(
      await store.saveContent({
        about: 'Nueva',
        announcement: '',
        announcementLink: '',
        announcementActive: false,
      }),
    ).toBe(true);
    expect(store.profile()?.about).toBe('Nueva');
    expect(notification.showSuccess).toHaveBeenCalledTimes(2);
  });

  it('debe ignorar guardados sin perfil', async () => {
    const store = setup();

    expect(await store.saveSlug('x')).toBe(false);
    expect(
      await store.saveContent({
        about: '',
        announcement: '',
        announcementLink: '',
        announcementActive: false,
      }),
    ).toBe(false);
    expect(repo.updateSlug).not.toHaveBeenCalled();
  });

  it('debe reportar errores de carga y guardado', async () => {
    repo.getProfile.mockReturnValueOnce(throwError(() => new Error('sin tienda')));
    const store = setup();
    await store.load();
    expect(store.error()).toBe('sin tienda');

    TestBed.resetTestingModule();
    const reloaded = setup();
    await reloaded.load();
    repo.updateSlug.mockReturnValueOnce(throwError(() => new Error('slug ocupado')));
    repo.updateContent.mockReturnValueOnce(throwError(() => new Error('')));
    expect(await reloaded.saveSlug('x')).toBe(false);
    expect(reloaded.error()).toBe('slug ocupado');
    expect(
      await reloaded.saveContent({
        about: '',
        announcement: '',
        announcementLink: '',
        announcementActive: false,
      }),
    ).toBe(false);
    expect(reloaded.error()).toBe('No se pudo actualizar el contenido.');
  });
});
