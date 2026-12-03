import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

/** Invalida infraestructura de cliente sin depender de ningún dominio. */
@Injectable({ providedIn: 'root' })
export class ContextIsolationService {
  private key: string | null = null;
  private transitioning = false;
  private readonly resetters = new Set<() => void>();
  private readonly changed = new Subject<void>();
  readonly changes = this.changed.asObservable();

  register(reset: () => void): () => void {
    this.resetters.add(reset);
    return () => this.resetters.delete(reset);
  }

  enterContext(key: string | null): void {
    if (this.key === key) {
      this.transitioning = false;
      return;
    }
    this.clearContextCache();
    this.key = key;
    this.transitioning = false;
    this.invalidate();
  }

  invalidate(): void {
    this.changed.next();
    for (const reset of this.resetters) reset();
  }

  beginTransition(): void {
    this.transitioning = true;
    this.clearContextCache();
    this.invalidate();
  }
  endTransition(): void {
    this.transitioning = false;
  }

  canPersist(key: string): boolean {
    return (
      !this.transitioning &&
      (this.key
        ? key.startsWith(`ecom_context_${encodeURIComponent(this.key)}_`)
        : !key.startsWith('ecom_context_'))
    );
  }

  persistFor(key: string, write: () => void): void {
    if (this.canPersist(key)) write();
  }

  storageKey(resource: string): string {
    // Sin sesión autoritativa, conserva el namespace legacy de fixtures/mock.
    // Las sesiones v2 siempre instalan un contexto antes de abrir un módulo.
    return this.key ? `ecom_context_${encodeURIComponent(this.key)}_${resource}` : resource;
  }

  private clearContextCache(): void {
    if (!this.key) return;
    const prefix = `ecom_context_${encodeURIComponent(this.key)}_`;
    try {
      for (let index = localStorage.length - 1; index >= 0; index--) {
        const key = localStorage.key(index);
        if (key?.startsWith(prefix)) localStorage.removeItem(key);
      }
    } catch {
      // Un storage bloqueado no debe impedir limpiar el estado en memoria.
    }
  }
}
