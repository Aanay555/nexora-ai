import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { randomUUID } from 'node:crypto';
import { owner } from '../../../lib/owner';
import { supabaseAdmin } from '../../../lib/supabase';

export const maxDuration = 60;
const BUCKET = 'nexora-private-seo-drafts';

async function getBucket() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) throw new Error('Private storage requires service-role configuration.');
  const storage = supabaseAdmin.storage;
  let bucket = await storage.getBucket(BUCKET);
  if (!bucket.data) {
    const created = await storage.createBucket(BUCKET, { public: false, fileSizeLimit: 262144 });
    if (created.error) {
      bucket = await storage.getBucket(BUCKET);
      if (!bucket.data) throw created.error;
    } else bucket = await storage.getBucket(BUCKET);
  }
  if (bucket.data?.public !== false) throw new Error('SEO draft bucket must be private.');
  return storage.from(BUCKET);
}

function cleanText(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function safeArticleHtml(value: string) {
  // Restrict generated article markup to a small semantic allowlist before preview or Blogger publishing.
  return value
    .replace(/<(script|style|iframe|object|embed|form|svg|math)[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*(javascript:|data:text\/html)[\s\S]*?\2/gi, '$1="#"')
    .replace(/<(?!\/?(?:h2|h3|p|ul|ol|li|strong|em|blockquote|a|code|pre|hr)\b)[^>]*>/gi, '');
}

export async function GET(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  try {
    const bucket = await getBucket();
    const { data, error } = await bucket.list('', { limit: 30, sortBy: { column: 'created_at', order: 'desc' } });
    if (error) throw error;
    const drafts = await Promise.all((data || []).map(async file => {
      const { data: blob } = await bucket.download(file.name);
      if (!blob) return null;
      try { return JSON.parse(await blob.text()); } catch { return null; }
    }));
    return NextResponse.json({ drafts: drafts.filter(Boolean) }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Private SEO draft storage is unavailable. Check Supabase service-role configuration.' }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  if (!req.headers.get('content-type')?.toLowerCase().includes('application/json')) return NextResponse.json({ error: 'JSON content type required.' }, { status: 415 });
  try {
    const body = await req.json();
    const topic = cleanText(body.topic, 180);
    const keywords = cleanText(body.keywords, 500);
    const audience = cleanText(body.audience, 180);
    const intent = cleanText(body.intent, 80) || 'Informational';
    if (topic.length < 8 || keywords.length < 3 || !['Informational','Commercial','Transactional','Local'].includes(intent)) {
      return NextResponse.json({ error: 'Enter a clear topic, target keywords and a valid search intent.' }, { status: 400 });
    }
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return NextResponse.json({ error: 'Gemini is not configured.' }, { status: 503 });
    const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });
    const prompt = `Create a useful, original SEO article draft for a small business/AI automation website.
Topic: ${topic}
Primary and secondary keywords: ${keywords}
Audience: ${audience || 'Small business owners and operators'}
Search intent: ${intent}
Requirements:
- Natural human-first writing. Answer the searcher's question directly in the opening.
- Create a concise SEO title (max 60 characters), meta description (140-160 characters), URL slug, and 2-3 sentence excerpt.
- Article HTML must use only semantic h2, h3, p, ul, ol, li, strong, em, blockquote, a, code and pre tags. No h1, scripts, styles, inline event handlers or external image.
- At least 5 meaningful H2 sections, practical steps/examples, one FAQ section with 3-5 real questions, and a concise conclusion.
- Use primary keyword naturally in title, opening, one heading and meta description; avoid keyword stuffing.
- No invented statistics, studies, testimonials, customer outcomes, product claims, prices, dates or citations. If current facts are needed, mark them as requiring source verification rather than fabricating.
- Include a short internal-link suggestions array of 3 relevant anchor text ideas, but do not invent URLs.
- Include a 3-5 item fact-check checklist.
Return JSON with title, metaDescription, slug, excerpt, articleHtml, internalLinkSuggestions, factCheckChecklist.`;
    const response = await ai.models.generateContent({
      model: process.env.NEXORA_SEO_MODEL?.trim() || 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title:{type:Type.STRING}, metaDescription:{type:Type.STRING},
            slug:{type:Type.STRING}, excerpt:{type:Type.STRING}, articleHtml:{type:Type.STRING},
            internalLinkSuggestions:{type:Type.ARRAY,items:{type:Type.STRING}},
            factCheckChecklist:{type:Type.ARRAY,items:{type:Type.STRING}}
          },
          required:['title','metaDescription','slug','excerpt','articleHtml','internalLinkSuggestions','factCheckChecklist']
        }
      }
    });
    const draft = JSON.parse(response.text || '{}');
    const html = safeArticleHtml(String(draft.articleHtml || ''));
    if (!draft.title || draft.title.length > 90 || !draft.metaDescription || !draft.slug || !html.includes('<h2')) {
      throw new Error('SEO article output did not pass quality checks.');
    }
    const record = {
      id: randomUUID(), createdAt: new Date().toISOString(), topic, keywords, audience, intent,
      title: cleanText(draft.title, 90), metaDescription: cleanText(draft.metaDescription, 180),
      slug: cleanText(draft.slug, 100).toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,''),
      excerpt: cleanText(draft.excerpt, 500), articleHtml: html,
      internalLinkSuggestions: Array.isArray(draft.internalLinkSuggestions) ? draft.internalLinkSuggestions.slice(0,5).map((x:unknown)=>cleanText(x,140)) : [],
      factCheckChecklist: Array.isArray(draft.factCheckChecklist) ? draft.factCheckChecklist.slice(0,6).map((x:unknown)=>cleanText(x,180)) : [],
      tokensUsed: response.usageMetadata?.totalTokenCount || 0, status:'draft'
    };
    const bucket = await getBucket();
    const { error } = await bucket.upload(record.id + '.json', Buffer.from(JSON.stringify(record)), { contentType:'application/json', upsert:false });
    if (error) throw error;
    return NextResponse.json({ success:true, draft:record }, { headers:{'Cache-Control':'no-store'} });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('429')) return NextResponse.json({error:'Gemini quota reached. No draft was saved.'},{status:429});
    return NextResponse.json({error:'Could not generate or securely save the SEO draft. Check Gemini and private Supabase storage.'},{status:503});
  }
}

export async function DELETE(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({error:'Owner sign-in required.'},{status:401});
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({error:'Invalid request origin.'},{status:403});
  const id = req.nextUrl.searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({error:'Invalid draft ID.'},{status:400});
  try {
    const bucket=await getBucket();
    const {error}=await bucket.remove([id+'.json']);
    if(error)throw error;
    return NextResponse.json({success:true});
  } catch {
    return NextResponse.json({error:'Draft could not be deleted.'},{status:503});
  }
}
