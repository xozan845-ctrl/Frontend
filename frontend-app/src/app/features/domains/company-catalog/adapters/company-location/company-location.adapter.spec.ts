import {
  adaptLocationFromBackend,
  adaptLocationsFromBackend,
  adaptLocationStockFromBackend,
  adaptLocationStockListFromBackend,
  locationToCreatePayload,
  locationToUpdatePayload,
  transferToPayload,
} from './company-location.adapter';
import type {
  CompanyLocationFormValue,
  CompanyTransferFormValue,
} from '../../models/company-location.model';

const FORM: CompanyLocationFormValue = {
  code: ' BOD-01 ',
  name: ' Bodega central ',
  type: 'bodega',
  address: ' Managua ',
  isDefault: true,
  active: true,
};

const TRANSFER: CompanyTransferFormValue = {
  itemId: 'p-1',
  originId: 'loc-1',
  destinationId: 'loc-2',
  quantity: 3,
};

describe('company-location.adapter', () => {
  it('normaliza una ubicación snake_case', () => {
    const location = adaptLocationFromBackend({
      data: {
        id: 'loc-1',
        empresa_id: 'e-1',
        negocio_id: null,
        codigo: 'BOD-01',
        nombre: 'Bodega central',
        tipo: 'bodega',
        direccion: 'Managua',
        predeterminada: true,
        activo: true,
        creado_en: '2026-01-01T00:00:00.000Z',
      },
    });

    expect(location).toMatchObject({
      id: 'loc-1',
      code: 'BOD-01',
      type: 'bodega',
      isDefault: true,
      businessId: null,
    });
  });

  it('tolera camelCase y descarta ubicaciones inválidas', () => {
    expect(
      adaptLocationFromBackend({ id: 'loc-2', code: 'SUC-01', name: 'Sucursal', type: 'otro' }),
    ).toMatchObject({ code: 'SUC-01', type: 'otro' });
    expect(adaptLocationFromBackend({ id: 'loc-3' })).toBeNull();
    expect(adaptLocationsFromBackend({ data: [null, { id: 'loc-4' }] })).toEqual([]);
  });

  it('normaliza filas de stock', () => {
    const row = adaptLocationStockFromBackend({
      ubicacion_id: 'loc-1',
      ubicacion_codigo: 'BOD-01',
      ubicacion_nombre: 'Bodega',
      item_id: 'p-1',
      sku: 'SKU-1',
      nombre: 'Producto',
      stock: '5',
      stock_total: '15',
    });

    expect(row).toMatchObject({
      locationId: 'loc-1',
      itemId: 'p-1',
      stock: 5,
      totalStock: 15,
    });
    expect(adaptLocationStockFromBackend({ item_id: 'p-1' })).toBeNull();
    expect(adaptLocationStockListFromBackend([{ item_id: 'p-1' }])).toEqual([]);
  });

  it('construye payloads', () => {
    expect(locationToCreatePayload(FORM)).toEqual({
      codigo: 'BOD-01',
      nombre: 'Bodega central',
      tipo: 'bodega',
      direccion: 'Managua',
      predeterminada: true,
    });
    expect(locationToUpdatePayload(FORM)).toMatchObject({ activo: true });
    expect(transferToPayload(TRANSFER)).toEqual({
      item_id: 'p-1',
      origen_id: 'loc-1',
      destino_id: 'loc-2',
      cantidad: 3,
    });
  });
});
