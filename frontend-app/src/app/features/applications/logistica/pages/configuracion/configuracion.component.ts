import { Component, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { ConfiguracionLogistica } from '../../models/configuracion.model';
import { ConfiguracionStore } from '../../state/configuracion/configuracion.store';

const HORA_CORTE_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

/** Configuración operativa de logística (ADR-103). */
@Component({
  selector: 'app-configuracion-page',
  standalone: true,
  imports: [ReactiveFormsModule, SkeletonLoaderComponent],
  templateUrl: './configuracion.component.html',
})
export default class ConfiguracionComponent {
  readonly store = inject(ConfiguracionStore);
  private readonly seoService = injectSeoPage(
    'Configuración — Logística',
    'Ajusta la operación logística, contacto, hora de corte y reglas de entrega.',
  );
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    nombreOperacion: [
      '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(120)],
    ],
    telefonoContacto: ['', [Validators.maxLength(32)]],
    correoContacto: ['', [Validators.email, Validators.maxLength(160)]],
    horaCorte: ['', [Validators.pattern(HORA_CORTE_PATTERN)]],
    permitirContraentrega: [false],
    notificarIncidencias: [true],
  });

  private readonly loadConfiguracion = this.store.load();

  private lastSyncedSignature: string | null = null;

  private readonly syncSelectedConfig = effect(() => {
    const configuracion = this.store.configuracion();
    const signature = configuracion
      ? `${configuracion.companyId}:${configuracion.updatedAt ?? ''}:${configuracion.configurada}`
      : null;
    if (signature === this.lastSyncedSignature) return;
    this.syncForm(configuracion);
  });

  private syncForm(configuracion: ConfiguracionLogistica | null): void {
    this.lastSyncedSignature = configuracion
      ? `${configuracion.companyId}:${configuracion.updatedAt ?? ''}:${configuracion.configurada}`
      : null;
    if (!configuracion) return;
    this.form.patchValue({
      nombreOperacion: configuracion.nombreOperacion,
      telefonoContacto: configuracion.telefonoContacto ?? '',
      correoContacto: configuracion.correoContacto ?? '',
      horaCorte: configuracion.horaCorte ?? '',
      permitirContraentrega: configuracion.permitirContraentrega,
      notificarIncidencias: configuracion.notificarIncidencias,
    });
  }

  onSave(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    this.store.save({
      nombreOperacion: raw.nombreOperacion.trim(),
      telefonoContacto: raw.telefonoContacto.trim(),
      correoContacto: raw.correoContacto.trim(),
      horaCorte: raw.horaCorte.trim(),
      permitirContraentrega: raw.permitirContraentrega,
      notificarIncidencias: raw.notificarIncidencias,
    });
  }
}
