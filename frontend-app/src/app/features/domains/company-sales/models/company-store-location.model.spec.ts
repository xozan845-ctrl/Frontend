import { buildStoreMapLinks } from './company-store-location.model';

describe('buildStoreMapLinks', () => {
  it('debe construir enlaces encodificados con la dirección de la tienda', () => {
    const links = buildStoreMapLinks({
      name: 'Tienda Centro',
      address: 'Calle 1 #100',
      city: 'Managua',
      department: 'Managua',
    });

    const query = encodeURIComponent('Calle 1 #100, Managua');
    expect(links).toEqual({
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${query}`,
      wazeUrl: `https://www.waze.com/ul?q=${query}&navigate=yes`,
    });
  });

  it('debe priorizar las coordenadas de la tienda cuando existen', () => {
    const links = buildStoreMapLinks({
      name: 'Tienda Centro',
      address: 'Calle 1 #100',
      latitude: 12.136,
      longitude: -86.251,
    });

    expect(links).toEqual({
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=12.136,-86.251',
      wazeUrl: 'https://www.waze.com/ul?ll=12.136,-86.251&navigate=yes',
    });
  });

  it('debe usar la ubicación de la empresa como respaldo si la tienda no tiene dirección', () => {
    const links = buildStoreMapLinks(
      { name: 'Tienda Norte' },
      { address: 'Carretera Norte km 5', city: 'Managua' },
    );

    const query = encodeURIComponent('Carretera Norte km 5, Managua');
    expect(links?.googleMapsUrl).toContain(query);
    expect(links?.wazeUrl).toContain(query);
  });

  it('debe buscar por el nombre de la tienda cuando no hay ubicación', () => {
    const links = buildStoreMapLinks({ name: 'Tienda Centro' });

    expect(links?.googleMapsUrl).toBe(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Tienda Centro')}`,
    );
    expect(links?.wazeUrl).toBe(
      `https://www.waze.com/ul?q=${encodeURIComponent('Tienda Centro')}&navigate=yes`,
    );
  });

  it('debe devolver null cuando no hay nombre, dirección ni coordenadas', () => {
    expect(buildStoreMapLinks({ name: '   ' })).toBeNull();
    expect(buildStoreMapLinks({ name: 'Tienda', latitude: 120, longitude: -86 }, {})).toEqual({
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Tienda')}`,
      wazeUrl: `https://www.waze.com/ul?q=${encodeURIComponent('Tienda')}&navigate=yes`,
    });
  });
});
