import type { HomePeriod } from '../models/company-home.model';

export const HOME_PERIOD_OPTIONS: readonly { value: HomePeriod; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: '7d', label: '7 días' },
  { value: '30d', label: '30 días' },
  { value: 'month', label: 'Mes' },
];
