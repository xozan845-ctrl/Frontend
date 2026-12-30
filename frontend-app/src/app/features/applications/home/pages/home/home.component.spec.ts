import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Product } from '../../../shop/public-api';
import { ProductStore } from '../../../shop/public-api';
import { CartStore } from '../../../cart/public-api';
import { WishlistStore } from '../../../wishlist/public-api';
import { ReviewsStore, type Store, type StoreSectionType } from '@domains/storefront/public-api';
import { SeoService } from '@core/services/seo/seo.service';
import { NotificationService } from '@core/services/notification/notification.service';
import { CartFlyService } from '@shared/ui/cart-fly/cart-fly.service';
import {
  EMPTY_MEDIA_BACKGROUND,
  type MediaBackgroundConfig,
} from '@core/models/media-background.model';
import { HomeComponent } from './home.component';

const products: Product[] = [
  {
    id: 1,
    name: 'Teclado Quantum',
    description: 'Mecánico RGB',
    price: 80,
    imageUrl: '/keyboard.jpg',
    category: 'Periféricos',
    stock: 5,
  },
  {
    id: 2,
    name: 'Monitor Quantum',
    description: 'Monitor 4K',
    price: 500,
    imageUrl: '/monitor.jpg',
    category: 'Monitores',
    stock: 0,
  },
];

class IntersectionObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

const defaultStore: Store = {
  id: 'tienda-1',
  vendorId: 'v-1',
  name: 'Tienda Demo',
  description: 'Descripción de la tienda',
  template: 'clasica',
};

describe('HomeComponent', () => {
  const productList = signal(products);
  const storeSignal = signal<Store | null>(defaultStore);
  const visibleSectionsSignal = signal<StoreSectionType[]>([
    'hero',
    'destacados',
    'categorias',
    'ofertas',
    'sobre_nosotros',
    'politicas',
    'contacto',
    'redes',
  ]);
  const aboutSignal = signal('');
  const logoSignal = signal<string | null>(null);
  const heroSignal = signal({
    title: 'Tienda Demo',
    subtitle: 'Descripción de la tienda',
    ctaText: 'Explorar tienda',
    ctaUrl: '/tienda/tienda-1/shop',
  });
  const policiesSignal = signal({ envio: '', devolucion: '', privacidad: '' });
  const socialsSignal = signal<Array<{ red: string; url: string }>>([]);
  const categoriesSignal = signal(['All', 'Periféricos', 'Monitores']);
  const visibleCategoriesSignal = computed(() =>
    categoriesSignal().filter((category) => category !== 'All'),
  );
  const policyBlocksSignal = computed(() => {
    const current = policiesSignal();
    return [
      { key: 'envio', title: 'Envíos', text: current.envio.trim() },
      { key: 'devolucion', title: 'Devoluciones', text: current.devolucion.trim() },
      { key: 'privacidad', title: 'Privacidad', text: current.privacidad.trim() },
    ].filter((block) => block.text);
  });
  const socialLinksSignal = computed(() =>
    socialsSignal().map((social) => ({ ...social, icon: 'fa-brands fa-instagram' })),
  );
  const productStore = {
    products: productList,
    featuredProducts: computed(() => productList().slice(0, 4)),
    storeId: signal('tienda-1'),
    store: storeSignal,
    loading: signal(false),
    error: signal<string | null>(null),
    reload: vi.fn(),
    visibleSections: visibleSectionsSignal,
    about: aboutSignal,
    logoUrl: logoSignal,
    hero: heroSignal,
    heroView: heroSignal,
    categories: categoriesSignal,
    visibleCategories: visibleCategoriesSignal,
    policies: policiesSignal,
    policyBlocks: policyBlocksSignal,
    socials: socialsSignal,
    socialLinks: socialLinksSignal,
    background: signal<MediaBackgroundConfig | null>(null),
    backgroundMobile: signal<MediaBackgroundConfig | null>(null),
  };
  const cartStore = { addItem: vi.fn() };
  const wishlistStore = { isInWishlist: vi.fn(() => false), toggle: vi.fn() };
  const reviewsStore = {
    getAverageRating: vi.fn(() => 4),
    getReviewsByProductId: vi.fn(() => []),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const notification = { showSuccess: vi.fn() };
  const cartFly = { fly: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        { provide: ProductStore, useValue: productStore },
        { provide: CartStore, useValue: cartStore },
        { provide: WishlistStore, useValue: wishlistStore },
        { provide: ReviewsStore, useValue: reviewsStore },
        { provide: SeoService, useValue: seo },
        { provide: NotificationService, useValue: notification },
        { provide: CartFlyService, useValue: cartFly },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    productList.set(products);
    storeSignal.set(defaultStore);
    visibleSectionsSignal.set([
      'hero',
      'destacados',
      'categorias',
      'ofertas',
      'sobre_nosotros',
      'politicas',
      'contacto',
      'redes',
    ]);
    aboutSignal.set('');
    logoSignal.set(null);
    heroSignal.set({
      title: 'Tienda Demo',
      subtitle: 'Descripción de la tienda',
      ctaText: 'Explorar tienda',
      ctaUrl: '/tienda/tienda-1/shop',
    });
    policiesSignal.set({ envio: '', devolucion: '', privacidad: '' });
    socialsSignal.set([]);
    categoriesSignal.set(['All', 'Periféricos', 'Monitores']);
    productStore.loading.set(false);
    productStore.error.set(null);
    productStore.background.set(null);
    productStore.backgroundMobile.set(null);
    vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('debe derivar un máximo de cuatro productos destacados', async () => {
    const fixture = await setup();

    expect(fixture.componentInstance.featuredCards().map((card) => card.product.id)).toEqual([
      1, 2,
    ]);
    expect(fixture.componentInstance.featuredCards()[0].isInWishlist).toBe(false);
  });

  it('debe reintentar la carga después de un error', async () => {
    productStore.error.set('fallo de red');
    const fixture = await setup();

    fixture.componentInstance.retryLoad();

    expect(productStore.reload).toHaveBeenCalled();
  });

  it('debe delegar al store al añadir un producto al carrito', async () => {
    const fixture = await setup();

    fixture.componentInstance.onAddToCart(products[0]);

    expect(cartStore.addItem).toHaveBeenCalledWith(products[0]);
  });

  it('debe delegar al store al cambiar favoritos', async () => {
    const fixture = await setup();

    fixture.componentInstance.onToggleWishlist(products[0]);

    expect(wishlistStore.toggle).toHaveBeenCalledWith(products[0]);
  });

  it('debe renderizar solo las secciones configuradas visibles en su orden', async () => {
    visibleSectionsSignal.set(['sobre_nosotros', 'hero']);
    aboutSignal.set('Somos una tienda real');
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const sections = Array.from(host.querySelectorAll('[data-testid^="storefront-section-"]')).map(
      (element) => element.getAttribute('data-testid'),
    );

    expect(sections).toEqual(['storefront-section-sobre-nosotros', 'storefront-section-hero']);
    expect(host.textContent).toContain('Somos una tienda real');
  });

  it('debe usar el hero propio y el fallback del nombre de la tienda', async () => {
    heroSignal.set({
      title: 'Moda que se siente',
      subtitle: 'Nueva colección',
      ctaText: 'Ver catálogo',
      ctaUrl: '/tienda/tienda-1/shop',
    });
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="storefront-hero-title"]')?.textContent).toContain(
      'Moda que se siente',
    );
    expect(host.querySelector('[data-testid="storefront-hero-cta"]')?.textContent).toContain(
      'Ver catálogo',
    );
  });

  it('debe activar el hero multimedia y mostrar el producto destacado', async () => {
    productStore.background.set({
      ...EMPTY_MEDIA_BACKGROUND,
      objectId: 'bg-1',
      mediaType: 'imagen',
      url: 'https://cdn.test/hero.jpg',
      active: true,
    });
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(
      host
        .querySelector('[data-testid="storefront-section-hero"]')
        ?.classList.contains('storefront-hero--media'),
    ).toBe(true);
    expect(host.querySelector('[data-testid="storefront-hero-feature"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="storefront-hero-pin"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="storefront-hero-pin-secondary"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="storefront-hero-background-image"]')).not.toBeNull();
    productStore.background.set(null);
  });

  it('debe mostrar políticas, redes, contacto y categorías dinámicas', async () => {
    policiesSignal.set({ envio: 'Envío 24h', devolucion: '30 días', privacidad: '' });
    socialsSignal.set([{ red: 'instagram', url: 'https://instagram.com/tienda' }]);
    storeSignal.set({
      ...defaultStore,
      contactEmail: 'hola@tienda.test',
      contactPhone: '+505 8888 0000',
      address: 'Calle 1 #100',
      city: 'Managua',
      department: 'Managua',
      country: 'Nicaragua',
    });
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="storefront-policy-envio"]')?.textContent).toContain(
      'Envío 24h',
    );
    expect(host.querySelector('[data-testid="storefront-social-instagram"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="storefront-category-Periféricos"]')).not.toBeNull();
    expect(
      host.querySelector('[data-testid="storefront-contact-email"]')?.getAttribute('href'),
    ).toBe('mailto:hola@tienda.test');
    expect(
      host.querySelector('[data-testid="storefront-contact-phone"]')?.getAttribute('href'),
    ).toBe('tel:+505 8888 0000');
    expect(
      host.querySelector('[data-testid="storefront-contact-whatsapp"]')?.getAttribute('href'),
    ).toBe('https://wa.me/50588880000');
    expect(
      host.querySelector('[data-testid="storefront-contact-location"]')?.textContent,
    ).toContain('Managua, Managua, Nicaragua');
    expect(host.textContent).not.toContain('Diseño. Poder. Futuro.');
    expect(host.textContent).not.toContain('Laptops');
    expect(host.textContent).not.toContain('Smartphones');
    expect(host.textContent).not.toContain('Temporada 2026');
  });

  it('debe ocultar la sección de contacto si no hay descripción, contacto ni redes', async () => {
    storeSignal.set({ ...defaultStore, description: '' });
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="storefront-section-contacto"]')).toBeNull();
  });

  it('debe aplicar el SEO de la tienda', async () => {
    storeSignal.set({
      ...defaultStore,
      seoTitle: 'SEO Tienda',
      seoDescription: 'Desc SEO',
      seoImageUrl: 'https://cdn.test/seo.jpg',
    });
    await setup();

    expect(seo.setPage).toHaveBeenCalledWith(
      'SEO Tienda',
      'Desc SEO',
      undefined,
      'https://cdn.test/seo.jpg',
      'Tienda Demo',
    );
  });

  it('debe mostrar el estado de carga', async () => {
    productStore.loading.set(true);
    const fixture = await setup();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '[data-testid="storefront-home-loading"]',
      ),
    ).not.toBeNull();
  });

  it('debe mostrar error con acción de reintento', async () => {
    productStore.error.set('boom');
    const fixture = await setup();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Reintentar');
  });

  it('debe mostrar estado vacío cuando no hay productos', async () => {
    productList.set([]);
    const fixture = await setup();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Tienda sin productos');
  });
});
