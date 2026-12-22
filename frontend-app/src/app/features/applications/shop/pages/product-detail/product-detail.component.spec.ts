import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthStore } from '@domains/session/public-api';
import { CartStore } from '@domains/storefront/public-api';
import { OrderStore } from '../../../cart/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import { SeoService } from '@core/services/seo/seo.service';
import { CartFlyService } from '@shared/ui/cart-fly/cart-fly.service';
import { ProductStore } from '@domains/storefront/public-api';
import { ReviewsStore } from '@domains/storefront/public-api';
import { RecentlyViewedStore } from '../../state/recently-viewed/recently-viewed.store';
import { WishlistStore } from '@domains/storefront/public-api';
import { Product, type Store } from '@domains/storefront/public-api';
import { ProductDetailComponent } from './product-detail.component';

const product: Product = {
  id: 9,
  name: 'Monitor Quantum',
  description: 'Monitor 4K de 32 pulgadas para trabajo y entretenimiento.',
  price: 500,
  originalPrice: 600,
  imageUrl: '/monitor.jpg',
  images: ['/monitor.jpg', '/monitor-lateral.jpg'],
  category: 'Monitores',
  stock: 4,
  variants: { colors: [{ name: 'Negro', hex: '#000000' }], specs: ['4K'] },
};

describe('ProductDetailComponent', () => {
  const selectedProduct = signal<Product | null>(product);
  const allProducts = signal<Product[]>([product]);
  const recentlyViewedProducts = signal<Product[]>([]);
  const policies = signal({ envio: '', devolucion: '', privacidad: '' });
  const store = signal<Store | null>(null);
  const socials = signal<Array<{ red: 'instagram' | 'whatsapp'; url: string }>>([]);
  const productStore = {
    products: allProducts,
    selectedProduct,
    store,
    storeId: signal(''),
    policies,
    socials,
    loading: signal(false),
    error: signal<string | null>(null),
    selectProduct: vi.fn((id: string | number) =>
      selectedProduct.set(allProducts().find((p) => String(p.id) === String(id)) ?? null),
    ),
    clearSelectedProduct: vi.fn(() => selectedProduct.set(null)),
  };
  const cartStore = { addItem: vi.fn() };
  const orderStore = { lastOrder: vi.fn(() => null) };
  const reviewsStore = {
    getReviewsByProductId: vi.fn(() => []),
    getAverageRating: vi.fn(() => 4.5),
    getReviewCount: vi.fn(() => 0),
    load: vi.fn(() => Promise.resolve()),
    addReview: vi.fn(() => Promise.resolve(true)),
  };
  const recentlyViewedStore = {
    products: recentlyViewedProducts,
    addProduct: vi.fn(),
  };
  const wishlistStore = { isInWishlist: vi.fn(() => false), toggle: vi.fn() };
  const notification = { showSuccess: vi.fn(), showInfo: vi.fn(), showError: vi.fn() };
  const cartFly = { fly: vi.fn() };
  const seo = { setProductPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [ProductDetailComponent],
      providers: [
        provideRouter([]),
        { provide: ProductStore, useValue: productStore },
        { provide: CartStore, useValue: cartStore },
        { provide: OrderStore, useValue: orderStore },
        { provide: ReviewsStore, useValue: reviewsStore },
        { provide: RecentlyViewedStore, useValue: recentlyViewedStore },
        { provide: WishlistStore, useValue: wishlistStore },
        { provide: NotificationService, useValue: notification },
        { provide: CartFlyService, useValue: cartFly },
        { provide: SeoService, useValue: seo },
        {
          provide: AuthStore,
          useValue: { isAuthenticated: () => true, user: () => ({ role: 'comprador' }) },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductDetailComponent);
    fixture.componentRef.setInput('storeId', 'tienda-1');
    fixture.componentRef.setInput('id', '9');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    selectedProduct.set(product);
    allProducts.set([product]);
    recentlyViewedProducts.set([]);
    policies.set({ envio: '', devolucion: '', privacidad: '' });
    socials.set([]);
    store.set(null);
  });

  it('debe seleccionar el producto de la ruta y mostrar sus datos', async () => {
    const fixture = await setup();

    expect(productStore.selectProduct).toHaveBeenCalledWith('9');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(product.name);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('-17%');
  });

  it('debe derivar badges y features de las políticas y redes de la tienda', async () => {
    policies.set({
      envio: 'Entrega en 24–48 h',
      devolucion: '30 días',
      privacidad: 'Datos protegidos',
    });
    socials.set([{ red: 'whatsapp', url: 'https://wa.me/50588888888' }]);
    store.set({ id: 't-1', vendorId: 'v', name: 'Tienda Demo', description: '' });
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.trustBadges().map((badge) => badge.title)).toEqual([
      'Envío',
      'Devoluciones',
    ]);
    expect(fixture.componentInstance.features().map((feature) => feature.title)).toEqual([
      'Envíos',
      'Devoluciones',
      'Privacidad',
      'WhatsApp',
    ]);
    expect(host.textContent).not.toContain('Garantía 24m');
    expect(host.textContent).not.toContain('Envío Global');
    expect(host.textContent).toContain('Envío');
    expect(host.textContent).toContain('Devoluciones');
    expect(seo.setProductPage).toHaveBeenCalledWith(
      product.name,
      product.description,
      product.price,
      expect.objectContaining({ brandName: 'Tienda Demo' }),
    );
  });

  it('debe limitar la cantidad entre uno y noventa y nueve', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.updateQuantity(-1);
    expect(component.quantity()).toBe(1);

    component.quantity.set(98);
    component.updateQuantity(1);
    expect(component.quantity()).toBe(99);
    component.updateQuantity(1);
    expect(component.quantity()).toBe(99);
  });

  it('debe agregar al carrito el producto con la cantidad seleccionada', async () => {
    const fixture = await setup();
    fixture.componentInstance.quantity.set(3);

    fixture.componentInstance.addToCart(document.createElement('button'));

    expect(cartStore.addItem).toHaveBeenCalledWith(product, 3);
    expect(notification.showSuccess).toHaveBeenCalled();
  });

  it('no debe publicar una reseña inválida', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.showReviewForm.set(true);
    await component.submitReview();

    expect(component.reviewSubmitted()).toBe(true);
    expect(reviewsStore.addReview).not.toHaveBeenCalled();
  });

  it('debe publicar la reseña válida y limpiar el formulario', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.reviewForm.setValue({ comment: 'Excelente monitor 4K.' });
    component.selectedRating.set(5);

    await component.submitReview();

    expect(reviewsStore.addReview).toHaveBeenCalledWith({
      itemId: '9',
      rating: 5,
      comment: 'Excelente monitor 4K.',
      orderId: null,
    });
    expect(component.showReviewForm()).toBe(false);
    expect(component.selectedRating()).toBe(0);
  });
});
