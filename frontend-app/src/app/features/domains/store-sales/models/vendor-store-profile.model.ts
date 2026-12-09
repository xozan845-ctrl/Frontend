/** Perfil editable de la tienda del vendedor. */
export interface VendorStoreProfile {
  id: string;
  name: string;
  slug: string;
  description: string;
  about: string;
  announcement: string;
  announcementLink: string;
  announcementActive: boolean;
}

export interface StoreContentInput {
  about: string;
  announcement: string;
  announcementLink: string;
  announcementActive: boolean;
}
