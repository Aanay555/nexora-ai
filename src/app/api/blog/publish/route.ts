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

    // 1. Gemini se SEO Blog Article likhwayein
    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const prompt = `Write an engaging, SEO-optimized blog post in clean HTML format (use <h2>, <h3>, <p>, <ul>, <li>, <strong> tags only; do NOT include <html> or <body> tags or markdown backticks) about: "${topic}".
Target keywords: ${keywords || topic}.
Structure:
- Catchy introduction
- 3 to 4 informative subheadings with actionable advice
- Short conclusion with a helpful call to action.
Keep the tone clear, helpful, and natural.`;

    const aiRes = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
    });

    let articleHtml = (aiRes.text || '').replace(/```html|```/g, '').trim();

    // 2. Agar Featured Image URL diya gaya hai toh article ke top par lagayein
    const finalImageUrl =
      imageUrl?.trim() ||
      `https://image.pollinations.ai/prompt/${encodeURIComponent(topic + ' clean editorial blog header photography')}?width=1200&height=630&nologo=true`;

    const imageBlock = `<div style="text-align:center;margin-bottom:24px;"><img src="${finalImageUrl}" alt="${topic.replace(/"/g, '')}" style="max-width:100%;height:auto;border-radius:12px;" /></div>`;
    articleHtml = `${imageBlock}\n${articleHtml}`;

    // 3. Blogger API v3 par live post publish karein
    const accessToken = await getBloggerAccessToken();
    const bloggerRes = await fetch(
      `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts/`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          kind: 'blogger#post',
          blog: { id: blogId },
          title: topic,
          content: articleHtml,
          labels: Array.isArray(labels) ? labels : ['AI Guide', 'Nexora'],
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
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}