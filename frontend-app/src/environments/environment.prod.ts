import { ApiConfiguration, DEFAULT_API_CONFIG } from '../app/core/config/api.config';

export const environment = {
  production: true,
  appVersion: '1.26.0',
  frontendUrl: 'https://kb-coleccion-internacional-ni.web.app',
  // Gateway público v2 con Bearer; el proxy Basic se retiró en Core Engine.
  // Ver docs/api-proxy.md y ADR-85.
  apiUrl: 'https://api.kbcoleccion.com/api/v2',
  // Endpoint público del backend de IA `ai_scraper_executor`. Backend independiente:
  // basta con fijar aquí su URL y habilitar el CORS en el backend
  // (`CORS_ORIGINS=<origen del frontend>`). Sustituir por la URL real de producción.
  aiScraperUrl: '',
  apiConfig: {
    ...DEFAULT_API_CONFIG,
    dataSource: 'api',
  } as ApiConfiguration,
};
