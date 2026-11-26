import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Safe for frontend/browser use
export const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

// Server-side only (API routes) - bypasses RLS safely
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
