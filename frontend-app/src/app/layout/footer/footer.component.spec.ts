import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { Footer } from './footer.component';
import {
  PRODUCT_REPOSITORY,
  ProductStore,
  type ProductRepository,
} from '../../features/domains/storefront/public-api';

const productRepoStub: ProductRepository = {
  getStorefront: () => of({ store: null, products: [] }),
};

describe('Footer', () => {
  let component: Footer;
  let fixture: ComponentFixture<Footer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideRouter([]), { provide: PRODUCT_REPOSITORY, useValue: productRepoStub }],
    }).compileComponents();

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra la identidad y descripción de la tienda resuelta sin un rubro global', () => {
    const response = vi.spyOn(productRepoStub, 'getStorefront').mockReturnValue(
      of({
        store: {
          id: 'farmacia',
          vendorId: 'seller',
          name: 'Farmacia Sol',
          description: 'Salud y cuidado',
        },
        products: [],
      }),
    );
    TestBed.inject(ProductStore).loadStore('farmacia');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Farmacia Sol');
    expect(fixture.nativeElement.textContent).toContain('Salud y cuidado');
    expect(fixture.nativeElement.textContent).not.toContain('Hardware');
    response.mockRestore();
  });

  it('debe volver arriba sin handler inline (R-SE-9)', () => {
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[aria-label="Volver arriba"]',
    );

    button?.click();

    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    scrollSpy.mockRestore();
  });
});
