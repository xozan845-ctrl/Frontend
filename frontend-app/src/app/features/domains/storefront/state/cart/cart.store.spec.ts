import { TestBed } from '@angular/core/testing';
import { ContextIsolationService } from '@core/services/context-isolation/context-isolation.service';
import { of, throwError } from 'rxjs';
import { CartStore } from './cart.store';
import { CartItem, CartSnapshot } from '../../models/cart.model';
import { Product } from '../../models/product.model';
import { CART_REPOSITORY, CartRepository } from '../../repositories/cart.repository';
import { AuthStore } from '../../../session/public-api';
import { NotificationService } from '@core/services/notification/notification.service';

const product = (id: number, price = 100): Product => ({
  id: String(id),
  name: `Producto ${id}`,
  description: '',
  price,
  imageUrl: '',
  category: 'General',
  stock: 10,
});

const serverItems: CartItem[] = [{ product: product(1, 50), quantity: 2 }];
const serverSnapshot: CartSnapshot = {
  items: serverItems,
  total: 100,
  expiresAt: '2026-10-22T18:00:00.000Z',
};
const emptySnapshot: CartSnapshot = { items: [], total: 0, expiresAt: null };
const STORAGE_KEY = 'ecom_cart_items';

describe('CartStore', () => {
  let repo: CartRepository;
  let authenticated: boolean;
  let role: 'comprador' | 'vendedor';
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      getCart: vi.fn(() => of(serverSnapshot)),
      addItem: vi.fn(() => of(serverSnapshot)),
      updateQuantity: vi.fn(() => of(serverSnapshot)),
      removeItem: vi.fn(() => of(emptySnapshot)),
      clearCart: vi.fn(() => of(emptySnapshot)),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CART_REPOSITORY, useValue: repo },
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: () => authenticated,
            user: () => (authenticated ? { id: 1, email: 'a@a.com', name: 'A', role } : null),
          },
        },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(CartStore);
  };

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    authenticated = false;
    role = 'comprador';
    TestBed.resetTestingModule();
  });

  afterEach(() => localStorage.clear());

  it('el carrito del comprador anterior no se convierte en carrito invitado al cerrar sesión', () => {
    authenticated = true;
    const store = setup();
    const scope = TestBed.inject(ContextIsolationService);
    scope.enterContext('buyer-a');
    store.loadCart();
    TestBed.tick();
    expect(store.items()).toHaveLength(1);
    authenticated = false;
    scope.enterContext(null);
    TestBed.tick();
    expect(store.items()).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    authenticated = true;
    scope.enterContext('buyer-b');
    vi.mocked(repo.getCart).mockReturnValue(of(emptySnapshot));
    store.loadCart();
    TestBed.tick();
    expect(store.items()).toEqual([]);
  });

  // ── Invitado (carrito local) ────────────────────────────────────────────────
  it('invitado: addItem es local, persiste y muestra el mensaje para registrarse', async () => {
    const store = setup();

    store.addItem(product(1, 50), 2);

    expect(store.items()).toHaveLength(1);
    expect(store.totalItems()).toBe(2);
    expect(store.totalPrice()).toBe(100);
    expect(repo.addItem).not.toHaveBeenCalled();
    expect(notification.showInfo).toHaveBeenCalled();
    await vi.waitFor(() =>
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toHaveLength(1),
    );
  });

  it('invitado: carga el carrito local al iniciar', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{ product: product(9), quantity: 3 }]));

    const store = setup();

    await vi.waitFor(() => expect(store.totalItems()).toBe(3));
  });

  it('invitado: updateQuantity y removeItem son locales', () => {
    const store = setup();
    store.addItem(product(1), 1);

    store.updateQuantity('1', 5);
    expect(store.totalItems()).toBe(5);

    store.removeItem('1');
    expect(store.items()).toEqual([]);
    expect(repo.updateQuantity).not.toHaveBeenCalled();
  });

  // ── Autenticado (carrito del servidor) ──────────────────────────────────────
  it('con sesión: addItem delega al servidor', () => {
    authenticated = true;
    const store = setup();

    store.addItem(product(1, 50), 2);

    expect(repo.addItem).toHaveBeenCalledWith('1', 2);
    expect(store.items()).toEqual(serverItems);
  });

  it('con sesión: expone el total y la expiración del servidor', async () => {
    authenticated = true;
    const store = setup();

    store.loadCart();

    await vi.waitFor(() => expect(store.totalPrice()).toBe(100));
    expect(store.expiresAt()).toBe('2026-10-22T18:00:00.000Z');
  });

  it('con sesión: loadCart usa el servidor', () => {
    authenticated = true;
    const store = setup();
    vi.mocked(repo.getCart).mockClear();

    store.loadCart();

    expect(repo.getCart).toHaveBeenCalled();
    expect(store.totalItems()).toBe(2);
  });

  // regression: 71 — `GET /carrito` es comprador-only; un vendedor debe usar el
  // carrito local para no provocar un 403.
  it('debe usar el carrito local cuando la sesión es de vendedor', () => {
    authenticated = true;
    role = 'vendedor';
    const store = setup();

    store.addItem(product(1, 50), 2);
    store.loadCart();

    expect(repo.getCart).not.toHaveBeenCalled();
    expect(repo.addItem).not.toHaveBeenCalled();
    expect(store.items()).toHaveLength(1);
    expect(store.totalItems()).toBe(2);
  });

  it('con sesión: updateQuantity/removeItem/clearCart delegan al servidor', () => {
    authenticated = true;
    const store = setup();

    store.updateQuantity('1', 3);
    expect(repo.updateQuantity).toHaveBeenCalledWith('1', 3);

    store.removeItem('1');
    expect(repo.removeItem).toHaveBeenCalledWith('1');

    store.clearCart();
    expect(repo.clearCart).toHaveBeenCalled();
  });

  it('vuelca el carrito local al servidor (mergeLocalCart)', () => {
    authenticated = true;
    const store = setup();
    const local: CartItem[] = [
      { product: product(5, 10), quantity: 1 },
      { product: product(6, 20), quantity: 2 },
    ];

    store.mergeLocalCart(local);

    expect(repo.addItem).toHaveBeenCalledTimes(2);
    expect(repo.getCart).toHaveBeenCalled();
    expect(notification.showSuccess).toHaveBeenCalled();
  });

  it('mergeLocalCart sin items solo carga el servidor', () => {
    authenticated = true;
    const store = setup();

    store.mergeLocalCart([]);

    expect(repo.addItem).not.toHaveBeenCalled();
    expect(repo.getCart).toHaveBeenCalled();
  });

  it('reset limpia estado y almacenamiento local', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{ product: product(1), quantity: 1 }]));
    const store = setup();

    store.reset();

    expect(store.items()).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('debe registrar el error del carrito', () => {
    authenticated = true;
    repo = {
      getCart: vi.fn(() => throwError(() => new Error('boom'))),
      addItem: vi.fn(() => of(emptySnapshot)),
      updateQuantity: vi.fn(() => of(emptySnapshot)),
      removeItem: vi.fn(() => of(emptySnapshot)),
      clearCart: vi.fn(() => of(emptySnapshot)),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CART_REPOSITORY, useValue: repo },
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: () => true,
            user: () => ({ id: 1, email: 'a@a.com', name: 'A', role: 'comprador' }),
          },
        },
        { provide: NotificationService, useValue: notification },
      ],
    });
    const store = TestBed.inject(CartStore);

    store.loadCart();

    expect(store.error()).toBe('boom');
    expect(notification.showError).toHaveBeenCalled();
  });

  it('invitado: updateQuantity con cantidad 0 elimina el item', () => {
    const store = setup();
    store.addItem(product(1), 1);

    store.updateQuantity('1', 0);

    expect(store.items()).toEqual([]);
  });

  it('invitado: addItem sin cantidad usa 1 y fusiona productos repetidos', () => {
    const store = setup();

    store.addItem(product(1));
    store.addItem(product(1), 2);

    expect(store.items()).toHaveLength(1);
    expect(store.items()[0].quantity).toBe(3);
  });

  it('debe usar el mensaje por defecto cuando falla el volcado sin mensaje', () => {
    authenticated = true;
    repo = {
      getCart: vi.fn(() => of(emptySnapshot)),
      addItem: vi.fn(() => throwError(() => new Error(''))),
      updateQuantity: vi.fn(() => of(emptySnapshot)),
      removeItem: vi.fn(() => of(emptySnapshot)),
      clearCart: vi.fn(() => of(emptySnapshot)),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CART_REPOSITORY, useValue: repo },
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: () => true,
            user: () => ({ id: 1, email: 'a@a.com', name: 'A', role: 'comprador' }),
          },
        },
        { provide: NotificationService, useValue: notification },
      ],
    });
    const store = TestBed.inject(CartStore);

    store.mergeLocalCart([{ product: product(1), quantity: 1 }]);

    expect(store.error()).toBe('No se pudo guardar tu carrito.');
  });

  it('debe registrar el error al volcar el carrito local (mergeLocalCart)', () => {
    authenticated = true;
    repo = {
      getCart: vi.fn(() => of(emptySnapshot)),
      addItem: vi.fn(() => throwError(() => new Error('boom'))),
      updateQuantity: vi.fn(() => of(emptySnapshot)),
      removeItem: vi.fn(() => of(emptySnapshot)),
      clearCart: vi.fn(() => of(emptySnapshot)),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CART_REPOSITORY, useValue: repo },
        {
          provide: AuthStore,
          useValue: {
            isAuthenticated: () => true,
            user: () => ({ id: 1, email: 'a@a.com', name: 'A', role: 'comprador' }),
          },
        },
        { provide: NotificationService, useValue: notification },
      ],
    });
    const store = TestBed.inject(CartStore);

    store.mergeLocalCart([{ product: product(1), quantity: 1 }]);

    expect(store.error()).toBe('boom');
    expect(notification.showError).toHaveBeenCalled();
  });
});
