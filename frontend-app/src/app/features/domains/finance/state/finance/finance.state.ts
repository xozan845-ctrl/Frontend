import type {
  CashClosure,
  CashMovement,
  CashPaymentMethod,
  CashPeriod,
  CashTransfer,
  PettyCashFund,
  PettyCashMovement,
} from '../../models/finance.model';

/** Filtros de la tabla de movimientos que viven en el store. */
export interface CashFiltersState {
  period: CashPeriod;
  search: string;
  page: number;
}

export interface FinanceState {
  cash: CashMovement[];
  /** Movimientos derivados de ventas; no se persisten. */
  externalCash: CashMovement[];
  methods: CashPaymentMethod[];
  closures: CashClosure[];
  pettyFund: PettyCashFund;
  pettyMovements: PettyCashMovement[];
  transfers: CashTransfer[];
  filters: CashFiltersState;
}
