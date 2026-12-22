import { NextRequest, NextResponse } from 'next/server';
import { owner } from '@/app/lib/owner';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  try {
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ products: data || [] }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    const body = await req.json();
    const {
      name,
      category,
      price,
      stock_count,
      max_discount_percent,
      target_audience,
      pain_points,
      knowledge_base,
      guardrail_rules,
      brand_tone,
    } = body;

    if (!name || !category || price === undefined) {
      return NextResponse.json({ error: 'Name, category, and price are required' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .insert([
        {
          name,
          category,
          price: Number(price),
          stock_count: Number(stock_count ?? 5),
          max_discount_percent: Number(max_discount_percent ?? 15),
          target_audience: target_audience || '',
          pain_points: pain_points || '',
          knowledge_base: knowledge_base || '',
          guardrail_rules: guardrail_rules || 'Never exceed max discount limit.',
          brand_tone: brand_tone || 'Confident, consultative, executive, and warm',
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ product: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to create product' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    const body = await req.json();
    const {
      id,
      name,
      category,
      price,
      stock_count,
      max_discount_percent,
      target_audience,
      pain_points,
      knowledge_base,
      guardrail_rules,
      brand_tone,
    } = body;

    if (!id) {
      return NextResponse.json({ error: 'Product ID is required for update' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('products')
      .update({
        name,
        category,
        price: Number(price),
        stock_count: Number(stock_count ?? 5),
        max_discount_percent: Number(max_discount_percent ?? 15),
        target_audience: target_audience || '',
        pain_points: pain_points || '',
        knowledge_base: knowledge_base || '',
        guardrail_rules: guardrail_rules || 'Never exceed max discount limit.',
        brand_tone: brand_tone || 'Confident, consultative, executive, and warm',
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ product: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Product ID is required for deletion' }, { status: 400 });
    }

    // Remove dependent child records first so foreign key constraints never block deletion
    await supabaseAdmin.from('campaigns').delete().eq('product_id', id);
    await supabaseAdmin.from('leads').delete().eq('product_id', id);
    await supabaseAdmin.from('agent_logs').delete().eq('product_id', id);

    const { error } = await supabaseAdmin.from('products').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete product' }, { status: 500 });
  }
}
