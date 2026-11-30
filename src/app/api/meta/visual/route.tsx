import { NextRequest, NextResponse } from 'next/server';

const CATEGORY_PHOTO_BANK: Record<string, string[]> = {
  hair: [
    'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=1080&q=85&fit=crop',
  ],
  skin: [
    'https://images.unsplash.com/photo-1570194065650-d99fb4b38b15?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1612817288484-6f916006741a?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=1080&q=85&fit=crop',
  ],
  ai: [
    'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1080&q=85&fit=crop',
  ],
  fitness: [
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1080&q=85&fit=crop',
  ],
  food: [
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1080&q=85&fit=crop',
  ],
  default: [
    'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1080&q=85&fit=crop',
    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1080&q=85&fit=crop',
  ],
};

function pickCategoryFallbackUrl(query: string, sceneIdx: number): string {
  const lower = query.toLowerCase();
  let bucket = CATEGORY_PHOTO_BANK.default;

  if (lower.includes('hair') || lower.includes('oil') || lower.includes('shampoo') || lower.includes('herbal')) {
    bucket = CATEGORY_PHOTO_BANK.hair;
  } else if (lower.includes('skin') || lower.includes('cream') || lower.includes('serum') || lower.includes('beauty')) {
    bucket = CATEGORY_PHOTO_BANK.skin;
  } else if (
    lower.includes('ai') ||
    lower.includes('agent') ||
    lower.includes('software') ||
    lower.includes('marketing') ||
    lower.includes('saas') ||
    lower.includes('automation')
  ) {
    bucket = CATEGORY_PHOTO_BANK.ai;
  } else if (lower.includes('gym') || lower.includes('fitness') || lower.includes('health') || lower.includes('workout')) {
    bucket = CATEGORY_PHOTO_BANK.fitness;
  } else if (lower.includes('food') || lower.includes('restaurant') || lower.includes('coffee') || lower.includes('cafe')) {
    bucket = CATEGORY_PHOTO_BANK.food;
  }

  return bucket[Math.abs(sceneIdx) % bucket.length];
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const prompt = (searchParams.get('prompt') || 'Luxury commercial product photography').trim().slice(0, 260);
  const scene = Number(searchParams.get('scene') || '0') || 0;
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  const sceneAngles = [
    'ultra-clean hero commercial product photography, dramatic golden studio rim lighting, shallow depth of field, vibrant colors, zero text on image',
    'editorial lifestyle scene showing happy customer experiencing the product, bright natural commercial lighting, zero text on image',
    'macro luxury close-up product shot on reflective dark stone with warm bokeh highlights, zero text on image',
  ];
  const fullPrompt = `${prompt}, ${sceneAngles[Math.abs(scene) % sceneAngles.length]}`;

  if (geminiKey) {
    try {
      const imagenRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instances: [{ prompt: fullPrompt }],
            parameters: { sampleCount: 1, aspectRatio: '1:1' },
          }),
        }
      );

      if (imagenRes.ok) {
        const data = await imagenRes.json();
        const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
        const mime = data?.predictions?.[0]?.mimeType || 'image/png';
        if (b64) {
          return new NextResponse(Buffer.from(b64, 'base64'), {
            status: 200,
            headers: { 'Content-Type': mime, 'Cache-Control': 'no-store' },
          });
        }
      }
    } catch {
      // Fallback below
    }

    try {
      const geminiImgRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Create a high-end commercial advertisement photograph: ${fullPrompt}` }] }],
          }),
        }
      );

      if (geminiImgRes.ok) {
        const data = await geminiImgRes.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
          if (part?.inlineData?.data && part?.inlineData?.mimeType?.startsWith('image/')) {
            return new NextResponse(Buffer.from(part.inlineData.data, 'base64'), {
              status: 200,
              headers: { 'Content-Type': part.inlineData.mimeType, 'Cache-Control': 'no-store' },
            });
          }
        }
      }
    } catch {
      // Fallback below
    }
  }

  const fallbackUrl = pickCategoryFallbackUrl(prompt, scene);
  const photoRes = await fetch(fallbackUrl, { cache: 'force-cache' });
  const arrayBuffer = await photoRes.arrayBuffer();

  return new NextResponse(Buffer.from(arrayBuffer), {
    status: 200,
    headers: {
      'Content-Type': photoRes.headers.get('content-type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
