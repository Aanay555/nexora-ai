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

// Multi-model fallback: agar ek model ka quota khatam ho toh agla model khud chal padega
async function generateArticleWithFallback(ai: GoogleGenAI, prompt: string): Promise<string> {
  const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
  let lastError: unknown = null;

  for (const modelName of models) {
    try {
      const res = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
      });
      const text = (res.text || '').replace(/```html|```/g, '').trim();
      if (text) return text;
    } catch (err) {
      lastError = err;
      console.warn(`Model ${modelName} failed or quota reached, switching to next model...`);
    }
  }

  throw lastError || new Error('All Gemini models reached their daily quota. Please try again after reset.');
}

// Zero-token relevant high-res photo fetcher (Pexels API agar key ho, warna topic-locked real photography)
async function getRelevantBlogImage(topic: string, keywords?: string): Promise<string> {
  const pexelsKey = process.env.PEXELS_API_KEY?.trim();
  const searchQuery = (keywords || topic)
    .split(',')[0]
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .slice(0, 4)
    .join(' ');

  if (pexelsKey) {
    try {
      const pexelsRes = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(searchQuery)}&per_page=10&orientation=landscape`,
        { headers: { Authorization: pexelsKey } }
      );
      if (pexelsRes.ok) {
        const data = await pexelsRes.json();
        const photos = data.photos || [];
        if (photos.length > 0) {
          const randomPhoto = photos[Math.floor(Math.random() * photos.length)];
          if (randomPhoto?.src?.large2x) return randomPhoto.src.large2x;
        }
      }
    } catch {
      // Fallback below
    }
  }

  const tags = encodeURIComponent(searchQuery.split(/\s+/).join(',') || 'technology,business');
  return `https://loremflickr.com/1200/630/${tags}?lock=${Date.now()}`;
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

    const prompt = `Write a comprehensive, engaging, SEO-optimized blog post in clean HTML format (use <h2>, <h3>, <p>, <ul>, <li>, <strong> tags only; do NOT include <h1>, <html>, <body> tags or markdown backticks) about: "${topic}".
Target keywords: ${keywords || topic}.
Structure:
- Strong, reader-friendly introduction (2 paragraphs)
- 4 detailed subheadings (<h2>) with practical steps, examples, and bullet points
- Clear conclusion with an actionable takeaway.
Keep the tone natural, authoritative, and easy to read.`;

    const [articleHtmlRaw, finalImageUrl] = await Promise.all([
      generateArticleWithFallback(ai, prompt),
      imageUrl?.trim() ? Promise.resolve(imageUrl.trim()) : getRelevantBlogImage(topic, keywords),
    ]);

    const safeAlt = topic.replace(/"/g, '').trim();
    const imageBlock = `<div style="text-align:center;margin-bottom:24px;"><img src="${finalImageUrl}" alt="${safeAlt}" style="width:100%;max-height:480px;object-fit:cover;border-radius:12px;" /></div>`;
    const articleHtml = `${imageBlock}\n${articleHtmlRaw}`;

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
      imageUrl: finalImageUrl,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
