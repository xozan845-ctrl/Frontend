import { adaptDashboardSnapshot } from './logistica-dashboard.adapter';
import { adaptShipmentsFromBackend } from '../envio/envio.adapter';
import { adaptRutasFromBackend } from '../ruta/ruta.adapter';
import { adaptPersonalListFromBackend } from '../personal/personal.adapter';
import { adaptIncidenciasFromBackend } from '../incidencia/incidencia.adapter';
import { SHIPMENTS_FIXTURE } from '../fixtures/envio.fixture';
import { RUTAS_FIXTURE } from '../fixtures/ruta.fixture';
import { PERSONAL_FIXTURE } from '../fixtures/personal.fixture';
import { INCIDENCIAS_FIXTURE } from '../fixtures/incidencia.fixture';

describe('logistica-dashboard.contract', () => {
  it('debe construir el tablero desde las respuestas reales de Core Engine', () => {
    const data = adaptDashboardSnapshot({
      shipments: adaptShipmentsFromBackend(SHIPMENTS_FIXTURE),
      routes: adaptRutasFromBackend(RUTAS_FIXTURE),
      employees: adaptPersonalListFromBackend(PERSONAL_FIXTURE),
      incidents: adaptIncidenciasFromBackend(INCIDENCIAS_FIXTURE),
    });

    expect(data.deliveryTotal).toBeGreaterThan(0);
    expect(data.kpis).toHaveLength(4);
    expect(data.couriers[0]).toMatchObject({ name: 'Ana Pérez', routeLabel: 'Ruta Centro' });
    expect(data.routes[0]?.label).toBe('Ruta Centro');
    expect(data.vehicles).toHaveLength(1);
  });
});
