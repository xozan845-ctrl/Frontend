import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthStore } from '@domains/session/public-api';
import CreateBusinessComponent from './create-business.component';
import { BUSINESS_CATALOG_REPOSITORY, BUSINESS_REPOSITORY } from '@domains/businesses/public-api';
import { of } from 'rxjs';
describe('CreateBusinessComponent', () => {
  it('debe pedir cuenta antes de consultar packs cuando no hay sesión', () => {
    const loadVerticals = vi.fn();
    TestBed.configureTestingModule({
      imports: [CreateBusinessComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: { isAuthenticated: () => false } },
        { provide: BUSINESS_CATALOG_REPOSITORY, useValue: { loadVerticals } },
        { provide: BUSINESS_REPOSITORY, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(CreateBusinessComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('cuenta de empresario');
    expect(loadVerticals).not.toHaveBeenCalled();
  });
  it.each([1, 2])(
    'debe mostrar solo una vista segura cuando el schema del pack es v%s',
    (version) => {
      const pack = {
        code: 'retail',
        version: 1,
        verticalId: 'retail',
        name: 'Comercio',
        regions: ['NI'],
        config: {
          ui: {
            schema_version: version,
            forms: [
              {
                id: 'item',
                title: 'Artículo',
                feature_key: 'catalogo.items',
                fields: [{ key: 'nombre', label: 'Nombre', type: 'text' }],
              },
              { id: 'future', title: 'No implementado', feature_key: 'future.module', fields: [] },
            ],
          },
        },
      };
      TestBed.configureTestingModule({
        imports: [CreateBusinessComponent],
        providers: [
          provideRouter([]),
          { provide: AuthStore, useValue: { isAuthenticated: () => true, user: () => null } },
          { provide: BUSINESS_REPOSITORY, useValue: {} },
          {
            provide: BUSINESS_CATALOG_REPOSITORY,
            useValue: {
              loadVerticals: () => of([]),
              loadPacks: () => of([pack]),
              loadPack: () => of(pack),
            },
          },
        ],
      });
      const fixture = TestBed.createComponent(CreateBusinessComponent);
      fixture.componentInstance.setup.selectVertical('retail');
      fixture.componentInstance.setup.selectPack('retail@1');
      fixture.detectChanges();
      const element: HTMLElement = fixture.nativeElement;
      expect(element.textContent).not.toContain('No implementado');
      if (version === 1) {
        expect(element.querySelector('[data-testid="pack-preview"]')).not.toBeNull();
        expect(element.querySelector('app-schema-form input')?.hasAttribute('disabled')).toBe(true);
        expect(element.querySelector('app-schema-form button[type="submit"]')).toBeNull();
      } else {
        expect(element.textContent).toContain('vista previa de este pack no está disponible');
        expect(element.querySelector('app-schema-form')).toBeNull();
      }
    },
  );
});
