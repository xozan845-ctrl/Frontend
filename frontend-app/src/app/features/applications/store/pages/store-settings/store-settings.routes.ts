import { Routes } from '@angular/router';
import { STORAGE_REPOSITORY, StorageService } from '@domains/file-storage/public-api';
import {
  VENDOR_STORE_PROFILE_REPOSITORY,
  VendorStoreProfileService,
} from '@domains/store-sales/public-api';
import { StoreSettingsStore } from '../../state/store-settings/store-settings.store';

/** Rutas lazy de ajustes de la tienda. */
export const STORE_SETTINGS_ROUTES: Routes = [
  {
    path: '',
    providers: [
      StoreSettingsStore,
      { provide: VENDOR_STORE_PROFILE_REPOSITORY, useClass: VendorStoreProfileService },
      { provide: STORAGE_REPOSITORY, useClass: StorageService },
    ],
    loadComponent: () => import('./store-settings.component'),
  },
];
