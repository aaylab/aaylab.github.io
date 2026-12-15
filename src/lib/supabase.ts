import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-project-id")
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export interface DbWriting {
  id?: string;
  slug: string;
  title: string;
  type: "Essay" | "Poem" | "Story" | "Technical" | "Note";
  excerpt: string;
  content: string;
  read_time: string;
  tags: string[];
  images?: string[];
  published_date?: string;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}
