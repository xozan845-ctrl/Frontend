/** Zona horaria de los tests E2E (`R-E-13`) usada por Playwright y sus mocks. */
export const E2E_TIMEZONE = 'America/Mexico_City';

/**
 * Fecha local `YYYY-MM-DD` en la zona del navegador del test. Evita que el mock
 * use la zona del proceso de Node (UTC en CI) cuando el navegador ya está en otro día.
 */
export function localDateKey(now: Date = new Date(), timeZone = E2E_TIMEZONE): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const value = (type: 'year' | 'month' | 'day'): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}
