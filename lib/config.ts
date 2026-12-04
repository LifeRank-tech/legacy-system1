// إعدادات مركزية. المفتاح Publishable مفتاح عام بطبيعته (الحماية الفعلية عبر RLS).
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ljoytxoidgctlvifcpat.supabase.co";

export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_b-75wFlqvvPWbkDTMb60MA_8d_5Ha4t";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const DEFAULT_TZ = "Africa/Algiers";
