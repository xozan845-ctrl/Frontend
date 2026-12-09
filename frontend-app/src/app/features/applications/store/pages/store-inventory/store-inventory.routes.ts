import { Routes } from '@angular/router';
import { CATALOG_PRODUCT_REPOSITORY, CatalogProductService } from '@domains/catalog/public-api';
import { VENDOR_OFFER_REPOSITORY, VendorOfferService } from '@domains/store-sales/public-api';
import { StoreInventoryStore } from '../../state/store-inventory/store-inventory.store';

/** Rutas lazy de inventario/ofertas de la tienda. */
export const STORE_INVENTORY_ROUTES: Routes = [
  {
    path: '',
    providers: [
      StoreInventoryStore,
      { provide: VENDOR_OFFER_REPOSITORY, useClass: VendorOfferService },
      { provide: CATALOG_PRODUCT_REPOSITORY, useClass: CatalogProductService },
    ],
    loadComponent: () => import('./store-inventory.component'),
  },
];
