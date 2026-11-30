import { NextRequest, NextResponse } from 'next/server';

const CATEGORY_PHOTO_BANK: Record<string, string[]> = {
  hair: [
    'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=1080&q=90&fit=crop',
  ],
  skin: [
    'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1612817288484-6f916006741a?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1570194065650-d99fb4b38b15?w=1080&q=90&fit=crop',
  ],
  perfume: [
    'https://images.unsplash.com/photo-1541643600914-78b084683601?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=1080&q=90&fit=crop',
  ],
  fashion: [
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1080&q=90&fit=crop',
  ],
  tech: [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=1080&q=90&fit=crop',
  ],
  ai: [
    'https://images.unsplash.com/photo-1639322537228-f710d846310a?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1080&q=90&fit=crop',
  ],
  fitness: [
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1080&q=90&fit=crop',
  ],
  food: [
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1080&q=90&fit=crop',
  ],
  default: [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1080&q=90&fit=crop',
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1080&q=90&fit=crop',
  ],
};

function pickCategoryFallbackUrl(query: string, sceneIdx: number): string {
  const lower = query.toLowerCase();
  let bucket = CATEGORY_PHOTO_BANK.default;

  if (lower.includes('hair') || lower.includes('oil') || lower.includes('shampoo') || lower.includes('herbal')) {
    bucket = CATEGORY_PHOTO_BANK.hair;
  } else if (lower.includes('skin') || lower.includes('cream') || lower.includes('serum') || lower.includes('beauty') || lower.includes('glow')) {
    bucket = CATEGORY_PHOTO_BANK.skin;
  } else if (lower.includes('perfume') || lower.includes('fragrance') || lower.includes('attar') || lower.includes('scent')) {
    bucket = CATEGORY_PHOTO_BANK.perfume;
  } else if (lower.includes('cloth') || lower.includes('fashion') || lower.includes('dress') || lower.includes('wear') || lower.includes('bag')) {
    bucket = CATEGORY_PHOTO_BANK.fashion;
  } else if (lower.includes('watch') || lower.includes('phone') || lower.includes('headphone') || lower.includes('gadget') || lower.includes('tech')) {
    bucket = CATEGORY_PHOTO_BANK.tech;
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
    'award-winning commercial studio hero product photograph on dark architectural stone podium, warm golden rim light, crisp reflections, ultra-detailed 8k, no text or labels',
    'editorial luxury lifestyle advertisement photograph showing glowing results and elegance, soft warm sunlight, shallow depth of field, no text',
    'dramatic macro product showcase with botanical/luxury textures, rich contrast, commercial campaign aesthetic, no text',
  ];
  const fullPrompt = `${prompt}, ${sceneAngles[Math.abs(scene) % sceneAngles.length]}`;

  if (geminiKey) {
    // 1. Primary: Gemini 2.5 Flash Image (Fast, reliable, high-detail studio photography)
    try {
      const geminiImgRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Generate an ultra-realistic commercial studio advertisement photograph: ${fullPrompt}` }] }],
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
              headers: {
                'Content-Type': part.inlineData.mimeType,
                'Cache-Control': 'public, max-age=86400',
              },
            });
          }
        }
      }
    } catch {
      // Fallback below
    }

    // 2. Secondary: Imagen 3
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
            headers: {
              'Content-Type': mime,
              'Cache-Control': 'public, max-age=86400',
            },
          });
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
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
