import { Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { COMPANY_INFO } from '../../../core/constants/company.constants';

@Component({
  selector: 'app-floating-support',
  standalone: true,
  templateUrl: './floating-support.component.html',
  styleUrl: './floating-support.component.css',
  host: { '(keydown.escape)': 'close()' },
})
export class FloatingSupportComponent {
  readonly inHeader = input(false);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  readonly companyInfo = COMPANY_INFO;
  isOpen = signal(false);

  toggle(): void {
    this.isOpen.update((v) => !v);
  }

  close(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.trigger().nativeElement.focus();
  }

  openWhatsApp(): void {
    const phone = this.companyInfo.phone;
    const message = encodeURIComponent(this.companyInfo.whatsappMessage);
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank', 'noopener,noreferrer');
  }
}
