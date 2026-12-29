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
            action: () => of({}),
          },
        },
        { provide: AuthStore, useValue: { user: () => ({ role: 'empresario' }) } },
        {
          provide: STORAGE_REPOSITORY,
          useValue: {
            requestUpload: () => of({ objectId: 'o-1', uploadUrl: 'x', headers: {} }),
            uploadToUrl: () => of(undefined),
            confirm: () => of({ id: 'o-1' }),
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
});
