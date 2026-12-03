import { ContextIsolationService } from './context-isolation.service';

describe('ContextIsolationService', () => {
  it('elimina cachés autenticadas al cambiar negocio o cerrar sesión y conserva preferencias', () => {
    const scope = new ContextIsolationService();
    scope.enterContext('business-a');
    const previous = scope.storageKey('orders');
    localStorage.setItem(previous, 'private');
    localStorage.setItem('ecom_theme', 'dark');
    scope.beginTransition();
    expect(localStorage.getItem(previous)).toBeNull();
    scope.enterContext('business-b');
    const next = scope.storageKey('orders');
    localStorage.setItem(next, 'private-b');
    scope.enterContext(null);
    expect(localStorage.getItem(next)).toBeNull();
    expect(localStorage.getItem('ecom_theme')).toBe('dark');
    localStorage.removeItem('ecom_theme');
  });
  it('tolera fallos de storage durante la invalidación sin impedir el logout local', () => {
    const scope = new ContextIsolationService();
    scope.enterContext('one');
    localStorage.setItem(scope.storageKey('orders'), 'private');
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('Storage bloqueado');
    });
    try {
      expect(() => scope.enterContext(null)).not.toThrow();
    } finally {
      remove.mockRestore();
      localStorage.clear();
    }
  });
  it('impide escribir en el namespace anterior al cambiar de negocio o cerrar sesión', () => {
    const scope = new ContextIsolationService();
    const write = vi.fn();
    scope.enterContext('a');
    const old = scope.storageKey('orders');
    scope.beginTransition();
    scope.persistFor(old, write);
    expect(write).not.toHaveBeenCalled();
    scope.enterContext('a');
    scope.persistFor(old, write);
    expect(write).toHaveBeenCalledOnce();
    scope.enterContext('b');
    scope.persistFor(old, write);
    expect(write).toHaveBeenCalledOnce();
    scope.persistFor(scope.storageKey('orders'), write);
    expect(write).toHaveBeenCalledTimes(2);
    scope.enterContext(null);
    scope.persistFor(old, write);
    expect(write).toHaveBeenCalledTimes(2);
    scope.beginTransition();
    scope.endTransition();
    expect(scope.canPersist('legacy')).toBe(true);
  });
  it('debe separar recursos cuando cambian usuario empresa o negocio', () => {
    const scope = new ContextIsolationService();
    scope.enterContext('user:company:business-a');
    const first = scope.storageKey('catalog');
    scope.enterContext('user:company:business-b');
    expect(scope.storageKey('catalog')).not.toBe(first);
  });
  it('debe cancelar y limpiar registros cuando cambia el contexto y respetar su destrucción', () => {
    const scope = new ContextIsolationService();
    const reset = vi.fn();
    const canceled = vi.fn();
    scope.changes.subscribe(canceled);
    const unregister = scope.register(reset);
    scope.enterContext('one');
    scope.enterContext('one');
    expect(reset).toHaveBeenCalledTimes(1);
    expect(canceled).toHaveBeenCalledTimes(1);
    unregister();
    scope.enterContext(null);
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
