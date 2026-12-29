/** `ClienteResponseDto` real de `GET /field/clientes`. */
export const CLIENTES_FIXTURE = [
  {
    id: 'cliente-1',
    nombre_completo: 'Farmacia Central',
    tipo_cliente: 'mayorista',
    email: 'contacto@farmacia.test',
    telefono: '+505 8888 1111',
    direccion_principal: 'Calle 1 #100',
    lat: 12.136,
    lng: -86.251,
    creado_en: '2026-10-21T10:00:00.000Z',
  },
  {
    id: 'cliente-2',
    nombre_completo: 'Bodega Norte',
    tipo_cliente: 'particular',
    email: null,
    telefono: '+505 7777 2222',
    direccion_principal: 'Carretera Norte km 5',
    lat: null,
    lng: null,
    creado_en: '2026-10-20T10:00:00.000Z',
  },
] as const;
