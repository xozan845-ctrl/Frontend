import { TestBed } from '@angular/core/testing';
import StoreEntryComponent from './store-entry.component';

describe('StoreEntryComponent', () => {
  it('debe mostrar solo el estado de entrada cuando se renderiza el fallback', () => {
    const fixture = TestBed.createComponent(StoreEntryComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(
      'Entrando',
    );
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
});
