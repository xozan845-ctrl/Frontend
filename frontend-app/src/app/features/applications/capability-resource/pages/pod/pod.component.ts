import { Component, inject, signal } from '@angular/core';
import { PodStore } from '../../state/pod/pod.store';

/** Captura de evidencia para la prueba de entrega de un envío. */
@Component({
  selector: 'app-pod',
  standalone: true,
  templateUrl: './pod.component.html',
})
export default class PodComponent {
  readonly store = inject(PodStore);
  readonly receptor = signal('');
  readonly notas = signal('');
  readonly photo = signal<File | null>(null);
  readonly signature = signal<File | null>(null);

  private readonly loadShipments = this.store.loadShipments();

  onShipment(event: Event): void {
    this.store.selectShipment((event.target as HTMLSelectElement).value || null);
  }

  onReceptor(event: Event): void {
    this.receptor.set((event.target as HTMLInputElement).value);
  }

  onNotes(event: Event): void {
    this.notas.set((event.target as HTMLTextAreaElement).value);
  }

  onPhoto(event: Event): void {
    this.photo.set((event.target as HTMLInputElement).files?.[0] ?? null);
  }

  onSignature(event: Event): void {
    this.signature.set((event.target as HTMLInputElement).files?.[0] ?? null);
  }

  reloadShipments(): void {
    this.store.loadShipments();
  }

  downloadEvidence(objectId: string | null): void {
    if (objectId) void this.store.downloadEvidence(objectId);
  }

  async submit(): Promise<void> {
    const saved = await this.store.submit(
      this.store.selectedShipmentId() ?? '',
      this.receptor(),
      this.notas(),
      this.photo(),
      this.signature(),
    );
    if (saved) {
      this.receptor.set('');
      this.notas.set('');
      this.photo.set(null);
      this.signature.set(null);
    }
  }
}
