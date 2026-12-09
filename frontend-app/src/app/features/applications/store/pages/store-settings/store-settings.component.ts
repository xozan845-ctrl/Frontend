import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { StoreSettingsStore } from '../../state/store-settings/store-settings.store';

/** Ajustes de la tienda del vendedor (ADR-27/7). */
@Component({
  selector: 'app-store-settings',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './store-settings.component.html',
})
export default class StoreSettingsComponent {
  readonly store = inject(StoreSettingsStore);

  private readonly fb = inject(FormBuilder);
  private readonly seo = injectSeoPage(
    'Ajustes — Tienda',
    'Edita el slug y el contenido público de tu tienda.',
  );

  readonly slugForm = this.fb.nonNullable.group({
    slug: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
  });

  readonly contentForm = this.fb.nonNullable.group({
    about: ['', Validators.maxLength(2000)],
    announcement: ['', Validators.maxLength(120)],
    announcementLink: ['', Validators.maxLength(300)],
    announcementActive: [false],
  });

  private readonly ready = this.store.load().then(() => this.patchForms());

  private patchForms(): void {
    const profile = this.store.profile();
    if (!profile) return;
    this.slugForm.reset({ slug: profile.slug });
    this.contentForm.reset({
      about: profile.about,
      announcement: profile.announcement,
      announcementLink: profile.announcementLink,
      announcementActive: profile.announcementActive,
    });
  }

  async saveSlug(): Promise<void> {
    if (this.slugForm.invalid) {
      this.slugForm.markAllAsTouched();
      return;
    }
    const slug = this.slugForm.getRawValue().slug.trim();
    if (await this.store.saveSlug(slug)) {
      this.slugForm.reset({ slug });
    }
  }

  async saveContent(): Promise<void> {
    const value = this.contentForm.getRawValue();
    const content = {
      about: value.about.trim(),
      announcement: value.announcement.trim(),
      announcementLink: value.announcementLink.trim(),
      announcementActive: value.announcementActive,
    };
    if (await this.store.saveContent(content)) {
      this.contentForm.reset(content);
    }
  }
}
