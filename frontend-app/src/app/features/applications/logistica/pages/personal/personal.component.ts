import { Component, effect, inject, signal } from '@angular/core';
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

const ESTADOS = [
  { value: 'activo', label: 'Activo' },
  { value: 'en_ruta', label: 'En ruta' },
  { value: 'descansando', label: 'Descansando' },
  { value: 'inactivo', label: 'Inactivo' },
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
  readonly estados = ESTADOS;
  readonly showForm = signal(false);
  readonly employeeForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    lastName: ['', [Validators.maxLength(120)]],
    cargo: ['conductor', [Validators.required]],
    phone: ['', [Validators.maxLength(40)]],
    email: ['', [Validators.email]],
  });
  readonly editForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    lastName: ['', [Validators.maxLength(120)]],
    cargo: ['conductor', [Validators.required]],
    status: ['activo', [Validators.required]],
    phone: ['', [Validators.maxLength(40)]],
    email: ['', [Validators.email]],
  });

  private readonly loadPersonal = this.personal.load();
  private lastSyncedSignature: string | null = null;

  private readonly syncSelectedEmployee = effect(() => {
    const employee = this.personal.selectedEmployee();
    const signature = employee ? `${employee.id}:${employee.updatedAt}` : null;
    if (signature === this.lastSyncedSignature) return;
    this.syncEditForm(employee);
  });

  private syncEditForm(employee: FieldEmployee | null): void {
    this.lastSyncedSignature = employee ? `${employee.id}:${employee.updatedAt}` : null;
    if (!employee) {
      this.editForm.reset({
        name: '',
        lastName: '',
        cargo: 'conductor',
        status: 'activo',
        phone: '',
        email: '',
      });
      return;
    }
    this.editForm.patchValue({
      name: employee.name,
      lastName: employee.lastName,
      cargo: employee.cargo,
      status: employee.status,
      phone: employee.phone,
      email: employee.email,
    });
  }

  submitEdit(): void {
    const employee = this.personal.selectedEmployee();
    this.editForm.markAllAsTouched();
    if (!employee || this.editForm.invalid || this.personal.saving()) return;
    const raw = this.editForm.getRawValue();
    this.personal.updateEmployee({
      id: employee.id,
      input: {
        name: raw.name.trim(),
        lastName: raw.lastName.trim(),
        cargo: raw.cargo,
        status: raw.status,
        phone: raw.phone.trim(),
        email: raw.email.trim(),
      },
    });
  }

  deleteSelected(): void {
    const employee = this.personal.selectedEmployee();
    if (!employee || this.personal.saving()) return;
    this.personal.deleteEmployee(employee.id);
  }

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
    this.syncEditForm(employee);
  }

  statusBadgeClass(status: string): string {
    const base = 'rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-widest uppercase ';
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
