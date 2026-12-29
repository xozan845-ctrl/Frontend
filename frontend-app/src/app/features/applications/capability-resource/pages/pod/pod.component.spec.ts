import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import PodComponent from './pod.component';
import { PodStore } from '../../state/pod/pod.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import { STORAGE_REPOSITORY } from '@features/applications/storage/public-api';
import { AuthStore } from '@domains/session/public-api';

describe('PodComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [PodComponent],
      providers: [
        PodStore,
        {
          provide: CAPABILITY_RESOURCE_REPOSITORY,
          useValue: {
            list: () =>
              of([
                {
                  id: 'e-1',
                  guia: 'BGH-1',
                  order_id: 'o-1',
                  estado: 'en_preparacion',
                },
              ]),
            options: () => of([]),
            create: () => of({}),
            action: () =>
              of({
                data: {
                  id: 'e-1',
                  guia: 'BGH-1',
                  order_id: 'o-1',
                  estado: 'en_preparacion',
                  pod_receptor: 'Ana',
                  pod_notas: '',
                  pod_foto_objeto_id: 'o-1',
                  pod_capturado_en: '2026-12-29T12:00:00.000Z',
                },
                meta: {},
              }),
          },
        },
        { provide: AuthStore, useValue: { user: () => ({ role: 'empresario' }) } },
        {
          provide: STORAGE_REPOSITORY,
          useValue: {
            requestUpload: () => of({ objectId: 'o-1', uploadUrl: 'x', headers: {} }),
            uploadToUrl: () => of(undefined),
            confirm: () => of({ id: 'o-1' }),
            download: () =>
              of({
                url: 'https://minio.test/evidencia',
                expiresAt: '2026-12-29T12:10:00.000Z',
                name: 'foto.png',
                contentType: 'image/png',
                sizeBytes: 4,
              }),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PodComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('pinta el formulario con el selector de envíos pendientes', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('Prueba de entrega');
    expect(text).toContain('Receptor');
    const select = host.querySelector('[data-testid="pod-shipment-select"]') as HTMLSelectElement;
    expect(select).not.toBeNull();
    expect(select.textContent).toContain('BGH-1');
  });

  it('muestra los POD registrados y permite descargar evidencia', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.store.loadShipments();
    await vi.waitFor(() => expect(fixture.componentInstance.store.shipments()).toHaveLength(1));
    const photo = new File(['foto'], 'foto.jpg', { type: 'image/jpeg' });
    await expect(
      fixture.componentInstance.store.submit('e-1', 'Ana', '', photo, null),
    ).resolves.toBe(true);
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="pod-registered"]')).not.toBeNull();
    expect(host.textContent).toContain('Ana');
  });
});
