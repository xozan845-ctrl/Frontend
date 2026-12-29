import { Component, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { Zona, ZonaStatusFilter, zonaStatusLabel } from '../../models/zona.model';
import { ZonasStore } from '../../state/zonas/zonas.store';

const CODIGO_PATTERN = /^[a-z0-9][a-z0-9_-]{1,31}$/;

/** Zonas de cobertura logística (ADR-0068). */
@Component({
  selector: 'app-zonas-page',
  standalone: true,
  imports: [ReactiveFormsModule, SkeletonLoaderComponent],
  templateUrl: './zonas.component.html',
})
export default class ZonasComponent {
  readonly store = inject(ZonasStore);
  private readonly seoService = injectSeoPage(
    'Zonas — Logística',
    'Administra las zonas de cobertura logística por empresa.',
  );
  private readonly fb = inject(FormBuilder);

  readonly statusLabel = zonaStatusLabel;

  readonly createForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    codigo: ['', [Validators.required, Validators.pattern(CODIGO_PATTERN)]],
    color: [''],
  });

  readonly editForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    codigo: ['', [Validators.required, Validators.pattern(CODIGO_PATTERN)]],
    color: [''],
    activo: [true],
  });

  private readonly loadZonas = this.store.load();

  private lastSyncedSignature: string | null = null;

  private readonly syncSelectedZona = effect(() => {
    const zona = this.store.selectedZona();
    const signature = zona ? `${zona.id}:${zona.updatedAt}` : null;
    if (signature === this.lastSyncedSignature) return;
    this.syncEditForm(zona);
  });

  private syncEditForm(zona: Zona | null): void {
    this.lastSyncedSignature = zona ? `${zona.id}:${zona.updatedAt}` : null;
    if (zona) {
      this.editForm.patchValue({
        nombre: zona.nombre,
        codigo: zona.codigo,
        color: zona.color ?? '',
        activo: zona.activo,
      });
    } else {
      this.editForm.reset({ nombre: '', codigo: '', color: '', activo: true });
    }
  }

  onQueryInput(event: Event): void {
    this.store.setQuery((event.target as HTMLInputElement).value);
  }

  onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as ZonaStatusFilter;
    this.store.setStatusFilter(value || 'all');
  }

  selectZona(zona: Zona): void {
    this.store.selectZona(zona.id);
    this.syncEditForm(zona);
  }

  onCreate(): void {
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid) return;
    const raw = this.createForm.getRawValue();
    this.store.create({
      nombre: raw.nombre.trim(),
      codigo: raw.codigo.trim().toLowerCase(),
      color: raw.color.trim() || null,
    });
    this.createForm.reset({ nombre: '', codigo: '', color: '' });
  }

  onSaveSelected(): void {
    const zona = this.store.selectedZona();
    this.editForm.markAllAsTouched();
    if (!zona || this.editForm.invalid) return;
    const raw = this.editForm.getRawValue();
    this.store.update({
      id: zona.id,
      cambios: {
        nombre: raw.nombre.trim(),
        codigo: raw.codigo.trim().toLowerCase(),
        color: raw.color.trim() || null,
        activo: raw.activo,
      },
    });
  }

  onToggleActive(zona: Zona): void {
    this.store.update({ id: zona.id, cambios: { activo: !zona.activo } });
  }

  onDeleteSelected(): void {
    const zona = this.store.selectedZona();
    if (!zona) return;
    this.store.remove(zona.id);
  }
}
