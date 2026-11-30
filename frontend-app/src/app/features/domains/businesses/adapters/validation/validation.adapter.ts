import type { JsonValue } from '../../models/business-manifest.model';

export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Contrato de negocio inválido: se esperaba un objeto.');
  return value as Record<string, unknown>;
}

export function unwrap(value: unknown): unknown {
  const record = object(value);
  return record['data'] ?? record;
}

export function text(value: unknown): string {
  if (typeof value !== 'string' || !value.trim())
    throw new Error('Contrato de negocio inválido: texto obligatorio.');
  return value;
}

export function uuid(value: unknown): string {
  const result = text(value);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(result))
    throw new Error('Contrato de negocio inválido: identificador no válido.');
  return result;
}

export function positiveInteger(value: unknown): number {
  const result = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof result !== 'number' || !Number.isSafeInteger(result) || result < 1)
    throw new Error('Contrato de negocio inválido: versión no válida.');
  return result;
}

export function bool(value: unknown): boolean {
  if (typeof value !== 'boolean')
    throw new Error('Contrato de negocio inválido: estado no válido.');
  return value;
}

export function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('Contrato de negocio inválido: lista obligatoria.');
  return value;
}

export function strings(value: unknown): string[] {
  return array(value).map(text);
}

export function json(value: unknown, depth = 0): JsonValue {
  if (depth > 32)
    throw new Error('Contrato de negocio inválido: configuración demasiado profunda.');
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.map((item) => json(item, depth + 1));
  const record = object(value);
  const entries = Object.entries(record);
  if (entries.some(([key]) => ['__proto__', 'constructor', 'prototype'].includes(key)))
    throw new Error('Contrato de negocio inválido: clave reservada.');
  return Object.fromEntries(entries.map(([key, item]) => [key, json(item, depth + 1)]));
}
