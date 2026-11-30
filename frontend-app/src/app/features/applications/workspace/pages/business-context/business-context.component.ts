import { Component, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BusinessContextStore } from '@domains/businesses/public-api';
import { AuthStore } from '@domains/session/public-api';
import { WorkspaceNavigationStore } from '../../state/workspace-navigation/workspace-navigation.store';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { SchemaFormComponent } from '@shared/ui/schema-form/schema-form.component';

@Component({
  selector: 'app-business-context',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SchemaFormComponent],
  templateUrl: './business-context.component.html',
})
export default class BusinessContextComponent {
  readonly context = inject(BusinessContextStore);
  readonly navigation = inject(WorkspaceNavigationStore);
  readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly seo = injectSeoPage(
    'Tu negocio',
    'Selecciona el negocio con el que deseas operar.',
  );
  readonly form = inject(FormBuilder).nonNullable.group({ businessId: ['', Validators.required] });
  private readonly initialize = this.context.loadBusinesses();
  private readonly enterSingle = effect(() => {
    const route = this.navigation.entryRoute();
    if (this.context.ready() && this.context.availableBusinesses().length === 1 && route)
      void this.router.navigateByUrl(route);
  });

  selectBusiness(): void {
    this.form.markAllAsTouched();
    if (this.form.valid) this.context.selectBusiness(this.form.controls.businessId.value);
  }
}
