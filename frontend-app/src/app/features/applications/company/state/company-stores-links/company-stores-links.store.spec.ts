import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import type { CompanyStore as TenantStore } from '@domains/company-sales/public-api';
import { CompanyStore } from '../company/company.store';
import { CompanyStoresLinksStore } from './company-stores-links.store';

const store: TenantStore = {
  id: 'tienda-1',
  companyId: 'empresa-1',
  ownerUserId: 'user-1',
  sellerId: 'vendedor-1',
  name: 'Tienda Centro',
  description: 'Sucursal central',
  address: 'Calle 1 #100',
  city: 'Managua',
  participationPercentage: 100,
  createdAt: '2026-10-21T10:00:00.000Z',
};

function setup(company: Record<string, string> | null = null) {
  const stores = signal<TenantStore[]>([store]);
  const companySignal = signal(company);
  TestBed.configureTestingModule({
    providers: [
      CompanyStoresLinksStore,
      {
        provide: CompanyPortalStore,
        useValue: { stores: stores.asReadonly() },
      },
      {
        provide: CompanyStore,
        useValue: { company: companySignal.asReadonly() },
      },
    ],
  });
  return {
    links: TestBed.inject(CompanyStoresLinksStore),
    stores,
    companySignal,
  };
}

describe('CompanyStoresLinksStore', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('debe derivar enlaces de mapas y WhatsApp desde los datos de la tienda', () => {
    const { links } = setup();
    const map = links.storeMapLinks().get('tienda-1');
    const whatsapp = links.storeWhatsAppUrls().get('tienda-1');

    expect(map?.googleMapsUrl).toContain(encodeURIComponent('Calle 1 #100, Managua'));
    expect(map?.wazeUrl).toContain(encodeURIComponent('Calle 1 #100, Managua'));
    expect(whatsapp).toBe(
      `https://wa.me/?text=${encodeURIComponent('Hola, quiero información sobre la tienda Tienda Centro.')}`,
    );
  });

  it('debe usar ubicación y teléfono de la empresa como respaldo', () => {
    const { links, stores } = setup({
      address: 'Carretera Norte km 5',
      phone: '+505 7777-2222',
    });
    stores.set([
      {
        ...store,
        id: 'tienda-sin-ubicacion',
        name: 'Tienda Norte',
        address: undefined,
        city: undefined,
      },
    ]);
    const map = links.storeMapLinks().get('tienda-sin-ubicacion');
    const whatsapp = links.storeWhatsAppUrls().get('tienda-sin-ubicacion');

    expect(map?.googleMapsUrl).toContain(encodeURIComponent('Carretera Norte km 5'));
    expect(whatsapp).toContain('https://wa.me/50577772222?text=');
  });

  it('debe recalcular cuando cambian las tiendas o el perfil de empresa', () => {
    const { links, stores, companySignal } = setup();
    stores.set([{ ...store, id: 'tienda-2', name: 'Sucursal Norte' }]);
    companySignal.set({ phone: '+505 8888-0001' });

    expect(links.storeMapLinks().has('tienda-2')).toBe(true);
    expect(links.storeWhatsAppUrls().get('tienda-2')).toContain('https://wa.me/50588880001?text=');
  });
});
