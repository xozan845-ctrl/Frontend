import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { adaptVendorStoreProfileFromBackend } from '../../adapters/vendor/vendor-store-profile.adapter';
import type {
  StoreContentInput,
  StoreDataInput,
  StorePersonalizationInput,
  VendorStoreProfile,
} from '../../models/vendor-store-profile.model';
import type { VendorStoreProfileRepository } from '../../repositories/vendor-store-profile.repository';

@Injectable({ providedIn: 'root' })
export class VendorStoreProfileService implements VendorStoreProfileRepository {
  private readonly http = inject(HttpClient);

  getProfile(): Observable<VendorStoreProfile> {
    return this.http
      .get<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.vendor}/me/tienda`)
      .pipe(
        map((response) => this.requireProfile(response)),
        catchError((error) => this.fail(error, 'No se pudo cargar la tienda.')),
      );
  }

  updateSlug(storeId: string, slug: string): Observable<VendorStoreProfile> {
    return this.http
      .patch<unknown>(`${environment.apiUrl}/tiendas/${encodeURIComponent(storeId)}/slug`, { slug })
      .pipe(
        map((response) => this.requireProfile(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el slug.')),
      );
  }

  updateData(storeId: string, data: StoreDataInput): Observable<VendorStoreProfile> {
    return this.http
      .patch<unknown>(`${environment.apiUrl}/tiendas/${encodeURIComponent(storeId)}`, {
        nombre: data.name.trim(),
        descripcion: data.description.trim(),
        correo_contacto: data.contactEmail.trim(),
        telefono: data.contactPhone.trim(),
        direccion: data.address.trim(),
        ciudad: data.city.trim(),
        departamento: data.department.trim(),
        pais: data.country.trim(),
        latitud: data.latitude,
        longitud: data.longitude,
      })
      .pipe(
        map((response) => this.requireProfile(response)),
        catchError((error) =>
          this.fail(error, 'No se pudieron actualizar los datos de la tienda.'),
        ),
      );
  }

  updateContent(storeId: string, content: StoreContentInput): Observable<VendorStoreProfile> {
    return this.http
      .patch<unknown>(`${environment.apiUrl}/tiendas/${encodeURIComponent(storeId)}/contenido`, {
        sobre_nosotros: content.about,
        anuncio_texto: content.announcement,
        anuncio_enlace: content.announcementLink,
        anuncio_activo: content.announcementActive,
        politicas: {
          envio: content.policies.envio,
          devolucion: content.policies.devolucion,
          privacidad: content.policies.privacidad,
        },
        redes: content.socials.map((social) => ({ red: social.red, url: social.url })),
        secciones: content.sections.map((section) => ({
          tipo: section.tipo,
          visible: section.visible,
          orden: section.orden,
        })),
      })
      .pipe(
        map((response) => this.requireProfile(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el contenido.')),
      );
  }

  updatePersonalization(
    storeId: string,
    data: StorePersonalizationInput,
  ): Observable<VendorStoreProfile> {
    const body: Record<string, unknown> = {
      plantilla: data.template,
      tema: data.theme
        ? {
            color_primario: data.theme.colorPrimario,
            color_secundario: data.theme.colorSecundario,
            color_acento: data.theme.colorAcento,
            color_fondo: data.theme.colorFondo,
            color_texto: data.theme.colorTexto,
            fuente: data.theme.fuente,
            radio_bordes: data.theme.radioBordes,
            modo: data.theme.modo,
          }
        : null,
      hero_titulo: data.heroTitle,
      hero_subtitulo: data.heroSubtitle,
      hero_cta_texto: data.heroCtaText,
      hero_cta_url: data.heroCtaUrl,
      seo_titulo: data.seoTitle,
      seo_descripcion: data.seoDescription,
      seo_imagen_objeto_id: data.seoImageObjectId,
    };
    return this.http
      .patch<unknown>(
        `${environment.apiUrl}/tiendas/${encodeURIComponent(storeId)}/personalizacion`,
        body,
      )
      .pipe(
        map((response) => this.requireProfile(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar la personalización.')),
      );
  }

  private requireProfile(response: unknown): VendorStoreProfile {
    const profile = adaptVendorStoreProfileFromBackend(response);
    if (!profile) throw new Error('No se pudo interpretar la tienda.');
    return profile;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
