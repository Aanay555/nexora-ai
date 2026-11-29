import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

async function generateProductVisualDataUri(promptText: string): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  // 1. Try Gemini Image Generation first
  if (geminiKey) {
    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Create a clean, ultra-high-resolution commercial studio product advertisement photograph with dramatic lighting and zero text on the image for: ${promptText}`,
                  },
                ],
              },
            ],
          }),
        }
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
          if (part?.inlineData?.data && part?.inlineData?.mimeType?.startsWith('image/')) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          }
        }
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Reliable AI Visual Fallback so every post has a real custom visual
  try {
    const cleanPrompt = encodeURIComponent(
      `commercial luxury studio photography, vibrant lighting, ${promptText}, 4k, no text, no watermark`
    );
    const seed = Math.abs(
      promptText.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
    ) % 99999;
    const fallbackUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=900&height=900&seed=${seed}&nologo=true`;
    const imgRes = await fetch(fallbackUrl, { cache: 'no-store' });
    if (imgRes.ok) {
      const arrayBuffer = await imgRes.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
      if (contentType.startsWith('image/') && base64.length > 500) {
        return `data:${contentType};base64,${base64}`;
      }
    }
  } catch {
    // Continue with styled layout if offline
  }

  return null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const headline = (searchParams.get('headline') || 'Upgrade Your Results Today')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 95);
  const offer = (searchParams.get('offer') || 'Featured Offer')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 45);
  const cta = (searchParams.get('cta') || 'Book Now')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 26);
  const scene = (searchParams.get('scene') || offer)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  const variant = Number(searchParams.get('variant') || '0') % 3;

  const themes = [
    {
      bg: 'linear-gradient(135deg, #0D1117 0%, #161B26 55%, #1E293B 100%)',
      accent: '#F59E0B',
      accentSoft: 'rgba(245, 158, 11, 0.18)',
      titleColor: '#FEF3C7',
      ctaBg: 'linear-gradient(90deg, #FCD34D 0%, #F59E0B 100%)',
      ctaText: '#09090B',
    },
    {
      bg: 'linear-gradient(135deg, #06211A 0%, #0B3328 55%, #124738 100%)',
      accent: '#34D399',
      accentSoft: 'rgba(52, 211, 153, 0.18)',
      titleColor: '#ECFDF5',
      ctaBg: 'linear-gradient(90deg, #6EE7B7 0%, #10B981 100%)',
      ctaText: '#042F2E',
    },
    {
      bg: 'linear-gradient(135deg, #170E29 0%, #231442 55%, #311B5C 100%)',
      accent: '#F472B6',
      accentSoft: 'rgba(244, 114, 182, 0.2)',
      titleColor: '#FDF2F8',
      ctaBg: 'linear-gradient(90deg, #F9A8D4 0%, #EC4899 100%)',
      ctaText: '#1F091D',
    },
  ];

  const theme = themes[variant] || themes[0];
  const visualDataUri = await generateProductVisualDataUri(`${offer} - ${scene}`);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1080px',
          height: '1080px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: theme.bg,
          color: '#FAFAFA',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '12px 26px',
              borderRadius: '999px',
              background: theme.accentSoft,
              border: `2px solid ${theme.accent}`,
              color: theme.titleColor,
              fontSize: '24px',
              fontWeight: 700,
            }}
          >
            {offer}
          </div>
          <div
            style={{
              display: 'flex',
              color: theme.accent,
              fontSize: '22px',
              fontWeight: 800,
              letterSpacing: '2px',
            }}
          >
            NEXORA STUDIO
          </div>
        </div>

        {/* Center Split: AI Visual Artwork + Headline */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '40px',
            marginTop: '20px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              gap: '22px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: '50px',
                fontWeight: 800,
                lineHeight: 1.18,
                color: theme.titleColor,
              }}
            >
              {headline}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '24px',
                color: '#E4E4E7',
                lineHeight: 1.4,
              }}
            >
              {scene}
            </div>
          </div>

          {visualDataUri && (
            <div
              style={{
                display: 'flex',
                width: '430px',
                height: '480px',
                borderRadius: '32px',
                overflow: 'hidden',
                border: `3px solid ${theme.accent}`,
                boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
                flexShrink: 0,
              }}
            >
              <img
                src={visualDataUri}
                width={430}
                height={480}
                style={{
                  width: '430px',
                  height: '480px',
                  objectFit: 'cover',
                }}
              />
            </div>
          )}
        </div>

        {/* Bottom CTA Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTopWidth: '2px',
            borderTopStyle: 'solid',
            borderTopColor: 'rgba(255, 255, 255, 0.16)',
            paddingTop: '32px',
          }}
        >
          <div
            style={{
              display: 'flex',
              padding: '18px 40px',
              borderRadius: '18px',
              background: theme.ctaBg,
              color: theme.ctaText,
              fontSize: '28px',
              fontWeight: 800,
            }}
          >
            {`${cta} ->`}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '22px',
              color: '#D4D4D8',
              fontWeight: 600,
            }}
          >
            Instant AI Concierge • Limited Slots
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1080,
    }
  );
}
