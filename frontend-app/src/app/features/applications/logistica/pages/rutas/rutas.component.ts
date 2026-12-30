import { Component, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import {
  Parada,
  Ruta,
  paradaTypeLabel,
  rutaProgress,
  rutaStatusLabel,
} from '../../models/ruta.model';
import { RutasStore } from '../../state/rutas/rutas.store';

const ROUTE_STATES = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'en_curso', label: 'En curso' },
  { value: 'completada', label: 'Completada' },
  { value: 'cancelada', label: 'Cancelada' },
] as const;

/** Rutas y paradas de logística de campo (ADR-39). */
@Component({
  selector: 'app-rutas-page',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, SkeletonLoaderComponent],
  templateUrl: './rutas.component.html',
})
export default class RutasComponent {
  readonly rutas = inject(RutasStore);
  private readonly fb = inject(FormBuilder);
  private readonly seoService = injectSeoPage(
    'Rutas — Logística',
    'Consulta y crea rutas de reparto, su avance y el estado de cada parada.',
  );

  readonly routeStates = ROUTE_STATES;
  readonly statusLabel = rutaStatusLabel;
  readonly stopTypeLabel = paradaTypeLabel;
  readonly progress = rutaProgress;
  readonly statusFilter = this.rutas.statusFilter;
  readonly filteredRoutes = this.rutas.filteredRoutes;
  readonly statusDrafts = signal<Partial<Record<string, string>>>({});
  readonly showRouteForm = signal(false);
  readonly showStopForm = signal(false);
  readonly routeForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(500)]],
  });
  readonly editRouteForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(500)]],
  });
  readonly assignForm = this.fb.nonNullable.group({
    personalIds: [''],
    vehicleId: [''],
  });
  readonly stopForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    address: ['', [Validators.maxLength(200)]],
    order: [1, [Validators.min(0)]],
    type: ['cliente'],
    envioId: [''],
    podReceptor: [''],
    podNotas: [''],
  });

  private readonly loadRoutes = this.rutas.load();
  private lastSyncedSignature: string | null = null;

  private readonly syncSelectedRoute = effect(() => {
    const route = this.rutas.selectedRoute();
    const signature = route
      ? `${route.id}:${route.updatedAt}:${route.assignedPersonalIds.join(',')}:${route.assignedVehicleId ?? ''}`
      : null;
    if (signature === this.lastSyncedSignature) return;
    this.syncRouteForms(route);
  });

  private syncRouteForms(route: Ruta | null): void {
    if (route) {
      this.lastSyncedSignature = `${route.id}:${route.updatedAt}:${route.assignedPersonalIds.join(',')}:${route.assignedVehicleId ?? ''}`;
      this.editRouteForm.patchValue({ name: route.name, description: route.description });
      this.assignForm.patchValue({
        personalIds: route.assignedPersonalIds.join(', '),
        vehicleId: route.assignedVehicleId ?? '',
      });
    } else {
      this.lastSyncedSignature = null;
      this.editRouteForm.reset({ name: '', description: '' });
      this.assignForm.reset({ personalIds: '', vehicleId: '' });
    }
  }

  toggleRouteForm(): void {
    this.showRouteForm.update((open) => !open);
  }

  submitRoute(): void {
    if (this.routeForm.invalid || this.rutas.creatingRoute()) {
      this.routeForm.markAllAsTouched();
      return;
    }
    const raw = this.routeForm.getRawValue();
    this.rutas.createRoute({
      name: raw.name.trim(),
      description: raw.description.trim(),
    });
    this.routeForm.reset({ name: '', description: '' });
    this.showRouteForm.set(false);
  }

  toggleStopForm(): void {
    this.showStopForm.update((open) => {
      const next = !open;
      if (next) {
        const route = this.rutas.selectedRoute();
        this.stopForm.patchValue({ order: (route?.stops.length ?? 0) + 1 });
      }
      return next;
    });
  }

  submitStop(): void {
    const route = this.rutas.selectedRoute();
    if (!route || this.stopForm.invalid || this.rutas.addingStop()) {
      this.stopForm.markAllAsTouched();
      return;
    }
    const raw = this.stopForm.getRawValue();
    this.rutas.addStop({
      routeId: route.id,
      input: {
        name: raw.name.trim(),
        ...(raw.address.trim() ? { address: raw.address.trim() } : {}),
        order: Number(raw.order) || 0,
        type: raw.type === 'logistica' ? 'logistica' : 'cliente',
        ...(raw.envioId.trim() ? { envioId: raw.envioId.trim() } : {}),
        ...(raw.podReceptor.trim() ? { podReceptor: raw.podReceptor.trim() } : {}),
        ...(raw.podNotas.trim() ? { podNotas: raw.podNotas.trim() } : {}),
      },
    });
    this.stopForm.reset({
      name: '',
      address: '',
      order: route.stops.length + 1,
      type: 'cliente',
      envioId: '',
      podReceptor: '',
      podNotas: '',
    });
    this.showStopForm.set(false);
  }

  submitRouteEdit(): void {
    const route = this.rutas.selectedRoute();
    this.editRouteForm.markAllAsTouched();
    if (!route || this.editRouteForm.invalid || this.rutas.savingRouteId() === route.id) return;
    const raw = this.editRouteForm.getRawValue();
    this.rutas.updateRoute({
      routeId: route.id,
      input: { name: raw.name.trim(), description: raw.description.trim() },
    });
  }

  submitAssignment(): void {
    const route = this.rutas.selectedRoute();
    if (!route || this.rutas.savingRouteId() === route.id) return;
    const raw = this.assignForm.getRawValue();
    this.rutas.assignRoute({
      routeId: route.id,
      input: {
        personalIds: raw.personalIds
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean),
        vehicleId: raw.vehicleId.trim() || null,
      },
    });
  }

  deleteSelectedRoute(): void {
    const route = this.rutas.selectedRoute();
    if (!route || this.rutas.savingRouteId() === route.id) return;
    this.rutas.deleteRoute(route.id);
  }

  statusBadgeClass(status: string): string {
    const base = 'rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-widest uppercase ';
    if (status === 'en_curso') {
      return `${base}bg-accent-100 text-accent-800 dark:bg-accent-900/30 dark:text-accent-300`;
    }
    if (status === 'completada') {
      return `${base}bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300`;
    }
    if (status === 'cancelada') {
      return `${base}bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300`;
    }
    return `${base}bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300`;
  }

  onStatusFilterChange(event: Event): void {
    this.rutas.setStatusFilter((event.target as HTMLSelectElement).value);
  }

  selectRoute(route: Ruta): void {
    this.rutas.selectRoute(route.id);
    this.syncRouteForms(route);
  }

  statusFor(route: Ruta): string {
    return this.statusDrafts()[route.id] ?? route.status;
  }

  onRouteStatusChange(route: Ruta, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.statusDrafts.update((drafts) => ({ ...drafts, [route.id]: value }));
  }

  saveStatus(route: Ruta): void {
    this.rutas.updateStatus({ routeId: route.id, status: this.statusFor(route) });
    this.statusDrafts.update((drafts) => {
      const next = { ...drafts };
      delete next[route.id];
      return next;
    });
  }

  toggleStop(route: Ruta, stop: Parada): void {
    this.rutas.toggleStop({ routeId: route.id, stop });
  }
}
