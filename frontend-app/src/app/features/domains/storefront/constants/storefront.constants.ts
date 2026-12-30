import type {
  StorePolicies,
  StoreSection,
  StoreSectionType,
  StoreTemplate,
  StoreTheme,
  StoreThemeFont,
} from '../models/store.model';

export const DEFAULT_STORE_THEME: StoreTheme = {
  colorPrimario: '#101114',
  colorSecundario: '#56606F',
  colorAcento: '#0055FF',
  colorFondo: '#FFFFFF',
  colorTexto: '#101114',
  fuente: 'system',
  radioBordes: 12,
  modo: 'claro',
};

export const EMPTY_STORE_POLICIES: StorePolicies = {
  envio: '',
  devolucion: '',
  privacidad: '',
};

export const STORE_TEMPLATES: readonly StoreTemplate[] = [
  'clasica',
  'minimal',
  'boutique',
  'mercado',
];
export const STORE_THEME_FONTS: readonly StoreThemeFont[] = [
  'system',
  'inter',
  'poppins',
  'montserrat',
  'playfair',
];
export const STORE_THEME_MODES = ['claro', 'oscuro', 'auto'] as const;

export const STORE_SECTION_TYPES: readonly StoreSectionType[] = [
  'hero',
  'destacados',
  'categorias',
  'ofertas',
  'sobre_nosotros',
  'politicas',
  'contacto',
  'redes',
];

/** Orden por defecto cuando `secciones` viene vacío (ADR-40). */
export const DEFAULT_STORE_SECTIONS: Record<StoreTemplate, readonly StoreSectionType[]> = {
  clasica: [
    'hero',
    'destacados',
    'categorias',
    'ofertas',
    'sobre_nosotros',
    'politicas',
    'contacto',
    'redes',
  ],
  minimal: ['hero', 'categorias', 'destacados', 'sobre_nosotros', 'contacto', 'redes'],
  boutique: [
    'hero',
    'destacados',
    'sobre_nosotros',
    'categorias',
    'ofertas',
    'redes',
    'contacto',
    'politicas',
  ],
  mercado: [
    'hero',
    'categorias',
    'ofertas',
    'destacados',
    'politicas',
    'contacto',
    'sobre_nosotros',
    'redes',
  ],
};

export const DEFAULT_STORE_SECTION_LIST: readonly StoreSection[] = STORE_SECTION_TYPES.map(
  (tipo, orden) => ({ tipo, visible: true, orden }),
);

export const STORE_SOCIAL_NETWORKS = [
  'instagram',
  'facebook',
  'tiktok',
  'x',
  'whatsapp',
  'youtube',
  'otra',
] as const;

export const STORE_SOCIAL_ICONS: Record<string, string> = {
  instagram: 'fa-brands fa-instagram',
  facebook: 'fa-brands fa-facebook',
  tiktok: 'fa-brands fa-tiktok',
  x: 'fa-brands fa-x-twitter',
  whatsapp: 'fa-brands fa-whatsapp',
  youtube: 'fa-brands fa-youtube',
  otra: 'fa-solid fa-link',
};

export const STORE_FONT_FAMILIES: Record<StoreThemeFont, string> = {
  system: '"Plus Jakarta Sans", Outfit, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  inter: 'Inter, system-ui, sans-serif',
  poppins: 'Poppins, system-ui, sans-serif',
  montserrat: 'Montserrat, system-ui, sans-serif',
  playfair: '"Playfair Display", Georgia, serif',
};

export const STORE_THEME_CSS_VARS = [
  '--tienda-color-primario',
  '--tienda-color-secundario',
  '--tienda-color-acento',
  '--tienda-color-fondo',
  '--tienda-color-texto',
  '--tienda-fuente',
  '--tienda-radio-bordes',
  '--tienda-modo',
] as const;

export function isSafeStoreUrl(url: string): boolean {
  const value = url.trim();
  return (value.startsWith('/') && !value.startsWith('//')) || value.startsWith('https://');
}

export function isExternalStoreUrl(url: string): boolean {
  return url.trim().startsWith('https://');
}

export function isStoreHexColor(value: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim());
}
