import { NextRequest, NextResponse } from 'next/server';
import { owner } from '@/app/lib/owner';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  try {
    const { data, error } = await supabaseAdmin
      .from('agent_logs')
      .select('*, products(name)')
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw error;
    return NextResponse.json({ logs: data }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
