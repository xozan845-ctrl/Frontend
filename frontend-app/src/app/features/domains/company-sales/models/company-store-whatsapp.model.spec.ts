import { buildStoreWhatsAppUrl } from './company-store-whatsapp.model';

describe('buildStoreWhatsAppUrl', () => {
  it('debe abrir WhatsApp con el teléfono limpio y el mensaje de la tienda', () => {
    const url = buildStoreWhatsAppUrl('Tienda Centro', '+505 8888-0001');

    expect(url).toBe(
      `https://wa.me/50588880001?text=${encodeURIComponent('Hola, quiero información sobre la tienda Tienda Centro.')}`,
    );
  });

  it('debe usar el teléfono de la empresa si la tienda no tiene uno', () => {
    const url = buildStoreWhatsAppUrl('Tienda Norte', '', '+505 7777-2222');

    expect(url).toContain('https://wa.me/50577772222?text=');
  });

  it('debe abrir WhatsApp para elegir contacto si no hay teléfono', () => {
    const url = buildStoreWhatsAppUrl('Tienda Centro');

    expect(url).toBe(
      `https://wa.me/?text=${encodeURIComponent('Hola, quiero información sobre la tienda Tienda Centro.')}`,
    );
  });

  it('debe usar un mensaje genérico si la tienda no tiene nombre', () => {
    expect(buildStoreWhatsAppUrl('   ')).toContain(
      encodeURIComponent('Hola, quiero información sobre la tienda esta tienda.'),
    );
  });
});
