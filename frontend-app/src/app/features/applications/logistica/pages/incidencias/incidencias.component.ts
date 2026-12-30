import { Component, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import {
  FieldIncident,
  incidenciaStatusLabel,
  incidenciaTypeLabel,
} from '../../models/incidencia.model';
import { IncidenciasStore } from '../../state/incidencias/incidencias.store';

const INCIDENT_STATES = [
  { value: 'abierta', label: 'Abierta' },
  { value: 'en_progreso', label: 'En progreso' },
  { value: 'resuelta', label: 'Resuelta' },
] as const;

const INCIDENT_TYPES = [
  { value: 'mecanica', label: 'Mecánica' },
  { value: 'accidente', label: 'Accidente' },
  { value: 'salud', label: 'Salud' },
  { value: 'clima', label: 'Clima' },
  { value: 'otro', label: 'Otro' },
] as const;

/** Incidencias de logística de campo (ADR-41). */
@Component({
  selector: 'app-incidencias-page',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, SkeletonLoaderComponent],
  templateUrl: './incidencias.component.html',
})
export default class IncidenciasComponent {
  readonly incidencias = inject(IncidenciasStore);
  private readonly fb = inject(FormBuilder);
  private readonly seoService = injectSeoPage(
    'Incidencias — Logística',
    'Reporta, consulta y resuelve las incidencias del equipo de reparto.',
  );

  readonly incidentStates = INCIDENT_STATES;
  readonly incidentTypes = INCIDENT_TYPES;
  readonly typeLabel = incidenciaTypeLabel;
  readonly statusLabel = incidenciaStatusLabel;
  readonly statusDrafts = signal<Partial<Record<string, string>>>({});
  readonly resolutionDrafts = signal<Partial<Record<string, string>>>({});
  readonly showForm = signal(false);
  readonly incidentForm = this.fb.nonNullable.group({
    type: ['mecanica', [Validators.required]],
    description: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(500)]],
    personalId: [''],
    vehicleId: [''],
    routeId: [''],
  });
  readonly referenceForm = this.fb.nonNullable.group({
    personalId: [''],
    vehicleId: [''],
    routeId: [''],
  });

  private readonly loadIncidents = this.incidencias.load();
  private lastSyncedSignature: string | null = null;

  private readonly syncSelectedIncident = effect(() => {
    const incident = this.incidencias.selectedIncident();
    const signature = incident ? `${incident.id}:${incident.updatedAt}` : null;
    if (signature === this.lastSyncedSignature) return;
    this.syncReferenceForm(incident);
  });

  private syncReferenceForm(incident: FieldIncident | null): void {
    this.lastSyncedSignature = incident ? `${incident.id}:${incident.updatedAt}` : null;
    if (!incident) {
      this.referenceForm.reset({ personalId: '', vehicleId: '', routeId: '' });
      return;
    }
    this.referenceForm.patchValue({
      personalId: incident.personalId ?? '',
      vehicleId: incident.vehicleId ?? '',
      routeId: incident.routeId ?? '',
    });
  }

  toggleForm(): void {
    this.showForm.update((open) => !open);
  }

  submitIncident(): void {
    if (this.incidentForm.invalid || this.incidencias.creating()) {
      this.incidentForm.markAllAsTouched();
      return;
    }
    const raw = this.incidentForm.getRawValue();
    this.incidencias.createIncident({
      type: raw.type,
      description: raw.description.trim(),
      ...(raw.personalId.trim() ? { personalId: raw.personalId.trim() } : {}),
      ...(raw.vehicleId.trim() ? { vehicleId: raw.vehicleId.trim() } : {}),
      ...(raw.routeId.trim() ? { routeId: raw.routeId.trim() } : {}),
    });
    this.incidentForm.reset({
      type: 'mecanica',
      description: '',
      personalId: '',
      vehicleId: '',
      routeId: '',
    });
    this.showForm.set(false);
  }

  onStatusFilterChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.incidencias.setStatusFilter(value || null);
  }

  selectIncident(incident: FieldIncident): void {
    this.incidencias.selectIncident(incident.id);
    this.syncReferenceForm(incident);
  }

  statusFor(incident: FieldIncident): string {
    return this.statusDrafts()[incident.id] ?? incident.status;
  }

  resolutionFor(incident: FieldIncident): string {
    return this.resolutionDrafts()[incident.id] ?? incident.resolution;
  }

  onStatusChange(incident: FieldIncident, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.statusDrafts.update((drafts) => ({ ...drafts, [incident.id]: value }));
  }

  onResolutionInput(incident: FieldIncident, event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.resolutionDrafts.update((drafts) => ({ ...drafts, [incident.id]: value }));
  }

  saveIncident(incident: FieldIncident): void {
    const refs = this.referenceForm.getRawValue();
    this.incidencias.updateIncident({
      id: incident.id,
      status: this.statusFor(incident),
      resolution: this.resolutionFor(incident).trim() || undefined,
      personalId: refs.personalId.trim(),
      vehicleId: refs.vehicleId.trim(),
      routeId: refs.routeId.trim(),
    });
    this.statusDrafts.update((drafts) => {
      const next = { ...drafts };
      delete next[incident.id];
      return next;
    });
    this.resolutionDrafts.update((drafts) => {
      const next = { ...drafts };
      delete next[incident.id];
      return next;
    });
  }

  statusBadgeClass(status: string): string {
    const base = 'rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-widest uppercase ';
    if (status === 'resuelta') {
      return `${base}bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300`;
    }
    if (status === 'en_progreso') {
      return `${base}bg-accent-100 text-accent-800 dark:bg-accent-900/30 dark:text-accent-300`;
    }
    return `${base}bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300`;
  }
}
