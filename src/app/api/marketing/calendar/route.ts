import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { randomUUID } from 'node:crypto';
import { owner } from '../../../lib/owner';
import { supabaseAdmin } from '../../../lib/supabase';

export const maxDuration = 120;
const BUCKET = 'nexora-private-calendars';

async function privateBucket() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    throw new Error('Private storage requires SUPABASE_SERVICE_ROLE_KEY.');
  }
  const storage = supabaseAdmin.storage;
  let result = await storage.getBucket(BUCKET);
  if (!result.data) {
    const created = await storage.createBucket(BUCKET, { public: false, fileSizeLimit: 65536 });
    if (created.error) {
      result = await storage.getBucket(BUCKET);
      if (!result.data) throw created.error;
    } else {
      result = await storage.getBucket(BUCKET);
    }
  }
  if (result.data?.public !== false) throw new Error('Calendar storage must remain private.');
  return storage.from(BUCKET);
}

export async function GET(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  try {
    const bucket = await privateBucket();
    const { data, error } = await bucket.list('', { limit: 10, sortBy: { column: 'created_at', order: 'desc' } });
    if (error) throw error;
    const calendars = await Promise.all((data || []).map(async file => {
      const { data: blob } = await bucket.download(file.name);
      if (!blob) return null;
      try { return JSON.parse(await blob.text()); } catch { return null; }
    }));
    return NextResponse.json({ calendars: calendars.filter(Boolean) }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Private content calendars are unavailable. Check Supabase storage configuration.' }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  if (!req.headers.get('content-type')?.toLowerCase().includes('application/json')) return NextResponse.json({ error: 'JSON content type required.' }, { status: 415 });
  try {
    const body = await req.json();
    const duration = body.duration === undefined ? 7 : body.duration;
    if (duration !== 7 && duration !== 30) return NextResponse.json({error:'Choose 7 or 30 days.'},{status:400});
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    const platform = typeof body.platform === 'string' ? body.platform.trim() : 'Facebook & Instagram';
    const goal = typeof body.goal === 'string' ? body.goal.trim() : 'Attract relevant enquiries';
    const audience = typeof body.audience === 'string' ? body.audience.trim() : '';
    const startDate = typeof body.startDate === 'string' ? body.startDate : '';
    if (!productId || productId.length > 128 || !['Facebook & Instagram', 'Facebook', 'Instagram', 'LinkedIn'].includes(platform) || !goal || goal.length > 180 || audience.length > 240 || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      return NextResponse.json({ error: 'Choose a service, platform, goal and valid start date.' }, { status: 400 });
    }
    const start = new Date(startDate + 'T12:00:00Z');
    if (!Number.isFinite(start.getTime()) || startDate !== start.toISOString().slice(0, 10)) return NextResponse.json({ error: 'Invalid start date.' }, { status: 400 });

    const { data: product, error: productError } = await supabaseAdmin
      .from('products')
      .select('id,name,category,price,target_audience,pain_points,knowledge_base,brand_tone')
      .eq('id', productId)
      .single();
    if (productError || !product) return NextResponse.json({ error: 'Selected service or offer was not found.' }, { status: 404 });

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return NextResponse.json({ error: 'Gemini is not configured. Add GEMINI_API_KEY to the deployment environment.' }, { status: 503 });
    const productFacts = {
      name: product.name, category: product.category, price: product.price,
      audience: audience || product.target_audience, painPoints: product.pain_points,
      verifiedBenefits: product.knowledge_base, brandTone: String(product.brand_tone || '').split('||MEDIA:')[0]
    };
    const prompt = `Create a practical ${duration}-day organic social media content calendar for Nexora AI's owner.
Start date: ${startDate}. Platform: ${platform}. Primary goal: ${goal}.
Use only the verified business facts below. Do not invent testimonials, customer results, certifications, discounts, prices, product claims or guarantees.
Make all posts distinct. Rotate through these themes with new examples each week: educational, problem/solution, demonstration, behind-the-scenes/process, FAQ/objection, proof only if supplied (otherwise a transparent build-in-public post), and clear enquiry CTA.
Write in concise natural English. Captions should be ready for owner review. Hashtags: 3-5 relevant tags, no spam.
Every creative brief must be achievable with a simple product image, screenshot, or short phone video. Include a clear CTA.
Business facts: ${JSON.stringify(productFacts)}
Return exactly ${duration} ordered daily entries. Keep each caption under 45 words and each other field under 15 words. Include contentPillar, objective, hook, caption, hashtags (array), creativeBrief, and cta.`;
    const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });
    const response = await ai.models.generateContent({
      model: process.env.NEXORA_CALENDAR_MODEL?.trim() || 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            days: { type: Type.ARRAY, minItems: duration, maxItems: duration, items: {
              type: Type.OBJECT,
              properties: {
                
                contentPillar: { type: Type.STRING }, objective: { type: Type.STRING },
                hook: { type: Type.STRING }, caption: { type: Type.STRING },
                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                creativeBrief: { type: Type.STRING }, cta: { type: Type.STRING }
              },
              required: ['contentPillar','objective','hook','caption','hashtags','creativeBrief','cta']
            }}
          },
          required: ['days']
        }
      }
    });
    const parsed = JSON.parse(response.text || '{}');
    if (!Array.isArray(parsed.days) || parsed.days.length !== duration) throw new Error('Incomplete calendar');
    const days = parsed.days.map((day: Record<string, unknown>, index: number) => {
      const field = (key:string) => {
        const value = day?.[key];
        if (typeof value !== 'string' || !value.trim()) throw new Error('Missing calendar field');
        return value.trim();
      };
      if (!Array.isArray(day.hashtags) || !day.hashtags.every(tag=>typeof tag==='string')) throw new Error('Invalid hashtags');
      return {
        date: new Date(start.getTime()+index*86400000).toISOString().slice(0,10), platform,
        contentPillar:field('contentPillar'), objective:field('objective'), hook:field('hook'),
        caption:field('caption'), creativeBrief:field('creativeBrief'), cta:field('cta'), hashtags:day.hashtags
      };
    });
    const record = {
      id: randomUUID(), createdAt: new Date().toISOString(), productId,
      productName: product.name, platform, goal, audience: audience || product.target_audience,
      startDate, days, tokensUsed: response.usageMetadata?.totalTokenCount || 0,
      status: 'draft'
    };
    const payload = Buffer.from(JSON.stringify(record));
    if (payload.length > 65536) return NextResponse.json({error:'Calendar exceeds private storage size. Try a shorter plan.'},{status:422});
    const bucket = await privateBucket();
    const { error } = await bucket.upload(record.id + '.json', payload, { contentType: 'application/json', upsert: false });
    if (error) throw error;
    return NextResponse.json({ success: true, calendar: record }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('429')) return NextResponse.json({ error: 'Gemini quota reached. Try again later; no calendar was saved.' }, { status: 429 });
    return NextResponse.json({ error: 'Could not generate or securely save the calendar. Check Gemini and private Supabase storage configuration.' }, { status: 503 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const id = req.nextUrl.searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: 'Invalid calendar ID.' }, { status: 400 });
  try {
    const bucket = await privateBucket();
    const { error } = await bucket.remove([id + '.json']);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Calendar could not be deleted.' }, { status: 503 });
  }
}
