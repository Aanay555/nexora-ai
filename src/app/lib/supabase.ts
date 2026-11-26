// import { createClient } from '@supabase/supabase-js';

// const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
// const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// // Safe for frontend/browser use
// export const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

// // Server-side only (API routes) - bypasses RLS safely
// export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedSupabase: SupabaseClient | null = null;
let cachedSupabaseAdmin: SupabaseClient | null = null;

function createLazyClient(preferServiceRole: boolean): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = preferServiceRole
    ? process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY).'
    );
  }

  return createClient(supabaseUrl, supabaseKey);
}

function getSupabaseClient(): SupabaseClient {
  if (!cachedSupabase) {
    cachedSupabase = createLazyClient(false);
  }
  return cachedSupabase;
}

function getSupabaseAdminClient(): SupabaseClient {
  if (!cachedSupabaseAdmin) {
    cachedSupabaseAdmin = createLazyClient(true);
  }
  return cachedSupabaseAdmin;
}

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop, receiver) {
    const client = getSupabaseClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});

export const supabaseAdmin: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop, receiver) {
    const client = getSupabaseAdminClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});