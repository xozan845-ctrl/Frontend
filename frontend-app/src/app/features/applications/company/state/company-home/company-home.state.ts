import type { CompanyHomeState, HomeSection } from '../../models/company-home.model';

export function initialSection<T>(): HomeSection<T> {
  return { status: 'idle', data: null, error: null };
}

export const initialCompanyHomeState: CompanyHomeState = {
  period: 'month',
  refreshing: false,
  commercial: initialSection(),
  orders: initialSection(),
  finance: initialSection(),
  inventory: initialSection(),
  logistics: initialSection(),
  team: initialSection(),
};
