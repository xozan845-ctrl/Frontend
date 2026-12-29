import { unwrapApiListResponse } from '@core/models/api-response.dto';
import type {
  BankAccount,
  BankAccountType,
  CreateBankAccountPayload,
} from '../../models/bank.model';

const TYPE_VALUES: readonly BankAccountType[] = ['ahorro', 'corriente', 'wallet'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function fromCents(value: unknown): number {
  const parsed = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed) || parsed < 0) return -1;
  return Math.round(parsed) / 100;
}

function toCents(value: number): number {
  return Math.round(value * 100);
}

function isType(value: unknown): value is BankAccountType {
  return typeof value === 'string' && TYPE_VALUES.includes(value as BankAccountType);
}

/** Normaliza una cuenta bancaria de `/comercio/bancos-cuentas`. */
export function adaptBankAccountFromBackend(raw: unknown): BankAccount | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  const bank = toText(raw['bank']);
  const alias = toText(raw['alias']);
  const accountNumber = toText(raw['accountNumber']);
  const balance = fromCents(raw['balanceCents']);
  if (!id || !bank || !alias || !accountNumber || !isType(raw['type']) || balance < 0) return null;
  return { id, bank, alias, accountNumber, type: raw['type'], balance };
}

/** Normaliza una lista de cuentas bancarias. */
export function adaptBankAccountsFromBackend(response: unknown): BankAccount[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptBankAccountFromBackend(raw))
    .filter((account): account is BankAccount => account !== null);
}

/** Payload de alta o edición de cuenta bancaria. */
export function bankAccountToPayload(payload: CreateBankAccountPayload): Record<string, unknown> {
  return {
    bank: payload.bank.trim(),
    alias: payload.alias.trim(),
    accountNumber: payload.accountNumber.trim(),
    type: payload.type,
    balanceCents: toCents(payload.balance),
  };
}
