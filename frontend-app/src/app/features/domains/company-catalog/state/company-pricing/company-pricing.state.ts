import type {
  CompanyPriceItem,
  CompanyPriceList,
  CompanyScale,
  CompanyTariff,
} from '../../models/company-pricing.model';

/** Estado de listas de precio, tarifas y escalas. */
export interface CompanyPricingState {
  lists: CompanyPriceList[];
  listsLoading: boolean;
  listsError: string | null;
  savingList: boolean;
  lastListSaved: CompanyPriceList | null;
  selectedListId: string | null;
  prices: CompanyPriceItem[];
  pricesLoading: boolean;
  pricesError: string | null;
  savingPrice: boolean;
  lastPriceSaved: CompanyPriceItem | null;
  lastPriceRemovedId: string | null;
  selectedItemId: string | null;
  tariffs: CompanyTariff[];
  tariffsLoading: boolean;
  tariffsError: string | null;
  savingTariff: boolean;
  lastTariffSaved: CompanyTariff | null;
  lastTariffRemovedId: string | null;
  scales: CompanyScale[];
  scalesLoading: boolean;
  scalesError: string | null;
  savingScale: boolean;
  lastScaleSaved: CompanyScale | null;
  lastScaleRemovedId: string | null;
}
