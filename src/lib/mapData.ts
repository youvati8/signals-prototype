export type DotType = "brown";

export type DotIcon =
  | "bank"
  | "government"
  | "compliance"
  | "market"
  | "logistics"
  | "training"
  | "handicraft"
  | "agro"
  | "default"
  | "briefcase"
  | "silk"
  | "brocade"
  | "jamdani"
  | "munga"
  | "zari"
  | "furnishing"
  | "tanchoi";

export type Pillar = string;

export type ContactType = "direct" | "indirect";

export interface MapDot {
  id: string;
  name: string;
  type: DotType;
  icon: DotIcon;
  pillar: Pillar;
  location: { lat: number; lng: number };
  area: string;
  contact: ContactType;
  description: string;
  relevance: string;
  status?: string;
  skills?: string;
  education?: string;
  availability?: string;
  distance?: string;
  grade?: string;
  needs?: string;
  email?: string;
  business_sector?: string;
  business_type?: string;
  scheme_need?: string;
}

// Varanasi centre
export const LEH_CENTER: [number, number] = [25.3176, 83.0104];

// Alias kept for any remaining references — points to Varanasi
export const GHAZIABAD_CENTER: [number, number] = LEH_CENTER;

export const DEFAULT_ZOOM = 13;
export const MIN_ZOOM = 9;
export const MAX_ZOOM = 18;

// Empty — all provider dots are loaded from Supabase provider_dots table
export const dots: MapDot[] = [];

// Dot colours per persona
export const DOT_COLORS: Record<string, string> = {
  artisan: "#3B82F6",
  customer: "#3B82F6",
  msme_owner: "#3B82F6",
  admin_provider: "#3B82F6",
  iti_student: "#3B82F6",
  msme_hiring_iti: "#3B82F6",
};

// Icon per provider_type (for artisan map — service providers)
export const PROVIDER_TYPE_ICONS: Record<string, DotIcon> = {
  "Government Credit": "government",
  "Microfinance": "bank",
  "Bank": "bank",
  "Skill Training & Labour": "training",
  "Packaging & Branding": "logistics",
  "Digital Services": "compliance",
  "Export & Marketplace": "market",
  "Raw Material": "handicraft",
};

// Icon per craft type (for customer map — artisans)
export const CRAFT_ICONS: Record<string, DotIcon> = {
  "Banarasi Silk": "silk",
  "Brocade": "brocade",
  "Jamdani Silk": "jamdani",
  "Munga Silk": "munga",
  "Zari Work": "zari",
  "Home Furnishing": "furnishing",
  "Tanchoi Silk": "tanchoi",
  "Handicraft": "handicraft",
};

