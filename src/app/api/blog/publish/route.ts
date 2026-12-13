import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const maxDuration = 60;

async function getBloggerAccessToken(): Promise<string> {
  const clientId = process.env.BLOGGER_CLIENT_ID?.trim();
  const clientSecret = process.env.BLOGGER_CLIENT_SECRET?.trim();
  const refreshToken = process.env.BLOGGER_REFRESH_TOKEN?.trim();

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Missing BLOGGER_CLIENT_ID, BLOGGER_CLIENT_SECRET, or BLOGGER_REFRESH_TOKEN');
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Google OAuth Token Error: ${data.error_description || data.error || 'Unknown error'}`);
  }
  return data.access_token;
}

// Har topic ke liye Gemini Imagen se unique, high-quality image bana kar Supabase Storage par upload karein
async function generateAndHostUniqueBlogImage(ai: GoogleGenAI, topic: string, keywords?: string): Promise<string> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  try {
    const imgPrompt = `Ultra-clean, modern editorial blog header photograph representing: "${topic}". Key themes: ${
      keywords || topic
    }. Crisp natural lighting, professional composition, high resolution, zero text or watermarks on the image.`;

    const imgRes = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: imgPrompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: '16:9',
      },
    });

    const base64Bytes = imgRes.generatedImages?.[0]?.image?.imageBytes;
    if (base64Bytes && supabaseUrl && supabaseKey) {
      const binaryBuffer = Buffer.from(base64Bytes, 'base64');
      const fileName = `blog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
      const cleanBaseUrl = supabaseUrl.replace(/\/$/, '');

      const uploadRes = await fetch(`${cleanBaseUrl}/storage/v1/object/nexora-reels/${fileName}`, {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'image/jpeg',
          'x-upsert': 'true',
        },
        body: binaryBuffer,
      });

      if (uploadRes.ok) {
        return `${cleanBaseUrl}/storage/v1/object/public/nexora-reels/${fileName}`;
      }
    }
  } catch (err) {
    console.error('Imagen generation fallback triggered:', err);
  }

  // Fallback: Unique topic-specific Pexels/Unsplash high-res photography (kabhi same image repeat nahi hogi)
  const slug = encodeURIComponent(
    (keywords || topic)
      .split(',')[0]
      .trim()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .split(/\s+/)
      .slice(0, 3)
      .join(',') || 'technology,business'
  );
  return `https://loremflickr.com/1200/630/${slug}?lock=${Date.now()}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { topic, keywords, imageUrl, labels } = body;

    if (!topic) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
    }

    const blogId = process.env.BLOGGER_BLOG_ID?.trim();
    if (!blogId) {
      return NextResponse.json({ error: 'Missing BLOGGER_BLOG_ID' }, { status: 500 });
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) {
      return NextResponse.json({ error: 'Missing GEMINI_API_KEY' }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey: geminiKey });

    // 1. Gemini se SEO Blog Article aur Unique Title likhwayein
    const prompt = `Write a comprehensive, engaging, SEO-optimized blog post in clean HTML format (use <h2>, <h3>, <p>, <ul>, <li>, <strong> tags only; do NOT include <h1>, <html>, <body> tags or markdown backticks) about: "${topic}".
Target keywords: ${keywords || topic}.
Structure:
- Strong, reader-friendly introduction (2 paragraphs)
- 4 detailed subheadings (<h2>) with practical steps, examples, and bullet points
- Clear conclusion with an actionable takeaway.
Keep the tone natural, authoritative, and easy to read.`;

    // Article aur Unique AI Featured Image dono parallel mein generate karein
    const [aiRes, generatedImageUrl] = await Promise.all([
      ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
      }),
      imageUrl?.trim()
        ? Promise.resolve(imageUrl.trim())
        : generateAndHostUniqueBlogImage(ai, topic, keywords),
    ]);

    let articleHtml = (aiRes.text || '').replace(/```html|```/g, '').trim();

    // 2. Har post ke liye unique, high-res featured image top par lagayein
    const safeAlt = topic.replace(/"/g, '').trim();
    const imageBlock = `<div style="text-align:center;margin-bottom:24px;"><img src="${generatedImageUrl}" alt="${safeAlt}" style="width:100%;max-height:480px;object-fit:cover;border-radius:12px;" /></div>`;
    articleHtml = `${imageBlock}\n${articleHtml}`;

    // 3. Blogger API v3 par bilkul NAYI live post create karein (isDraft: false)
    const accessToken = await getBloggerAccessToken();
    const bloggerRes = await fetch(
      `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts/?isDraft=false`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          kind: 'blogger#post',
          blog: { id: blogId },
          title: topic.trim(),
          content: articleHtml,
          labels: Array.isArray(labels) && labels.length > 0 ? labels : ['AI Guide', 'Nexora'],
        }),
      }
    );

    const postData = await bloggerRes.json();
    if (!bloggerRes.ok) {
      return NextResponse.json(
        { error: postData.error?.message || 'Blogger publish failed', details: postData },
        { status: bloggerRes.status }
      );
    }

    return NextResponse.json({
      success: true,
      postId: postData.id,
      title: postData.title,
      url: postData.url,
      imageUrl: generatedImageUrl,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
