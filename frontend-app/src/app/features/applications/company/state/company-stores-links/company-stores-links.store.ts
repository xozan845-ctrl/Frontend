import { computed, inject } from '@angular/core';
import { signalStore, withComputed } from '@ngrx/signals';
import {
  CompanyPortalStore,
  buildStoreMapLinks,
  buildStoreWhatsAppUrl,
} from '@domains/company-sales/public-api';
import { CompanyStore } from '../company/company.store';

/**
 * Derivados de contacto para las tarjetas de tiendas (R-ST-3): enlaces de
 * mapas y WhatsApp por tienda, usando la ubicación/teléfono de la empresa como
 * respaldo cuando la tienda no los trae.
 */
export const CompanyStoresLinksStore = signalStore(
  withComputed(
    (
      _store,
      portal = inject(CompanyPortalStore),
      companyProfile = inject(CompanyStore, { optional: true }),
    ) => {
      const fallbackLocation = computed(() => {
        const company = companyProfile?.company() ?? null;
        return company
          ? {
              address: company.address,
              city: company.city,
              department: company.department,
              country: company.country,
            }
          : undefined;
      });

      const companyPhone = computed(() => companyProfile?.company()?.phone);

      return {
        /** Enlaces de mapas por tienda; usa la ubicación de la empresa como respaldo. */
        storeMapLinks: computed(
          () =>
            new Map(
              portal
                .stores()
                .map((store) => [store.id, buildStoreMapLinks(store, fallbackLocation())]),
            ),
        ),
        /** Enlaces de WhatsApp por tienda; usa el teléfono de la empresa como respaldo. */
        storeWhatsAppUrls: computed(
          () =>
            new Map(
              portal
                .stores()
                .map((store) => [
                  store.id,
                  buildStoreWhatsAppUrl(store.name, store.phone, companyPhone()),
                ]),
            ),
        ),
      };
    },
  ),
);
