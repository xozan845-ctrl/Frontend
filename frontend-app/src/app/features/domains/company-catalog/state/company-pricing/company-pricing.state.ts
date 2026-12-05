import type { CompanyPriceItem, CompanyPriceList } from '../../models/company-pricing.model';

/** Estado de listas de precio y sus precios por producto. */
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
}
