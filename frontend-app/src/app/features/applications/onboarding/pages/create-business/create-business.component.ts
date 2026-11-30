import { Component, effect, inject, input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStore } from '@domains/session/public-api';
import { BusinessSetupStore, BusinessManagementStore } from '@domains/businesses/public-api';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SchemaFormComponent } from '@shared/ui/schema-form/schema-form.component';
import { PackPreviewStore } from '../../state/pack-preview/pack-preview.store';

@Component({
  selector: 'app-create-business',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SchemaFormComponent],
  providers: [BusinessSetupStore, BusinessManagementStore, PackPreviewStore],
  templateUrl: './create-business.component.html',
})
export default class CreateBusinessComponent {
  readonly mode = input<'company' | 'business'>('company');
  readonly auth = inject(AuthStore);
  readonly setup = inject(BusinessSetupStore);
  readonly businesses = inject(BusinessManagementStore);
  readonly packPreview = inject(PackPreviewStore);
  private readonly loadCompanyBusinesses = effect(() => {
    if (this.mode() === 'business' && this.auth.user()?.tenantId) {
      this.setup.created();
      this.businesses.loadBusinesses();
    }
  });
  private readonly seo = injectSeoPage(
    'Configurar negocio',
    'Elige la vertical, pack y región de tu negocio.',
  );
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    slug: ['', Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)],
    code: ['', Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/)],
    vertical: ['', Validators.required],
    pack: ['', Validators.required],
    region: [''],
  });
  private readonly initialize = this.auth.isAuthenticated()
    ? this.setup.loadVerticals()
    : undefined;
  selectVertical(): void {
    this.form.controls.pack.setValue('');
    this.form.controls.region.setValue('');
    this.setup.selectVertical(this.form.controls.vertical.value);
  }
  selectPack(): void {
    this.form.controls.region.setValue('');
    this.setup.selectPack(this.form.controls.pack.value);
  }
  submit(): void {
    this.form.markAllAsTouched();
    const data = this.form.getRawValue();
    if (this.mode() === 'company' && !data.slug) {
      this.form.controls.slug.setErrors({ required: true });
      return;
    }
    if (this.mode() === 'business' && !data.code) {
      this.form.controls.code.setErrors({ required: true });
      return;
    }
    if (this.form.valid)
      this.setup.submit({
        mode: this.mode(),
        name: data.name,
        slug: data.slug,
        code: data.code,
        regionCode: data.region,
      });
  }
}
