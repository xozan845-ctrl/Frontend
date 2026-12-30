const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const LEGACY_INVITATION_PATH = '/registro/vendedor';

/**
 * Normaliza la URL que devuelve el backend:
 *
 * - Reemplaza un origen loopback (`localhost:5173`) por el frontend real, también
 *   en desarrollo. Así `ng serve` comparte enlaces que funcionan.
 * - Convierte el enlace anterior de vendedores (`/registro/vendedor?token=…`) en
 *   la ruta corta `/i/<token>` si algún backend legado aún lo devuelve.
 * - Los enlaces públicos válidos permanecen intactos.
 */
export function normalizeInvitationUrl(invitationUrl: string, frontendUrl: string): string {
  if (!invitationUrl || !frontendUrl) return invitationUrl;
  if (!/^https?:\/\//i.test(invitationUrl) && !invitationUrl.startsWith('/')) {
    return invitationUrl;
  }

  try {
    const publicOrigin = frontendUrl.replace(/\/+$/, '');
    const invitation = new URL(invitationUrl, publicOrigin);
    const origin = LOOPBACK_HOSTNAMES.has(invitation.hostname) ? publicOrigin : invitation.origin;
    const token = invitation.searchParams.get('token')?.trim();

    if (invitation.pathname.replace(/\/+$/, '') === LEGACY_INVITATION_PATH && token) {
      const params = new URLSearchParams(invitation.search);
      params.delete('token');
      const extra = params.toString();
      return `${origin}/i/${encodeURIComponent(token)}${extra ? `?${extra}` : ''}${invitation.hash}`;
    }

    return `${origin}${invitation.pathname}${invitation.search}${invitation.hash}`;
  } catch {
    return invitationUrl;
  }
}
