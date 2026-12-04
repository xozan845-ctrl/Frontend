import { Pipe, PipeTransform } from '@angular/core';

/** Formatea celdas genéricas de una pantalla por capacidad. */
@Pipe({ name: 'resourceValue', standalone: true })
export class ResourceValuePipe implements PipeTransform {
  transform(value: unknown, type?: string): string {
    if (value === null || value === undefined || value === '') return '—';

    switch (type) {
      case 'money': {
        const amount = Number(value);
        return Number.isFinite(amount) ? amount.toFixed(2) : String(value);
      }
      case 'number': {
        const amount = Number(value);
        return Number.isFinite(amount) ? String(amount) : String(value);
      }
      case 'date':
      case 'datetime': {
        const date = new Date(String(value));
        if (Number.isNaN(date.getTime())) return String(value);
        return type === 'date' ? date.toLocaleDateString() : date.toLocaleString();
      }
      case 'badge':
        return String(value).replaceAll('_', ' ');
      default:
        return String(value);
    }
  }
}
