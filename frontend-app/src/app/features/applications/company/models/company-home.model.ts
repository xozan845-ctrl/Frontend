export type HomePeriod = 'today' | '7d' | '30d' | 'month';

export type HomeSectionStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface HomeSection<T> {
  status: HomeSectionStatus;
  data: T | null;
  error: string | null;
}

export interface HomeCommercialTotals {
  orders: number;
  uniqueClients: number;
  sales: number;
  commissions: number;
  margin: number;
  averageTicket: number;
}

export interface HomeCommercialBusiness {
  id: string;
  name: string;
  orders: number;
  uniqueClients: number;
  sales: number;
  margin: number;
}

export interface HomeEvolutionPoint {
  period: string;
  orders: number;
  sales: number;
}

export interface HomeRetention {
  cohorts: number;
  clients: number;
  firstMonthPct: number;
}

export interface HomeCohortMonth {
  index: number;
  retentionPct: number;
}

export interface HomeCohort {
  period: string;
  clients: number;
  months: readonly HomeCohortMonth[];
}

export interface HomeCommercialData {
  totals: HomeCommercialTotals;
  evolution: readonly HomeEvolutionPoint[];
  businesses: readonly HomeCommercialBusiness[];
  retention: HomeRetention;
  cohorts: readonly HomeCohort[];
  updatedAt: string;
}

export interface HomeOrdersTotals {
  orders: number;
  paidOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  collectedSales: number;
  createdSales: number;
  averageTicket: number;
  uniqueClients: number;
}

export interface HomeOrdersStatus {
  status: string;
  orders: number;
  total: number;
}

export interface HomeOrdersDay {
  date: string;
  orders: number;
  sales: number;
  pending: number;
}

export interface HomeOrdersData {
  totals: HomeOrdersTotals;
  byStatus: readonly HomeOrdersStatus[];
  daily: readonly HomeOrdersDay[];
  updatedAt: string;
}

export interface HomeFinanceCategory {
  category: string;
  amount: number;
}

export interface HomeFinanceData {
  cashAvailable: number;
  cashBalance: number;
  banksTotal: number;
  banksCount: number;
  monthIncome: number;
  monthExpense: number;
  expensesMonth: number;
  expensesPending: number;
  purchasesMonth: number;
  purchasesPending: number;
  payablesPending: number;
  payablesOverdue: number;
  payablesOverdueCount: number;
  expensesByCategory: readonly HomeFinanceCategory[];
}

export interface HomeInventoryItem {
  name: string;
  sku: string;
  available: number;
}

export interface HomeInventoryData {
  totalSkus: number;
  outOfStock: number;
  stockUnits: number;
  outOfStockItems: readonly HomeInventoryItem[];
}

export interface HomeLogisticsData {
  total: number;
  inPreparation: number;
  inTransit: number;
  delivered: number;
  cancelled: number;
  returned: number;
}

export interface HomeTeamData {
  stores: number;
  pendingSettlements: number;
  settlementsAmount: number;
  latestSettlementCount: number;
}

export interface HomeAlert {
  id: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  link: string;
}

export interface HomeKpi {
  testId: string;
  label: string;
  value: number | string;
  money: boolean;
  hint: string;
  icon: string;
  tone: 'accent' | 'emerald' | 'amber' | 'red' | 'blue';
}

export interface HomeChartPoint {
  label: string;
  value: number;
  hint?: string;
}

export interface HomeDonutSegment {
  label: string;
  value: number;
  share: number;
}

export interface HomeDonutArc extends HomeDonutSegment {
  color: string;
  dasharray: string;
  dashoffset: string;
  displayShare: number;
}

export interface HomeChartCoordinate {
  x: number;
  y: number;
}

export interface HomeDonutData {
  segments: readonly HomeDonutSegment[];
  total: number;
}

export interface HomeCollectionGauge {
  percent: number;
  detail: string;
}

export interface HomeFinanceSources {
  movements: readonly import('@domains/finance/public-api').CashMovement[];
  accounts: readonly import('@domains/banks/public-api').BankAccount[];
  expenses: readonly import('@domains/expenses/public-api').ExpenseRecord[];
  purchases: readonly import('@domains/purchases/public-api').PurchaseRecord[];
  payables: readonly import('@domains/payables/public-api').PayableRecord[];
}

export type HomeSectionOutcome<T> = { ok: true; data: T } | { ok: false; error: string };

export interface CompanyHomeState {
  period: HomePeriod;
  refreshing: boolean;
  commercial: HomeSection<HomeCommercialData>;
  orders: HomeSection<HomeOrdersData>;
  finance: HomeSection<HomeFinanceData>;
  inventory: HomeSection<HomeInventoryData>;
  logistics: HomeSection<HomeLogisticsData>;
  team: HomeSection<HomeTeamData>;
}
