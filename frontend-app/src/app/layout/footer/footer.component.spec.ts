import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { of } from 'rxjs';

import { Footer } from './footer.component';
import { PRODUCT_REPOSITORY } from '../../features/domains/storefront/public-api';
import { ProductStore } from '../../features/applications/shop/public-api';

@Component({ standalone: true, template: '' })
class BlankPageComponent {}

const productRepoStub = { getStorefront: () => of({ store: null, products: [] }) };

describe('Footer', () => {
  let component: Footer;
  let fixture: ComponentFixture<Footer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [
        provideRouter([{ path: 'tienda/:storeId/shop', component: BlankPageComponent }]),
        { provide: PRODUCT_REPOSITORY, useValue: productRepoStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe mostrar la identidad y redes de la tienda sin Quantum Store ni newsletter', async () => {
    const repo = TestBed.inject(PRODUCT_REPOSITORY);
    vi.spyOn(repo, 'getStorefront').mockReturnValue(
      of({
        store: {
          id: 'tienda-demo',
          vendorId: 'v-1',
          name: 'Tienda Demo',
          description: 'Descripción real',
          about: 'Sobre la tienda',
          socials: [{ red: 'instagram', url: 'https://instagram.com/tienda' }],
          policies: { envio: 'Envío 24h', devolucion: '', privacidad: '' },
        },
        products: [],
      }),
    );
    await TestBed.inject(Router).navigateByUrl('/tienda/tienda-demo/shop');
    TestBed.inject(ProductStore).loadStore('tienda-demo');
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.textContent).toContain('Tienda Demo');
    expect(host.textContent).toContain('Sobre la tienda');
    expect(host.textContent).not.toContain('Quantum Store');
    expect(host.textContent).not.toContain('Newsletter');
    expect(host.querySelector('[data-testid="storefront-footer-social-instagram"]')).not.toBeNull();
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
