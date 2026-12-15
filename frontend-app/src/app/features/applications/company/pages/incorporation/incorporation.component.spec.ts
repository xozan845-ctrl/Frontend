import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import IncorporationComponent from './incorporation.component';
import { IncorporationStore } from '../../state/incorporation/incorporation.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { IncorporationInvitation } from '../../models/personal.model';

const invitation: IncorporationInvitation = {
  valid: true,
  email: 'nuevo@empresa.test',
  name: 'Nuevo',
  type: 'contratacion',
  companyName: 'Empresa Demo',
  roleName: 'Cajero',
  storeId: null,
  positionId: null,
  expiresAt: '2026-12-16T10:00:00.000Z',
};

describe('IncorporationComponent', () => {
  const invitationSignal = signal<IncorporationInvitation | null>(invitation);
  const loading = signal(false);
  const accepting = signal(false);
  const accepted = signal(false);
  const error = signal<string | null>(null);
  const store = {
    invitation: invitationSignal.asReadonly(),
    loading: loading.asReadonly(),
    accepting: accepting.asReadonly(),
    accepted: accepted.asReadonly(),
    error: error.asReadonly(),
    load: vi.fn(() => of(invitation)),
    accept: vi.fn(() => of(true)),
  };
  const seo = { setPage: vi.fn(), updateTitle: vi.fn(), reset: vi.fn() };
  let token = 'token-1';

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [IncorporationComponent],
      providers: [
        provideRouter([]),
        { provide: IncorporationStore, useValue: store },
        { provide: SeoService, useValue: seo },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => token } } },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(IncorporationComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    token = 'token-1';
    invitationSignal.set(invitation);
    loading.set(false);
    accepting.set(false);
    accepted.set(false);
    error.set(null);
    TestBed.resetTestingModule();
  });

  it('debe mostrar la invitación y aceptarla', async () => {
    const fixture = await setup();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Empresa Demo');
    expect(host.textContent).toContain('Cajero');
    expect(host.textContent).toContain('nuevo@empresa.test');
    expect(host.textContent).toContain('Revisa tus datos');
    expect(host.textContent).toContain('Crea tu contraseña');
    expect(host.textContent).toContain('Activa tu cuenta');
    expect(
      host.querySelector('[data-testid="incorporation-company-avatar"]')?.textContent,
    ).toContain('E');

    fixture.componentInstance.form.patchValue({ name: 'Nuevo', password: 'secreto123' });
    fixture.componentInstance.submit();

    expect(store.accept).toHaveBeenCalledWith('token-1', {
      name: 'Nuevo',
      password: 'secreto123',
    });
  });

  it('no debe aceptar con formulario inválido', async () => {
    const fixture = await setup();

    fixture.componentInstance.submit();

    expect(store.accept).not.toHaveBeenCalled();
  });

  it('debe mostrar el error de la invitación', async () => {
    error.set('La invitación no existe o ya expiró.');
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="incorporation-error"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('La invitación no existe o ya expiró.');
  });

  it('debe mostrar el estado aceptado', async () => {
    accepted.set(true);
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="incorporation-accepted"]'),
    ).not.toBeNull();
  });
});
