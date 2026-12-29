import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import {
  FieldEmployee,
  hasLocation,
  personalCargoLabel,
  personalFullName,
  personalStatusLabel,
} from '../../models/personal.model';
import { PersonalStore } from '../../state/personal/personal.store';

/** Personal de logística de campo (ADR-40). */
const CARGOS = [
  { value: 'conductor', label: 'Conductor' },
  { value: 'auxiliar', label: 'Auxiliar' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'coordinador', label: 'Coordinador' },
] as const;

/** Personal de logística de campo (ADR-40). */
@Component({
  selector: 'app-personal-page',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, SkeletonLoaderComponent],
  templateUrl: './personal.component.html',
})
export default class PersonalComponent {
  readonly personal = inject(PersonalStore);
  private readonly fb = inject(FormBuilder);
  private readonly seoService = injectSeoPage(
    'Repartidores — Logística',
    'Consulta y crea el equipo de reparto, su disponibilidad y su ubicación reportada.',
  );

  readonly fullName = personalFullName;
  readonly cargoLabel = personalCargoLabel;
  readonly statusLabel = personalStatusLabel;
  readonly hasLocation = hasLocation;
  readonly cargos = CARGOS;
  readonly showForm = signal(false);
  readonly employeeForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    lastName: ['', [Validators.maxLength(120)]],
    cargo: ['conductor', [Validators.required]],
    phone: ['', [Validators.maxLength(40)]],
    email: ['', [Validators.email]],
  });

  private readonly loadPersonal = this.personal.load();

  toggleForm(): void {
    this.showForm.update((open) => !open);
  }

  submitEmployee(): void {
    if (this.employeeForm.invalid || this.personal.creating()) {
      this.employeeForm.markAllAsTouched();
      return;
    }
    const raw = this.employeeForm.getRawValue();
    this.personal.createEmployee({
      name: raw.name.trim(),
      ...(raw.lastName.trim() ? { lastName: raw.lastName.trim() } : {}),
      cargo: raw.cargo,
      ...(raw.phone.trim() ? { phone: raw.phone.trim() } : {}),
      ...(raw.email.trim() ? { email: raw.email.trim() } : {}),
    });
    this.employeeForm.reset({ name: '', lastName: '', cargo: 'conductor', phone: '', email: '' });
    this.showForm.set(false);
  }

  onQueryInput(event: Event): void {
    this.personal.setQuery((event.target as HTMLInputElement).value);
  }

  onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.personal.setStatusFilter(value || null);
  }

  selectEmployee(employee: FieldEmployee): void {
    this.personal.selectEmployee(employee.id);
  }

  statusBadgeClass(status: string): string {
    const base = 'rounded-full px-2.5 py-1 text-[10px] font-black tracking-widest uppercase ';
    if (status === 'en_ruta') {
      return `${base}bg-accent-100 text-accent-800 dark:bg-accent-900/30 dark:text-accent-300`;
    }
    if (status === 'activo') {
      return `${base}bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300`;
    }
    if (status === 'inactivo') {
      return `${base}bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300`;
    }
    return `${base}bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300`;
  }
}
