import {
  EMPTY_MEDIA_BACKGROUND,
  type MediaBackgroundConfig,
} from '@core/models/media-background.model';

/** Recurso decorativo local para el acceso y la creación de empresa, sin depender de la API. */
export const QUANTUM_ACCESS_BACKGROUND: Readonly<MediaBackgroundConfig> = Object.freeze({
  ...EMPTY_MEDIA_BACKGROUND,
  mediaType: 'video',
  url: '/videos/quantum-background.mp4',
  active: true,
});

/** Variante del onboarding: menos velo para que el video de fondo destaque. */
export const QUANTUM_ONBOARDING_BACKGROUND: Readonly<MediaBackgroundConfig> = Object.freeze({
  ...QUANTUM_ACCESS_BACKGROUND,
  overlay: 10,
});
