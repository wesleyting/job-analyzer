import { createClient } from "@supabase/supabase-js";
import type { JobRecord } from "./types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serverKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const hasSupabaseConfig = Boolean(supabaseUrl && serverKey);

export function getSupabaseServerClient() {
  if (!supabaseUrl || !serverKey) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and either SUPABASE_SECRET_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  return createClient<JobDatabase>(supabaseUrl, serverKey, {
    auth: { persistSession: false }
  });
}

type JobInsert = Omit<JobRecord, "id" | "created_at"> & {
  id?: string;
  created_at?: string;
};

export type JobDatabase = {
  public: {
    Tables: {
      analyzed_jobs: {
        Row: JobRecord;
        Insert: JobInsert;
        Update: Partial<JobInsert>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
