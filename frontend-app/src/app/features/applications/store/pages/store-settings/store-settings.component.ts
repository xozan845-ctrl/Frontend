import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { storagePublicObjectUrl } from '@domains/file-storage/public-api';
import {
  DEFAULT_STORE_SECTIONS,
  DEFAULT_STORE_THEME,
  EMPTY_STORE_POLICIES,
  STORE_SECTION_TYPES,
  STORE_SOCIAL_NETWORKS,
  STORE_TEMPLATES,
  STORE_THEME_FONTS,
  STORE_THEME_MODES,
  isSafeStoreUrl,
  isStoreHexColor,
  type StoreSection,
  type StoreSectionType,
  type StoreSocialLink,
  type StoreSocialNetwork,
  type StoreTemplate,
  type StoreTheme,
  type StoreThemeFont,
  type StoreThemeMode,
} from '@domains/storefront/public-api';
import type {
  StoreContentInput,
  StoreDataInput,
  StorePersonalizationInput,
  VendorStoreProfile,
} from '@domains/store-sales/public-api';
import { ImageDropzoneComponent } from '@shared/ui/image-dropzone/image-dropzone.component';
import { StoreSettingsStore } from '../../state/store-settings/store-settings.store';

function hexColorValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  return isStoreHexColor(value) ? null : { hexColor: true };
}

function safeStoreUrlValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  if (!value) return null;
  return isSafeStoreUrl(value) ? null : { safeUrl: true };
}

function httpsUrlValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  if (!value) return null;
  return value.startsWith('https://') ? null : { httpsUrl: true };
}

/** Ajustes de la tienda del vendedor (ADR-27/7). */
@Component({
  selector: 'app-store-settings',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ImageDropzoneComponent],
  templateUrl: './store-settings.component.html',
})
export default class StoreSettingsComponent {
  readonly store = inject(StoreSettingsStore);

  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly seo = injectSeoPage(
    'Ajustes — Tienda',
    'Edita el slug, contenido, personalización y SEO de tu tienda.',
  );

  readonly templates = STORE_TEMPLATES;
  readonly sectionTypes = STORE_SECTION_TYPES;
  readonly socialNetworks = STORE_SOCIAL_NETWORKS;
  readonly themeFonts = STORE_THEME_FONTS;
  readonly themeModes = STORE_THEME_MODES;
  readonly themePresets: readonly {
    id: string;
    label: string;
    template: 'clasica' | 'boutique';
    theme: StoreTheme;
  }[] = [
    {
      id: 'cota',
      label: 'Cota',
      template: 'clasica',
      theme: {
        colorPrimario: '#101114',
        colorSecundario: '#56606F',
        colorAcento: '#0055FF',
        colorFondo: '#FFFFFF',
        colorTexto: '#101114',
        fuente: 'system',
        radioBordes: 12,
        modo: 'claro',
      },
    },
    {
      id: 'casa-lino',
      label: 'Casa Lino',
      template: 'boutique',
      theme: {
        colorPrimario: '#30251D',
        colorSecundario: '#756658',
        colorAcento: '#88422D',
        colorFondo: '#FAF8F3',
        colorTexto: '#30251D',
        fuente: 'playfair',
        radioBordes: 6,
        modo: 'claro',
      },
    },
  ];
  readonly validationError = signal<string | null>(null);
  readonly seoImageUrl = signal<string | null>(null);
  readonly themeInherited = signal(true);
  readonly sectionsCustomized = signal(false);
  private syncingPersonalization = false;
  private syncingContent = false;

  readonly originSummary = computed(() => {
    const origin = this.store.profile()?.personalizationOrigin;
    if (!origin) return '';
    const label = (source: string): string => {
      if (source === 'tienda') return 'Personalizado en esta tienda';
      if (source === 'defecto') return 'Heredado de la configuración por defecto';
      return `Heredado de ${source}`;
    };
    return `Plantilla: ${label(origin.plantilla)} · Tema: ${label(origin.tema)}`;
  });

  readonly slugForm = this.fb.nonNullable.group({
    slug: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
  });

  readonly dataForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', Validators.maxLength(2000)],
    contactEmail: ['', [Validators.email, Validators.maxLength(254)]],
    contactPhone: ['', Validators.maxLength(40)],
    address: ['', Validators.maxLength(300)],
    city: ['', Validators.maxLength(100)],
    department: ['', Validators.maxLength(100)],
    country: ['', Validators.maxLength(100)],
    latitude: this.fb.control<number | null>(null, [Validators.min(-90), Validators.max(90)]),
    longitude: this.fb.control<number | null>(null, [Validators.min(-180), Validators.max(180)]),
  });

  readonly socials = this.fb.array<
    FormGroup<{ red: FormControl<string>; url: FormControl<string> }>
  >([]);

  readonly sections = this.fb.array<
    FormGroup<{
      tipo: FormControl<string>;
      visible: FormControl<boolean>;
      orden: FormControl<number>;
    }>
  >([]);

  readonly contentForm = this.fb.nonNullable.group({
    about: ['', Validators.maxLength(2000)],
    announcement: ['', Validators.maxLength(120)],
    announcementLink: ['', [Validators.maxLength(300), safeStoreUrlValidator]],
    announcementActive: [false],
    policies: this.fb.nonNullable.group({
      envio: ['', Validators.maxLength(1000)],
      devolucion: ['', Validators.maxLength(1000)],
      privacidad: ['', Validators.maxLength(1000)],
    }),
    socials: this.socials,
    sections: this.sections,
  });

  private readonly sectionChanges = this.sections.valueChanges
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(() => {
      if (!this.syncingContent) this.sectionsCustomized.set(true);
    });

  readonly personalizationForm = this.fb.nonNullable.group({
    template: [''],
    theme: this.fb.nonNullable.group({
      colorPrimario: [DEFAULT_STORE_THEME.colorPrimario, [Validators.required, hexColorValidator]],
      colorSecundario: [
        DEFAULT_STORE_THEME.colorSecundario,
        [Validators.required, hexColorValidator],
      ],
      colorAcento: [DEFAULT_STORE_THEME.colorAcento, [Validators.required, hexColorValidator]],
      colorFondo: [DEFAULT_STORE_THEME.colorFondo, [Validators.required, hexColorValidator]],
      colorTexto: [DEFAULT_STORE_THEME.colorTexto, [Validators.required, hexColorValidator]],
      fuente: [DEFAULT_STORE_THEME.fuente],
      radioBordes: [DEFAULT_STORE_THEME.radioBordes, [Validators.min(0), Validators.max(32)]],
      modo: [DEFAULT_STORE_THEME.modo],
    }),
    heroTitle: ['', Validators.maxLength(80)],
    heroSubtitle: ['', Validators.maxLength(160)],
    heroCtaText: ['', Validators.maxLength(40)],
    heroCtaUrl: ['', [Validators.maxLength(300), safeStoreUrlValidator]],
    seoTitle: ['', Validators.maxLength(70)],
    seoDescription: ['', Validators.maxLength(300)],
    seoImageObjectId: [''],
  });

  private readonly themeChanges = this.personalizationForm.controls.theme.valueChanges
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(() => {
      if (!this.syncingPersonalization) this.themeInherited.set(false);
    });

  private readonly ready = this.store.load().then(() => this.patchForms());

  private newSocial(
    red = 'instagram',
    url = '',
  ): FormGroup<{ red: FormControl<string>; url: FormControl<string> }> {
    return this.fb.nonNullable.group({
      red: [red, Validators.required],
      url: [url, [Validators.required, httpsUrlValidator, Validators.maxLength(300)]],
    });
  }

  private newSection(
    tipo: StoreSectionType,
    visible: boolean,
    orden: number,
  ): FormGroup<{
    tipo: FormControl<string>;
    visible: FormControl<boolean>;
    orden: FormControl<number>;
  }> {
    return this.fb.nonNullable.group({
      tipo: [tipo as string],
      visible: [visible],
      orden: [orden],
    });
  }

  private patchForms(): void {
    const profile = this.store.profile();
    if (!profile) return;
    this.slugForm.reset({ slug: profile.slug });
    this.patchDataForm(profile);
    this.patchContentForm(profile);
    this.patchPersonalizationForm(profile);
  }

  private patchDataForm(profile: VendorStoreProfile): void {
    this.dataForm.reset({
      name: profile.name,
      description: profile.description,
      contactEmail: profile.contactEmail ?? '',
      contactPhone: profile.contactPhone ?? '',
      address: profile.address ?? '',
      city: profile.city ?? '',
      department: profile.department ?? '',
      country: profile.country ?? '',
      latitude: profile.latitude ?? null,
      longitude: profile.longitude ?? null,
    });
  }

  private patchContentForm(profile: VendorStoreProfile): void {
    this.contentForm.patchValue({
      about: profile.about,
      announcement: profile.announcement,
      announcementLink: profile.announcementLink,
      announcementActive: profile.announcementActive,
      policies: { ...EMPTY_STORE_POLICIES, ...(profile.policies ?? {}) },
    });

    this.socials.clear();
    for (const social of profile.socials ?? []) {
      this.socials.push(this.newSocial(social.red, social.url));
    }

    this.syncingContent = true;
    try {
      this.sections.clear();
      const template = profile.template ?? 'clasica';
      const configured = profile.sections ?? [];
      if (configured.length > 0) {
        const sorted = [...configured].sort((a, b) => a.orden - b.orden);
        for (const section of sorted) {
          this.sections.push(this.newSection(section.tipo, section.visible, this.sections.length));
        }
        const present = new Set(sorted.map((section) => section.tipo));
        for (const tipo of STORE_SECTION_TYPES) {
          if (!present.has(tipo)) {
            this.sections.push(this.newSection(tipo, false, this.sections.length));
          }
        }
      } else {
        const order = DEFAULT_STORE_SECTIONS[template] ?? DEFAULT_STORE_SECTIONS.clasica;
        for (const tipo of order) {
          this.sections.push(this.newSection(tipo, true, this.sections.length));
        }
        for (const tipo of STORE_SECTION_TYPES) {
          if (!order.includes(tipo)) {
            this.sections.push(this.newSection(tipo, false, this.sections.length));
          }
        }
      }
    } finally {
      this.syncingContent = false;
    }
    this.sectionsCustomized.set((profile.sections ?? []).length > 0);
  }

  private patchPersonalizationForm(profile: VendorStoreProfile): void {
    const theme = profile.theme ?? DEFAULT_STORE_THEME;
    const origin = profile.personalizationOrigin;
    const template = origin && origin.plantilla !== 'tienda' ? '' : (profile.template ?? 'clasica');
    this.syncingPersonalization = true;
    try {
      this.personalizationForm.patchValue({
        template,
        theme: { ...theme },
        heroTitle: profile.heroTitle ?? '',
        heroSubtitle: profile.heroSubtitle ?? '',
        heroCtaText: profile.heroCtaText ?? '',
        heroCtaUrl: profile.heroCtaUrl ?? '',
        seoTitle: profile.seoTitle ?? '',
        seoDescription: profile.seoDescription ?? '',
        seoImageObjectId: profile.seoImageObjectId ?? '',
      });
    } finally {
      this.syncingPersonalization = false;
    }
    this.themeInherited.set(origin?.tema !== 'tienda');
    this.seoImageUrl.set(profile.seoImageUrl ?? null);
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

  async saveData(): Promise<void> {
    this.validationError.set(null);
    if (this.dataForm.invalid) {
      this.dataForm.markAllAsTouched();
      return;
    }
    const value = this.dataForm.getRawValue();
    const data: StoreDataInput = {
      name: (value.name ?? '').trim(),
      description: (value.description ?? '').trim(),
      contactEmail: (value.contactEmail ?? '').trim(),
      contactPhone: (value.contactPhone ?? '').trim(),
      address: (value.address ?? '').trim(),
      city: (value.city ?? '').trim(),
      department: (value.department ?? '').trim(),
      country: (value.country ?? '').trim(),
      latitude: value.latitude,
      longitude: value.longitude,
    };
    if (await this.store.saveData(data)) {
      const profile = this.store.profile();
      if (profile) this.patchDataForm(profile);
    }
  }

  private buildContentInput(sectionsOverride?: StoreSection[]): StoreContentInput | null {
    const value = this.contentForm.getRawValue();
    const socials: StoreSocialLink[] = this.socials.controls.map((control) => ({
      red: control.controls.red.value.trim() as StoreSocialNetwork,
      url: control.controls.url.value.trim(),
    }));
    if (new Set(socials.map((social) => social.red)).size !== socials.length) {
      this.validationError.set('No puedes repetir la misma red social.');
      return null;
    }
    const sections =
      sectionsOverride ??
      (this.sectionsCustomized()
        ? this.sections.controls.map((control, index) => ({
            tipo: control.controls.tipo.value.trim() as StoreSectionType,
            visible: control.controls.visible.value,
            orden: index,
          }))
        : []);
    return {
      about: value.about.trim(),
      announcement: value.announcement.trim(),
      announcementLink: value.announcementLink.trim(),
      announcementActive: value.announcementActive,
      policies: {
        envio: value.policies.envio.trim(),
        devolucion: value.policies.devolucion.trim(),
        privacidad: value.policies.privacidad.trim(),
      },
      socials,
      sections,
    };
  }

  async saveContent(): Promise<void> {
    this.validationError.set(null);
    if (this.contentForm.invalid) {
      this.contentForm.markAllAsTouched();
      return;
    }
    const content = this.buildContentInput();
    if (!content) return;
    if (await this.store.saveContent(content)) {
      const profile = this.store.profile();
      if (profile) this.patchContentForm(profile);
    }
  }

  async useTemplateSections(): Promise<void> {
    this.validationError.set(null);
    if (this.contentForm.invalid) {
      this.contentForm.markAllAsTouched();
      return;
    }
    const content = this.buildContentInput([]);
    if (!content) return;
    if (await this.store.saveContent(content)) {
      const profile = this.store.profile();
      if (profile) this.patchContentForm(profile);
    }
  }

  addSocial(): void {
    if (this.socials.length >= 6) return;
    this.socials.push(this.newSocial());
  }

  removeSocial(index: number): void {
    this.socials.removeAt(index);
  }

  moveSection(index: number, delta: number): void {
    const target = index + delta;
    if (target < 0 || target >= this.sections.length) return;
    const current = this.sections.at(index);
    const other = this.sections.at(target);
    const currentValue = current.getRawValue();
    const otherValue = other.getRawValue();
    current.setValue({ ...otherValue, orden: index });
    other.setValue({ ...currentValue, orden: target });
    this.sectionsCustomized.set(true);
  }

  private buildPersonalizationInput(
    themeOverride?: StoreTheme | null,
  ): StorePersonalizationInput | null {
    if (this.personalizationForm.invalid) {
      this.personalizationForm.markAllAsTouched();
      return null;
    }
    const value = this.personalizationForm.getRawValue();
    const templateValue = value.template.trim();
    const template = templateValue ? (templateValue as StoreTemplate) : null;
    const inherited =
      themeOverride === null || (themeOverride === undefined && this.themeInherited());
    const theme = inherited
      ? null
      : ((themeOverride ??
          ({
            ...value.theme,
            fuente: value.theme.fuente as StoreThemeFont,
            modo: value.theme.modo as StoreThemeMode,
          } as StoreTheme)) as StoreTheme);
    return {
      template,
      theme,
      heroTitle: value.heroTitle.trim(),
      heroSubtitle: value.heroSubtitle.trim(),
      heroCtaText: value.heroCtaText.trim(),
      heroCtaUrl: value.heroCtaUrl.trim(),
      seoTitle: value.seoTitle.trim(),
      seoDescription: value.seoDescription.trim(),
      seoImageObjectId: value.seoImageObjectId.trim() || null,
    };
  }

  async savePersonalization(): Promise<void> {
    this.validationError.set(null);
    const data = this.buildPersonalizationInput();
    if (!data) return;
    if (await this.store.savePersonalization(data)) {
      const profile = this.store.profile();
      if (profile) this.patchPersonalizationForm(profile);
    }
  }

  applyThemePreset(preset: { template: 'clasica' | 'boutique'; theme: StoreTheme }): void {
    this.personalizationForm.patchValue({
      template: preset.template,
      theme: { ...preset.theme },
    });
  }

  async inheritTheme(): Promise<void> {
    this.validationError.set(null);
    const data = this.buildPersonalizationInput(null);
    if (!data) return;
    if (await this.store.savePersonalization(data)) {
      const profile = this.store.profile();
      if (profile) this.patchPersonalizationForm(profile);
    }
  }

  async onSeoImageSelected(file: File): Promise<void> {
    const objectId = await this.store.uploadSeoImage(file);
    if (!objectId) return;
    this.personalizationForm.controls.seoImageObjectId.setValue(objectId);
    this.seoImageUrl.set(storagePublicObjectUrl(objectId));
  }

  removeSeoImage(): void {
    this.personalizationForm.controls.seoImageObjectId.setValue('');
    this.seoImageUrl.set(null);
  }
}
