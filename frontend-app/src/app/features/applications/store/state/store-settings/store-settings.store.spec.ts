import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { STORAGE_REPOSITORY } from '@domains/file-storage/public-api';
import { DEFAULT_STORE_THEME } from '@domains/storefront/public-api';
import { VENDOR_STORE_PROFILE_REPOSITORY } from '@domains/store-sales/public-api';
import { StoreSettingsStore } from './store-settings.store';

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
  sections: [{ tipo: 'hero' as const, visible: true, orden: 0 }],
  policies: { envio: '24h', devolucion: '30d', privacidad: 'Privacidad' },
  socials: [{ red: 'instagram' as const, url: 'https://instagram.com/tienda' }],
  template: 'clasica' as const,
  theme: { ...DEFAULT_STORE_THEME },
  personalizationOrigin: { plantilla: 'tienda' as const, tema: 'tienda' as const },
  heroTitle: 'Hero',
  heroSubtitle: 'Sub',
  heroCtaText: 'Ver',
  heroCtaUrl: '/tienda/t-1/shop',
  seoTitle: 'SEO',
  seoDescription: 'Desc',
  seoImageObjectId: null,
  seoImageUrl: null,
};

const DATA = {
  name: 'Tienda Renovada',
  description: 'Nueva descripción',
  contactEmail: 'hola@tienda.test',
  contactPhone: '+505 8888 0000',
  address: 'Calle 1 #100',
  city: 'Managua',
  department: 'Managua',
  country: 'Nicaragua',
  latitude: 12.1364,
  longitude: -86.2514,
};

const CONTENT = {
  about: 'Nueva',
  announcement: '',
  announcementLink: '',
  announcementActive: false,
  policies: { envio: '24h', devolucion: '', privacidad: '' },
  socials: [],
  sections: [],
};

const PERSONALIZATION = {
  template: 'boutique' as const,
  theme: { ...DEFAULT_STORE_THEME, radioBordes: 16 },
  heroTitle: 'Nuevo',
  heroSubtitle: '',
  heroCtaText: '',
  heroCtaUrl: '',
  seoTitle: '',
  seoDescription: '',
  seoImageObjectId: null,
};

describe('StoreSettingsStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    getProfile: vi.fn(() => of(PROFILE)),
    updateSlug: vi.fn(() => of({ ...PROFILE, slug: 'nuevo-slug' })),
    updateData: vi.fn(() => of({ ...PROFILE, name: 'Tienda Renovada' })),
    updateContent: vi.fn(() => of({ ...PROFILE, about: 'Nueva' })),
    updatePersonalization: vi.fn(() => of({ ...PROFILE, template: 'boutique' as const })),
  };
  const storage = {
    requestUpload: vi.fn(() =>
      of({
        objectId: 'obj-1',
        uploadUrl: 'https://minio.test/upload',
        headers: {},
        expiresAt: '',
      }),
    ),
    uploadToUrl: vi.fn(() => of(undefined)),
    confirm: vi.fn(() => of({ id: 'obj-1' } as never)),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        StoreSettingsStore,
        { provide: VENDOR_STORE_PROFILE_REPOSITORY, useValue: repo },
        { provide: STORAGE_REPOSITORY, useValue: storage },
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

  it('debe guardar slug, datos, contenido y personalización', async () => {
    const store = setup();
    await store.load();

    expect(await store.saveSlug('nuevo-slug')).toBe(true);
    expect(store.profile()?.slug).toBe('nuevo-slug');

    expect(await store.saveData(DATA)).toBe(true);
    expect(repo.updateData).toHaveBeenCalledWith('t-1', DATA);
    expect(store.profile()?.name).toBe('Tienda Renovada');

    expect(await store.saveContent(CONTENT)).toBe(true);
    expect(repo.updateContent).toHaveBeenCalledWith('t-1', CONTENT);
    expect(store.profile()?.about).toBe('Nueva');

    expect(await store.savePersonalization(PERSONALIZATION)).toBe(true);
    expect(repo.updatePersonalization).toHaveBeenCalledWith('t-1', PERSONALIZATION);
    expect(notification.showSuccess).toHaveBeenCalledTimes(4);
    expect(notification.showSuccess).toHaveBeenLastCalledWith('Personalización actualizada.');
  });

  it('debe subir la imagen SEO y devolver el objeto confirmado', async () => {
    storage.confirm.mockReturnValueOnce(of({ id: 'obj-9' } as never));
    const store = setup();
    await store.load();

    const id = await store.uploadSeoImage(new File(['x'], 'seo.png', { type: 'image/png' }));

    expect(id).toBe('obj-9');
    expect(storage.requestUpload).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'seo.png', contentType: 'image/png', isPublic: true }),
    );
    expect(storage.uploadToUrl).toHaveBeenCalled();
    expect(storage.confirm).toHaveBeenCalledWith('obj-1');
    expect(store.uploadingSeoImage()).toBe(false);
  });

  it('debe rechazar archivos no imagen para SEO y reportar errores de subida', async () => {
    const store = setup();
    await store.load();

    expect(
      await store.uploadSeoImage(new File(['x'], 'seo.txt', { type: 'text/plain' })),
    ).toBeNull();
    expect(notification.showError).toHaveBeenCalledWith(
      'La imagen SEO debe ser un archivo de imagen.',
    );

    storage.requestUpload.mockReturnValueOnce(throwError(() => new Error('falló')));
    expect(
      await store.uploadSeoImage(new File(['x'], 'seo.png', { type: 'image/png' })),
    ).toBeNull();
    expect(store.error()).toBe('falló');
  });

  it('debe ignorar guardados sin perfil', async () => {
    const store = setup();

    expect(await store.saveSlug('x')).toBe(false);
    expect(await store.saveData(DATA)).toBe(false);
    expect(await store.saveContent(CONTENT)).toBe(false);
    expect(await store.savePersonalization(PERSONALIZATION)).toBe(false);
    expect(await store.uploadSeoImage(new File(['x'], 'a.png', { type: 'image/png' }))).toBeNull();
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
    repo.updateData.mockReturnValueOnce(throwError(() => new Error('')));
    repo.updateContent.mockReturnValueOnce(throwError(() => new Error('')));
    repo.updatePersonalization.mockReturnValueOnce(throwError(() => new Error('')));
    expect(await reloaded.saveSlug('x')).toBe(false);
    expect(reloaded.error()).toBe('slug ocupado');
    expect(await reloaded.saveData(DATA)).toBe(false);
    expect(reloaded.error()).toBe('No se pudieron actualizar los datos de la tienda.');
    expect(await reloaded.saveContent(CONTENT)).toBe(false);
    expect(reloaded.error()).toBe('No se pudo actualizar el contenido.');
    expect(await reloaded.savePersonalization(PERSONALIZATION)).toBe(false);
    expect(reloaded.error()).toBe('No se pudo actualizar la personalización.');
  });
});
