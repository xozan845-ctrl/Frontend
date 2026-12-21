/** Datos de contacto de la tienda o de la empresa para abrir WhatsApp. */
export interface StoreContactSource {
  phone?: string;
}

function digitsOnly(value: string | undefined): string {
  return (value ?? '').replace(/\D/g, '');
}

/**
 * Construye el enlace de WhatsApp para contactar a una tienda. Usa el teléfono
 * de la tienda y, si no existe, el de la empresa; sin teléfono abre WhatsApp
 * con el mensaje para que el usuario elija el contacto.
 */
export function buildStoreWhatsAppUrl(
  storeName: string,
  phone?: string,
  fallbackPhone?: string,
): string {
  const name = storeName.trim() || 'esta tienda';
  const message = encodeURIComponent(`Hola, quiero información sobre la tienda ${name}.`);
  const destination = digitsOnly(phone) || digitsOnly(fallbackPhone);
  return destination
    ? `https://wa.me/${destination}?text=${message}`
    : `https://wa.me/?text=${message}`;
}
