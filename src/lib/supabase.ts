import { createClient } from '@supabase/supabase-js';

// Legacy stub kept for older client components after migrating to local PostgreSQL (/api/* + DATABASE_URL).
// Browser-exposed NEXT_PUBLIC_* environment variables are intentionally disabled for security.
export const isSupabaseConfigured = false;

export const supabase = createClient(
  'https://placeholder.supabase.co',
  'placeholder-anon-key',
);
