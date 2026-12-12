import rawData from '@/generated/publicData.json';

export interface PublicEventRecord {
  id: string;
  slug: string;
  title_en: string;
  title_gu: string;
  title_hi: string;
  description_en: string;
  description_gu: string;
  description_hi: string;
  starts_at: string;
  ends_at: string | null;
  venue: string;
  cover_url: string | null;
  updated_at: string;
}

export interface PublicPhotoRecord {
  id: string;
  event_id: string;
  photo_url: string;
  thumbnail_url: string;
  caption: string | null;
  created_at: string;
}

export interface PublicCommitteeRecord {
  id: string;
  group_id: string;
  group_name_en: string;
  group_name_gu: string;
  group_name_hi: string;
  post_title: string;
  person_name: string;
  term_start: string | null;
  term_end: string | null;
  sort_order: number;
}

export interface PublicPageRecord {
  slug: string;
  title_en: string;
  title_gu: string;
  title_hi: string;
  body_en: string;
  body_gu: string;
  body_hi: string;
  updated_at: string;
}

export interface PublicSiteData {
  generatedAt: string;
  events: PublicEventRecord[];
  photos: PublicPhotoRecord[];
  committee: PublicCommitteeRecord[];
  pages: PublicPageRecord[];
  settings: {
    wadi_address: string;
    wadi_manager_name: string;
    wadi_manager_phone: string;
    public_contact_email: string;
    public_contact_phone: string;
    apk_url: string;
  };
}

export const PUBLIC_SITE_DATA = rawData as PublicSiteData;
