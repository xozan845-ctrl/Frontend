import { inject } from '@angular/core';
import { signalStore, withState, withMethods, withComputed, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { switchMap, tap, catchError } from 'rxjs/operators';
import { PRODUCT_REPOSITORY } from '../../repositories/product.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import { FILTER_CATEGORIES } from '../../constants/categories.constants';
import {
  DEFAULT_STORE_SECTIONS,
  DEFAULT_STORE_THEME,
  EMPTY_STORE_POLICIES,
  STORE_SOCIAL_ICONS,
  isExternalStoreUrl,
  isSafeStoreUrl,
} from '../../constants/storefront.constants';
import type { ProductState } from './product.state';

const initialState: ProductState = {
  store: null,
  storeId: null,
  products: [],
  selectedProduct: null,
  loading: false,
  error: null,
  selectedCategory: 'All',
  priceMin: null,
  priceMax: null,
  sortOption: 'default',
  currentPage: 1,
  pageSize: 12,
};

export const ProductStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(
    ({
      store,
      storeId,
      products,
      selectedCategory,
      priceMin,
      priceMax,
      sortOption,
      currentPage,
      pageSize,
    }) => {
      const theme = () => store()?.theme ?? DEFAULT_STORE_THEME;
      const template = () => store()?.template ?? 'clasica';
      const background = () => store()?.background ?? null;
      const backgroundMobile = () => store()?.backgroundMobile ?? null;
      const logoUrl = () => store()?.logoUrl ?? null;
      const announcement = () => {
        const current = store();
        return current?.announcementActive && current.announcement?.trim()
          ? current.announcement.trim()
          : '';
      };
      const announcementLink = () => store()?.announcementLink ?? '';
      const about = () => store()?.about?.trim() ?? '';
      const policies = () => store()?.policies ?? EMPTY_STORE_POLICIES;
      const hasPolicies = () => {
        const current = policies();
        return Boolean(
          (current.envio ?? '').trim() ||
          (current.devolucion ?? '').trim() ||
          (current.privacidad ?? '').trim(),
        );
      };
      const socials = () => store()?.socials ?? [];
      const visibleSections = () => {
        const current = store();
        const configured = current?.sections ?? [];
        if (configured.length > 0) {
          return [...configured]
            .filter((section) => section.visible)
            .sort((a, b) => a.orden - b.orden)
            .map((section) => section.tipo);
        }
        const selected = current?.template ?? 'clasica';
        return [...DEFAULT_STORE_SECTIONS[selected]];
      };
      const hero = () => {
        const current = store();
        const id = storeId() ?? '';
        return {
          title: current?.heroTitle?.trim() || current?.name || '',
          subtitle: current?.heroSubtitle?.trim() || current?.description || '',
          ctaText: current?.heroCtaText?.trim() || 'Explorar tienda',
          ctaUrl: current?.heroCtaUrl?.trim() || `/tienda/${id}/shop`,
        };
      };

      const categories = () => {
        const prods = products();
        const dynamic = Array.from(
          new Set(prods.map((p) => p.category).filter((c) => Boolean(c && c.trim()))),
        );
        return dynamic.length > 0 ? ['All', ...dynamic] : [...FILTER_CATEGORIES];
      };

      const visibleCategories = () => categories().filter((category) => category !== 'All');

      const policyBlocks = () => {
        const current = policies();
        return [
          { key: 'envio', title: 'Envíos', text: current.envio.trim() },
          { key: 'devolucion', title: 'Devoluciones', text: current.devolucion.trim() },
          { key: 'privacidad', title: 'Privacidad', text: current.privacidad.trim() },
        ].filter((block) => block.text);
      };

      const socialLinks = () =>
        socials().map((social) => ({
          ...social,
          icon: STORE_SOCIAL_ICONS[social.red] ?? 'fa-solid fa-link',
        }));

      const heroView = () => {
        const currentHero = hero();
        const safe = isSafeStoreUrl(currentHero.ctaUrl);
        const ctaUrl = safe ? currentHero.ctaUrl.trim() : `/tienda/${storeId() ?? ''}/shop`;
        return {
          ...currentHero,
          ctaUrl,
          external: safe && isExternalStoreUrl(ctaUrl),
        };
      };

      const filteredProducts = () => {
        let prods = products();
        const cat = selectedCategory();
        if (cat !== 'All') {
          prods = prods.filter((p) => p.category.toLowerCase().includes(cat.toLowerCase()));
        }
        const min = priceMin();
        const max = priceMax();
        if (min !== null && min > 0) {
          prods = prods.filter((p) => p.price >= min);
        }
        if (max !== null && max > 0) {
          prods = prods.filter((p) => p.price <= max);
        }
        const sort = sortOption();
        switch (sort) {
          case 'price-asc':
            return [...prods].sort((a, b) => a.price - b.price);
          case 'price-desc':
            return [...prods].sort((a, b) => b.price - a.price);
          case 'name-asc':
            return [...prods].sort((a, b) => a.name.localeCompare(b.name));
          case 'name-desc':
            return [...prods].sort((a, b) => b.name.localeCompare(a.name));
          default:
            return prods;
        }
      };

      const paginatedProducts = () => {
        const items = filteredProducts();
        const start = (currentPage() - 1) * pageSize();
        return items.slice(start, start + pageSize());
      };

      const totalPages = () => Math.max(1, Math.ceil(filteredProducts().length / pageSize()));

      return {
        totalProducts: () => products().length,
        featuredProducts: () => products().slice(0, 4),
        categories,
        filteredProducts,
        paginatedProducts,
        totalPages,
        theme,
        template,
        background,
        backgroundMobile,
        logoUrl,
        announcement,
        announcementLink,
        about,
        policies,
        hasPolicies,
        socials,
        visibleSections,
        hero,
        heroView,
        visibleCategories,
        policyBlocks,
        socialLinks,
      };
    },
  ),
  withMethods(
    (
      store,
      productRepo = inject(PRODUCT_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      /**
       * Carga la tienda y sus ofertas (`R-ST-5`). El resolver de ruta la dispara
       * antes de activar las páginas; estas muestran su estado de carga.
       */
      const loadStore = rxMethod<string>(
        pipe(
          tap((storeId) => patchState(store, { loading: true, error: null, storeId })),
          switchMap((storeId) =>
            productRepo.getStorefront(storeId).pipe(
              tap(({ store: tienda, products }) =>
                patchState(store, {
                  store: tienda,
                  storeId,
                  products,
                  loading: false,
                  currentPage: 1,
                }),
              ),
              catchError((err: Error) => {
                const message = err.message || 'Error al cargar la tienda';
                patchState(store, { store: null, products: [], error: message, loading: false });
                notificationService.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      );

      return {
        loadStore,
        /** Selecciona un producto ya cargado del storefront (sin volver a pedirlo). */
        selectProduct(id: string | number) {
          const found = store.products().find((p) => String(p.id) === String(id)) ?? null;
          patchState(store, { selectedProduct: found });
        },
        clearSelectedProduct() {
          patchState(store, { selectedProduct: null });
        },
        setSelectedCategory(selectedCategory: string) {
          patchState(store, { selectedCategory, currentPage: 1 });
        },
        setPriceMin(priceMin: number | null) {
          patchState(store, { priceMin, currentPage: 1 });
        },
        setPriceMax(priceMax: number | null) {
          patchState(store, { priceMax, currentPage: 1 });
        },
        setSortOption(sortOption: string) {
          patchState(store, { sortOption });
        },
        setPage(page: number) {
          const clampedPage = Math.max(1, Math.min(page, store.totalPages()));
          patchState(store, { currentPage: clampedPage });
        },
        clearFilters() {
          patchState(store, {
            selectedCategory: 'All',
            priceMin: null,
            priceMax: null,
            sortOption: 'default',
            currentPage: 1,
          });
        },
      };
    },
  ),
  withMethods((store) => ({
    /** Recarga el storefront actual (reintentos). */
    reload(): void {
      const id = store.storeId();
      if (id) store.loadStore(id);
    },
  })),
);
