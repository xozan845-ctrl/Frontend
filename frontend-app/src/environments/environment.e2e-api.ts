import { DEFAULT_API_CONFIG, type ApiConfiguration } from '../app/core/config/api.config';
/** Contratos HTTP reales del cliente contra fixtures Playwright, sin backend externo. */
export const environment = {
  production: false,
  appVersion: '1.27.0',
  frontendUrl: 'http://localhost:4319',
  apiUrl: '/api/v2',
  aiScraperUrl: '/ai-api',
  apiConfig: { ...DEFAULT_API_CONFIG, dataSource: 'api' } as ApiConfiguration,
};
