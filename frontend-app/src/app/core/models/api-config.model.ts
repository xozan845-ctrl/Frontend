/** Contrato de configuración del API (tipos puros). */
export interface ApiEndpointsConfig {
  products: string;
  companyServices: string;
  catalogInventorySettings: string;
  catalogImport: string;
  catalogScan: string;
  catalogCombos: string;
  catalogPromotions: string;
  catalogPriceLists: string;
  catalogCoupons: string;
  catalogSeries: string;
  catalogMovements: string;
  storefront: string;
  auth: string;
  orders: string;
  cart: string;
  vendor: string;
  companies: string;
  logisticsCompanies: string;
  inventory: string;
  inventoryLocations: string;
  shipments: string;
  adminShipments: string;
  companyShipments: string;
  adminStorage: string;
  field: string;
  storage: string;
  companyStores: string;
  companySales: string;
  commerceSuppliers: string;
  commercePurchases: string;
  commerceOrders: string;
  commerceDocumentSettings: string;
  commerceExpenses: string;
  commerceBanks: string;
  commercePayables: string;
  commerceClients: string;
  financeInvoices: string;
  financeFiscalConfig: string;
  storeReviews: string;
  buyerReviews: string;
  financeJurisdictions: string;
  financeDeclarations: string;
  financeAccounts: string;
  financeJournal: string;
  financeLedger: string;
  financeDashboard: string;
  financeProjections: string;
  financeBreakEven: string;
  analyticsBusiness: string;
  analyticsCohorts: string;
  companySettlements: string;
  companyBusinessReports: string;
  commerceCashMovements: string;
  commercePaymentMethods: string;
  commerceCashClosures: string;
  commercePettyFund: string;
  commercePettyMovements: string;
  commerceCashTransfers: string;
  /** Configuración pública del sitio (branding y fondo de plataforma). */
  siteConfig: string;
}

export interface ApiConfiguration {
  dataSource: 'api' | 'mock';
  authType: 'bearer' | 'cookie';
  withCredentials?: boolean;
  endpoints: ApiEndpointsConfig;
}
