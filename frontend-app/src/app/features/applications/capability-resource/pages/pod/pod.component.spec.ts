import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import PodComponent from './pod.component';
import { PodStore } from '../../state/pod/pod.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import { STORAGE_REPOSITORY } from '@features/applications/storage/public-api';

describe('PodComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [PodComponent],
      providers: [
        PodStore,
        {
          provide: CAPABILITY_RESOURCE_REPOSITORY,
          useValue: {
            list: () => of([]),
            options: () => of([]),
            create: () => of({}),
            action: () => of({}),
          },
        },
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

  it('pinta el formulario de prueba de entrega', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Prueba de entrega');
    expect(text).toContain('Receptor');
  });
});
