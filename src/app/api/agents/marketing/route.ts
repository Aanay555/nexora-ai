import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { supabaseAdmin } from '@/app/lib/supabase';

async function generateWithFailover(prompt: string, responseSchema: any) {
  const apiKeys = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_BACKUP].filter(
    (k): k is string => Boolean(k && k.trim())
  );
  const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite'];
  let lastError: any;

  for (const key of apiKeys) {
    const client = new GoogleGenAI({
      apiKey: key,
      httpOptions: { apiVersion: 'v1beta' },
    });

    for (const modelName of modelsToTry) {
      try {
        const res = await client.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        return res;
      } catch (err: any) {
        lastError = err;
        await new Promise((resolve) => setTimeout(resolve, 1200));
        continue;
      }
    }
  }

  throw lastError || new Error('All Gemini API keys/models exhausted');
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .select('*, products(name)')
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ campaigns: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch campaigns' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const startTime = Date.now();
  try {
    const {
      productId,
      platform = 'Facebook & Instagram Ads',
      location = 'Global / Remote',
      dailyBudget = '25',
    } = await req.json();

    if (!productId) {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 });
    }

    const { data: product, error: prodErr } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (prodErr || !product) {
      return NextResponse.json({ error: 'Offer not found' }, { status: 404 });
    }

    const prompt = `You are a senior human direct-response media buyer and performance ad strategist.
Create 3 high-converting, completely authentic ad campaigns for "${platform}" tailored to:
- Target Location: ${location}
- Daily Ad Budget: $${dailyBudget}/day

OFFER / PRODUCT DETAILS:
- Name: ${product.name}
- Category: ${product.category}
- Price: $${product.price}
- Ideal Audience: ${product.target_audience}
- Core Pain Points: ${product.pain_points}
- Verified Deliverables / Knowledge Base: ${product.knowledge_base}
- Brand Tone: ${product.brand_tone}

STRICT ANTI-AI HUMAN COPYWRITING RULES (CRITICAL):
- Write like a real, sharp human marketer—NEVER sound like generic AI.
- BANNED WORDS & CLICHES: Never use "game-changer", "elevate", "unlock", "skyrocket", "delve", "unleash", "seamless", "revolutionize", "in today's fast-paced world", or spammy hashtag blocks.
- Use natural, conversational sentences, concrete specifics from the offer, and real customer pain points.
- Each of the 3 variations must use a distinct angle:
  1. Direct Pain-Point & Immediate Solution
  2. Specific Outcome / Proof-of-Value
  3. Scarcity / Limited-Slot Direct Offer

PLATFORM-SPECIFIC OUTPUT REQUIREMENTS:
- If platform is "YouTube Video Ads": "visual_or_video_script" MUST be a 30-second video ad storyboard with [0-5s Pattern-Interrupt Hook], [5-20s Visual Demo & Voiceover], and [20-30s Clear CTA].
- If platform is "Google Search Ads": "ad_copy" MUST include 3 Search Headlines (max 30 chars each) + 2 Descriptions (max 90 chars each), and "audience_targeting" MUST list High-Intent Buyer Keywords + Negative Keywords for ${location}.
- If platform is "Facebook & Instagram Ads", "LinkedIn Ads / B2B", or "X (Twitter) Ads": "visual_or_video_script" MUST describe the exact ad image/reel creative layout + a ready-to-use AI image generator prompt, and "audience_targeting" MUST specify Age, Interests, Location (${location}), and how to split the $${dailyBudget}/day budget.`;

    const response = await generateWithFailover(prompt, {
      type: Type.OBJECT,
      properties: {
        reasoning: {
          type: Type.STRING,
          description: 'Media buying strategy explaining audience targeting and budget allocation for this location.',
        },
        ads: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              hook_angle: {
                type: Type.STRING,
                description: 'Scroll-stopping ad headline or opening hook.',
              },
              ad_copy: {
                type: Type.STRING,
                description: 'Natural, human-sounding primary ad text or search ad headlines/descriptions.',
              },
              visual_or_video_script: {
                type: Type.STRING,
                description: 'Exact image creative layout + AI image prompt, OR 30-second YouTube video ad script.',
              },
              audience_targeting: {
                type: Type.STRING,
                description: 'Location, age/interests or buyer keywords, and daily budget split.',
              },
              cta_button: {
                type: Type.STRING,
                description: 'Exact CTA button text (e.g., Book Now, Send Message, Get Quote, Learn More).',
              },
            },
            required: [
              'hook_angle',
              'ad_copy',
              'visual_or_video_script',
              'audience_targeting',
              'cta_button',
            ],
          },
        },
      },
      required: ['reasoning', 'ads'],
    });

    const latencyMs = Date.now() - startTime;
    const tokensUsed = response.usageMetadata?.totalTokenCount || 0;
    const parsed = JSON.parse(response.text || '{}');
    const ads = Array.isArray(parsed.ads) ? parsed.ads : [];

    if (ads.length > 0) {
      const rowsToInsert = ads.map(
        (ad: {
          hook_angle: string;
          ad_copy: string;
          visual_or_video_script: string;
          audience_targeting: string;
          cta_button: string;
        }) => ({
          product_id: product.id,
          platform,
          hook_angle: ad.hook_angle,
          post_copy: JSON.stringify({
            location,
            daily_budget: dailyBudget,
            ad_copy: ad.ad_copy,
            visual_or_video_script: ad.visual_or_video_script,
            audience_targeting: ad.audience_targeting,
            cta_button: ad.cta_button,
          }),
          status: 'draft',
        })
      );

      const { error: insertErr } = await supabaseAdmin.from('campaigns').insert(rowsToInsert);
      if (insertErr) {
        return NextResponse.json({ error: insertErr.message }, { status: 500 });
      }
    }

    await supabaseAdmin.from('agent_logs').insert([
      {
        product_id: product.id,
        agent_name: 'AdCreativeStrategist',
        user_message: `Generate ${platform} ads for ${product.name} (${location}, $${dailyBudget}/day)`,
        ai_reasoning: parsed.reasoning || `Created ${ads.length} ${platform} campaigns for ${location}.`,
        tool_called: 'build_paid_ad_pack',
        guardrail_triggered: false,
        tokens_used: tokensUsed,
        latency_ms: latencyMs,
      },
    ]);

    return NextResponse.json({
      telemetry: {
        reasoning: parsed.reasoning || 'Ad campaigns and targeting generated successfully.',
        tokens_used: tokensUsed,
        latency_ms: latencyMs,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Ad Strategist temporarily busy. Please try again in a few seconds.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { campaignId, status, hook_angle, post_copy } = body;

    if (!campaignId) {
      return NextResponse.json({ error: 'campaignId is required' }, { status: 400 });
    }

    const updates: Record<string, string> = {};
    if (status) updates.status = status;
    if (typeof hook_angle === 'string') updates.hook_angle = hook_angle;
    if (typeof post_copy === 'string') updates.post_copy = post_copy;

    const { data, error } = await supabaseAdmin
      .from('campaigns')
      .update(updates)
      .eq('id', campaignId)
      .select('*, products(name)')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ campaign: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update campaign' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Campaign ID is required for deletion' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('campaigns').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete campaign' }, { status: 500 });
  }
}
