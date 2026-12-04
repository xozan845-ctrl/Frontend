import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import CapabilityResourceComponent from './capability-resource.component';
import { CapabilityResourceStore } from '../../state/capability-resource/capability-resource.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { ResourceRow } from '../../models/resource-config.model';

const rows: ResourceRow[] = [
  { id: 'm-1', codigo: 'M1', nombre: 'Mesa 1', capacidad: 4, zona: 'Salón', estado: 'libre' },
];

describe('CapabilityResourceComponent', () => {
  let repo: {
    list: ReturnType<typeof vi.fn>;
    options: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    action: ReturnType<typeof vi.fn>;
  };

  const setup = async (configId = 'mesas') => {
    repo = {
      list: vi.fn(() => of(rows)),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({ id: 'm-2' })),
      action: vi.fn(() => of({ ok: true })),
    };
    await TestBed.configureTestingModule({
      imports: [CapabilityResourceComponent],
      providers: [
        CapabilityResourceStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repo },
        { provide: ActivatedRoute, useValue: { snapshot: { data: { configId } } } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(CapabilityResourceComponent);
    fixture.detectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.store.loading()).toBe(false));
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('pinta la configuración y las filas de la capacidad', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Mesas');
    expect(text).toContain('Mesa 1');
    expect(repo.list).toHaveBeenCalledWith('/mesas');
  });

  it('alterna el formulario y crea un registro', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.toggleForm();
    expect(component.showForm()).toBe(true);

    await component.submit({ codigo: 'M2', nombre: 'Mesa 2', capacidad: 2, estado: 'libre' });

    expect(repo.create).toHaveBeenCalledWith('/mesas', {
      codigo: 'M2',
      nombre: 'Mesa 2',
      capacidad: 2,
      estado: 'libre',
    });
    expect(component.showForm()).toBe(false);
  });

  it('ejecuta acciones por fila con el id de la fila', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    await component.run(
      { key: 'cancelar', label: 'Cancelar', method: 'POST', path: '/mesas/{id}/cancelar' },
      rows[0],
    );

    expect(repo.action).toHaveBeenCalledWith('POST', '/mesas/m-1/cancelar', undefined);
  });

  it('muestra un estado vacío si la configuración no existe', async () => {
    const fixture = await setup('no-existe');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Pantalla no configurada');
  });
});
