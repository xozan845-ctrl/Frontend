import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStore } from '../../../auth/public-api';
import RootRedirectComponent from './root-redirect.component';

describe('RootRedirectComponent', () => {
  let query: Record<string, string>;
  let authenticated: boolean;
  const navigate = vi.fn(() => Promise.resolve(true));

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [RootRedirectComponent],
      providers: [
        { provide: Router, useValue: { navigate } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: { get: (key: string) => query[key] ?? null },
            },
          },
        },
        {
          provide: AuthStore,
          useValue: { isAuthenticated: () => authenticated },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(RootRedirectComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    query = {};
    authenticated = false;
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe llevar a la tienda indicada por query', async () => {
    query = { tienda: 'tienda-demo' };
    await setup();

    expect(navigate).toHaveBeenCalledWith(['/tienda', 'tienda-demo', 'shop'], {
      replaceUrl: true,
    });
  });

  it('debe abrir el alta de empresa con vertical y pack', async () => {
    query = { vertical: 'retail', pack: 'pack_retail', intent: 'create' };
    await setup();

    expect(navigate).toHaveBeenCalledWith(['/crear-empresa'], {
      queryParams: { vertical: 'retail', pack: 'pack_retail', intent: 'create' },
      replaceUrl: true,
    });
  });

  it('debe abrir el alta logística con intent=logistics', async () => {
    query = { intent: 'logistics' };
    await setup();

    expect(navigate).toHaveBeenCalledWith(['/app/logistica/crear'], { replaceUrl: true });
  });

  it('debe enviar al login sin sesión y al workspace con sesión', async () => {
    await setup();
    expect(navigate).toHaveBeenCalledWith(['/login'], { replaceUrl: true });

    vi.clearAllMocks();
    authenticated = true;
    TestBed.resetTestingModule();
    await setup();
    expect(navigate).toHaveBeenCalledWith(['/app'], { replaceUrl: true });
  });
});
