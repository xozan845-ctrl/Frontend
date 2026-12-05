import {
  adaptPriceItemFromBackend,
  adaptPriceItemsFromBackend,
  adaptPriceListFromBackend,
  adaptPriceListsFromBackend,
  adaptScaleFromBackend,
  adaptScalesFromBackend,
  adaptTariffFromBackend,
  adaptTariffsFromBackend,
  centsToPriceInput,
  priceItemToCreatePayload,
  priceItemToUpdatePayload,
  priceListToCreatePayload,
  priceListToUpdatePayload,
  priceToCents,
  scaleToPayload,
  tariffToPayload,
} from './company-pricing.adapter';
import type {
  CompanyPriceItemFormValue,
  CompanyPriceListFormValue,
} from '../../models/company-pricing.model';

const LIST_FORM: CompanyPriceListFormValue = {
  code: ' mayorista ',
  name: ' Mayorista ',
  description: ' Precio por volumen ',
  currency: 'nio',
  segmentCode: ' mayorista ',
  isDefault: true,
  active: true,
};

const PRICE_FORM: CompanyPriceItemFormValue = {
  itemId: 'item-1',
  fromQuantity: 1,
  toQuantity: 10,
  price: '1500.00',
};

describe('company-pricing.adapter', () => {
  it('normaliza una lista snake_case envuelta en data', () => {
    const list = adaptPriceListFromBackend({
      data: {
        id: 'l-1',
        empresa_id: 'e-1',
        codigo: 'mayorista',
        nombre: 'Mayorista',
        descripcion: 'Precio por volumen',
        moneda: 'NIO',
        segmento_codigo: 'mayorista',
        predeterminada: true,
        activo: true,
        creado_en: '2026-01-01T00:00:00.000Z',
        actualizado_en: '2026-01-02T00:00:00.000Z',
      },
    });

    expect(list).toMatchObject({
      id: 'l-1',
      companyId: 'e-1',
      code: 'mayorista',
      currency: 'NIO',
      isDefault: true,
      active: true,
    });
  });

  it('tolera camelCase y descarta listas sin id o código', () => {
    expect(
      adaptPriceListFromBackend({
        id: 'l-2',
        companyId: 'e-1',
        code: 'minorista',
        name: 'Minorista',
        currency: 'USD',
        isDefault: false,
      }),
    ).toMatchObject({ code: 'minorista', currency: 'USD', active: true });
    expect(adaptPriceListFromBackend({ id: 'l-3' })).toBeNull();
    expect(adaptPriceListFromBackend(null)).toBeNull();
    expect(adaptPriceListsFromBackend({ data: [null, { id: 'l-4' }] })).toEqual([]);
  });

  it('normaliza precios, rangos y centavos', () => {
    const price = adaptPriceItemFromBackend({
      data: {
        id: 'pr-1',
        empresa_id: 'e-1',
        lista_id: 'l-1',
        item_id: 'item-1',
        desde_cantidad: '1',
        hasta_cantidad: null,
        precio_cents: '150000',
      },
    });

    expect(price).toMatchObject({
      id: 'pr-1',
      listId: 'l-1',
      itemId: 'item-1',
      fromQuantity: 1,
      toQuantity: null,
      priceCents: 150000,
    });
  });

  it('tolera camelCase y descarta precios sin item', () => {
    expect(
      adaptPriceItemFromBackend({
        id: 'pr-2',
        itemId: 'item-2',
        listId: null,
        fromQuantity: 2,
        toQuantity: 5,
        priceCents: 99,
      }),
    ).toMatchObject({ listId: null, fromQuantity: 2, toQuantity: 5, priceCents: 99 });
    expect(adaptPriceItemFromBackend({ id: 'pr-3' })).toBeNull();
    expect(adaptPriceItemsFromBackend([null, { id: 'pr-4' }])).toEqual([]);
  });

  it('construye payloads normalizados', () => {
    expect(priceListToCreatePayload(LIST_FORM)).toEqual({
      codigo: 'mayorista',
      nombre: 'Mayorista',
      descripcion: 'Precio por volumen',
      moneda: 'NIO',
      segmento_codigo: 'mayorista',
      predeterminada: true,
    });
    expect(priceListToUpdatePayload(LIST_FORM)).toMatchObject({ activo: true });
    expect(priceItemToCreatePayload(PRICE_FORM)).toEqual({
      item_id: 'item-1',
      desde_cantidad: 1,
      hasta_cantidad: 10,
      precio_cents: 150000,
    });
    expect(priceItemToUpdatePayload(PRICE_FORM)).toEqual({
      desde_cantidad: 1,
      hasta_cantidad: 10,
      precio_cents: 150000,
    });
  });

  it('convierte importes entre UI y centavos', () => {
    expect(priceToCents('1500,50')).toBe(150050);
    expect(priceToCents('abc')).toBe(0);
    expect(centsToPriceInput(150050)).toBe('1500.50');
    expect(centsToPriceInput(-1)).toBe('0.00');
  });

  it('normaliza tarifas y descarta inválidas', () => {
    const tariff = adaptTariffFromBackend({
      data: {
        id: 't-1',
        empresa_id: 'e-1',
        item_id: 'item-1',
        desde: '2026-12-20',
        hasta: '2026-12-31',
        precio_cents: 25000,
      },
    });
    expect(tariff).toMatchObject({
      id: 't-1',
      itemId: 'item-1',
      from: '2026-12-20',
      to: '2026-12-31',
      priceCents: 25000,
    });
    expect(adaptTariffFromBackend({ id: 't-2' })).toBeNull();
    expect(adaptTariffsFromBackend({ data: [null, { id: 't-3' }] })).toEqual([]);
  });

  it('normaliza escalas y descarta inválidas', () => {
    const scale = adaptScaleFromBackend({
      data: {
        id: 's-1',
        empresa_id: 'e-1',
        item_id: 'item-1',
        desde_cantidad: 10,
        hasta_cantidad: 20,
        precio_cents: 150000,
      },
    });
    expect(scale).toMatchObject({ id: 's-1', itemId: 'item-1', fromQuantity: 10, toQuantity: 20 });
    expect(adaptScaleFromBackend({ id: 's-2' })).toBeNull();
    expect(adaptScalesFromBackend([null, { id: 's-3' }])).toEqual([]);
  });

  it('construye payloads de tarifas y escalas', () => {
    expect(tariffToPayload({ from: '2026-12-20', to: '2026-12-31', price: '250.00' })).toEqual({
      desde: '2026-12-20',
      hasta: '2026-12-31',
      precio_cents: 25000,
    });
    expect(scaleToPayload({ fromQuantity: 10, toQuantity: 20, price: '1500' })).toEqual({
      desde_cantidad: 10,
      hasta_cantidad: 20,
      precio_cents: 150000,
    });
  });
});
