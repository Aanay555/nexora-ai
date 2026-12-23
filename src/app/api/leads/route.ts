import { NextRequest, NextResponse } from 'next/server';
import { owner } from '../../lib/owner';
import { supabaseAdmin } from '../../lib/supabase';

export async function GET(req: NextRequest) {
  if (!owner(req)) {
    return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('leads')
      .select('id, customer_name, intent_score, stage, created_at, product_id, products(name)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;

    return NextResponse.json(
      { leads: data || [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return NextResponse.json(
      { error: 'Lead analytics are unavailable. Check the Supabase leads table and owner configuration.' },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
