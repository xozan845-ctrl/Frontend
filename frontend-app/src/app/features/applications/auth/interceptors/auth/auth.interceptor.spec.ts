import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { AuthStore } from '@domains/session/public-api';
import { BusinessContextStore } from '@domains/businesses/public-api';
import { ContextIsolationService } from '@core/services/context-isolation/context-isolation.service';
import { environment } from '../../../../../../environments/environment';

describe('authInterceptor', () => {
  const base = environment.apiUrl;
  const reloadManifest = vi.fn();
  const setup = (store: Record<string, unknown>) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthStore, useValue: store },
        { provide: BusinessContextStore, useValue: { reloadManifest } },
      ],
    });
    return { http: TestBed.inject(HttpClient), mock: TestBed.inject(HttpTestingController) };
  };
  beforeEach(() => {
    TestBed.resetTestingModule();
    environment.apiUrl = 'https://api.example.invalid/api/v2';
    vi.clearAllMocks();
  });
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    environment.apiUrl = base;
  });
  const url = () => `${environment.apiUrl}/recurso`;

  it('debe enviar Bearer cuando el recurso pertenece al gateway configurado', () => {
    const { http, mock } = setup({ token: () => 'access' });
    http.get(url()).subscribe();
    const request = mock.expectOne(url());
    expect(request.request.headers.get('Authorization')).toBe('Bearer access');
    request.flush({});
  });
  it.each([
    'https://minio.example.invalid/upload',
    'https://api.example.invalid/api/v2.evil/recurso',
    'https://api.example.invalid.evil/api/v2/recurso',
  ])('debe omitir tokens cuando el destino es externo: %s', (target) => {
    const { http, mock } = setup({ token: () => 'access' });
    http.get(target).subscribe();
    const request = mock.expectOne(target);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });
  it('debe renovar una vez cuando un recurso responde 401', async () => {
    let token = 'old';
    const refreshTokenOnce = vi.fn(async () => {
      token = 'new';
      return true;
    });
    const { http, mock } = setup({ token: () => token, refreshTokenOnce });
    http.get(url()).subscribe();
    mock.expectOne(url()).flush({}, { status: 401, statusText: 'Unauthorized' });
    await vi.waitFor(() => expect(refreshTokenOnce).toHaveBeenCalledOnce());
    const request = await vi.waitFor(() => mock.expectOne(url()));
    expect(request.request.headers.get('Authorization')).toBe('Bearer new');
    request.flush({});
  });
  it.each(['login', 'refresh', 'negocio-activo'])(
    'debe evitar una nueva rotación cuando auth %s responde 401',
    (operation) => {
      const refreshTokenOnce = vi.fn();
      const { http, mock } = setup({ token: () => null, refreshTokenOnce });
      const target = `${environment.apiUrl}/auth/${operation}`;
      http.post(target, {}).subscribe({ error: () => undefined });
      mock.expectOne(target).flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(refreshTokenOnce).not.toHaveBeenCalled();
    },
  );
  it('debe cancelar la respuesta pendiente cuando cambia el contexto', () => {
    const { http, mock } = setup({ token: () => 'access' });
    const receive = vi.fn();
    http.get(url()).subscribe(receive);
    const request = mock.expectOne(url());
    TestBed.inject(ContextIsolationService).enterContext('new-business');
    expect(request.cancelled).toBe(true);
    expect(receive).not.toHaveBeenCalled();
  });
  it('debe refrescar el manifiesto sin renovar tokens cuando una capacidad se desactiva', async () => {
    const refreshTokenOnce = vi.fn();
    const { http, mock } = setup({ token: () => 'access', refreshTokenOnce });
    http.get(url()).subscribe({ error: () => undefined });
    mock
      .expectOne(url())
      .flush({ codigo: 'CAPACIDAD_NO_ACTIVA' }, { status: 403, statusText: 'Forbidden' });
    await vi.waitFor(() => expect(reloadManifest).toHaveBeenCalledOnce());
    expect(refreshTokenOnce).not.toHaveBeenCalled();
  });
  it('debe conservar la denegación de permisos cuando recibe 403 sin capacidad inactiva', () => {
    const refreshTokenOnce = vi.fn();
    const { http, mock } = setup({ token: () => 'access', refreshTokenOnce });
    http.get(url()).subscribe({ error: () => undefined });
    mock.expectOne(url()).flush({}, { status: 403, statusText: 'Forbidden' });
    expect(reloadManifest).not.toHaveBeenCalled();
    expect(refreshTokenOnce).not.toHaveBeenCalled();
  });

  it('conserva el 401 si no puede renovar y no reintenta la operación', async () => {
    const clearSession = vi.fn();
    const { http, mock } = setup({
      token: () => null,
      refreshTokenOnce: async () => false,
      clearSession,
    });
    const error = vi.fn();
    http.get(url()).subscribe({ error });
    mock.expectOne(url()).flush({}, { status: 401, statusText: 'Unauthorized' });
    await vi.waitFor(() => expect(error).toHaveBeenCalledOnce());
    expect(error.mock.calls[0][0].status).toBe(401);
    expect(clearSession).toHaveBeenCalledOnce();
    mock.expectNone(url());
  });

  it('deduplica la renovación de dos recursos que expiran a la vez', async () => {
    let complete: (value: boolean) => void = () => undefined;
    const pending = new Promise<boolean>((resolve) => (complete = resolve));
    const refreshTokenOnce = vi.fn(() => pending);
    const { http, mock } = setup({ token: () => 'access', refreshTokenOnce });
    http.get(url() + '/a').subscribe();
    http.get(url() + '/b').subscribe();
    mock.expectOne(url() + '/a').flush({}, { status: 401, statusText: 'Unauthorized' });
    mock.expectOne(url() + '/b').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(refreshTokenOnce).toHaveBeenCalledOnce();
    complete(true);
    const first = await vi.waitFor(() => mock.expectOne(url() + '/a'));
    const second = await vi.waitFor(() => mock.expectOne(url() + '/b'));
    first.flush({});
    second.flush({});
  });
});
