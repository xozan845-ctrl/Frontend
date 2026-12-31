import { Component, input } from '@angular/core';
import { WizardStep } from '../../models/store-wizard.model';

/**
 * Indicador de progreso del asistente (presentacional, R-SO-8): recibe los pasos
 * y el actual; no conoce stores ni servicios de dominio.
 */
@Component({
  selector: 'app-create-store-stepper',
  standalone: true,
  templateUrl: './create-store-stepper.component.html',
  styleUrl: './create-store-stepper.component.css',
})
export class CreateStoreStepperComponent {
  steps = input.required<readonly WizardStep[]>();
  current = input.required<number>();
}
