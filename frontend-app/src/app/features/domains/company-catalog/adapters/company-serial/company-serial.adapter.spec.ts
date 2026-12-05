import {
  adaptSerializationStateFromBackend,
  adaptSerialUnitFromBackend,
  adaptSerialUnitsFromBackend,
  buildSerialUnitView,
  serialUnitToCreatePayload,
  serialUnitToUpdatePayload,
} from './company-serial.adapter';
import type { CompanySerialUnitFormValue } from '../../models/company-serial.model';

const FORM: CompanySerialUnitFormValue = {
  serial: ' SN-2026-0001 ',
  imei: '356789012345678',
  locationId: '',
  status: 'disponible',
};

describe('company-serial.adapter', () => {
  it('normaliza una unidad serializada', () => {
    const unit = adaptSerialUnitFromBackend({
      data: {
        id: 'u-1',
        empresa_id: 'e-1',
        item_id: 'p-1',
        serial: 'SN-2026-0001',
        imei: '356789012345678',
        estado: 'disponible',
        metadata: {},
        creado_en: '2026-01-01T00:00:00.000Z',
        actualizado_en: '2026-01-01T00:00:00.000Z',
      },
    });

    expect(unit).toMatchObject({
      id: 'u-1',
      itemId: 'p-1',
      serial: 'SN-2026-0001',
      status: 'disponible',
    });
  });

  it('descarta unidades sin serial y tolera listas corruptas', () => {
    expect(adaptSerialUnitFromBackend({ id: 'u-1' })).toBeNull();
    expect(adaptSerialUnitsFromBackend({ data: [null, { id: 'u-2' }] })).toEqual([]);
  });

  it('normaliza el estado de serialización', () => {
    expect(adaptSerializationStateFromBackend({ data: { track_serial: true } })).toBe(true);
    expect(adaptSerializationStateFromBackend({ data: { item_id: 'p-1' } })).toBeNull();
  });

  it('construye payloads y la fila', () => {
    expect(serialUnitToCreatePayload(FORM)).toEqual({
      serial: 'SN-2026-0001',
      imei: '356789012345678',
      ubicacion_id: null,
      metadata: {},
    });
    expect(serialUnitToUpdatePayload({ ...FORM, status: 'vendido' })).toMatchObject({
      estado: 'vendido',
    });
    expect(
      buildSerialUnitView({
        id: 'u-1',
        companyId: 'e-1',
        itemId: 'p-1',
        serial: 'SN-1',
        imei: '',
        locationId: null,
        status: 'vendido',
        metadata: {},
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }).statusLabel,
    ).toBe('Vendido');
  });
});
