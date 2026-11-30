import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  const reqUrl = new URL(req.url);
  const { searchParams, origin } = reqUrl;

  const headline = (searchParams.get('headline') || 'Upgrade Your Results Today')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90);
  const offer = (searchParams.get('offer') || 'Featured Offer')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 42);
  const cta = (searchParams.get('cta') || 'Book Now')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  const scene = (searchParams.get('scene') || offer)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  const variant = Number(searchParams.get('variant') || '0') % 3;

  // Fetch the real AI / HD commercial photo from /api/meta/visual
  let bgDataUri: string | null = null;
  try {
    const visualRes = await fetch(
      `${origin}/api/meta/visual?prompt=${encodeURIComponent(`${offer} ${scene}`)}&scene=${variant}`,
      { cache: 'no-store' }
    );
    if (visualRes.ok) {
      const buf = Buffer.from(await visualRes.arrayBuffer());
      const mime = visualRes.headers.get('content-type') || 'image/jpeg';
      bgDataUri = `data:${mime};base64,${buf.toString('base64')}`;
    }
  } catch {
    bgDataUri = null;
  }

  const accents = [
    { badgeBg: '#F59E0B', badgeText: '#09090B', border: '#FBBF24' },
    { badgeBg: '#10B981', badgeText: '#042F2E', border: '#34D399' },
    { badgeBg: '#EC4899', badgeText: '#FFFFFF', border: '#F472B6' },
  ];
  const palette = accents[variant] || accents[0];

  return new ImageResponse(
    (
      <div
        style={{
          width: '1080px',
          height: '1080px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          backgroundColor: '#111827',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Full-Bleed Real Commercial Photography Background */}
        {bgDataUri && (
          <img
            src={bgDataUri}
            width={1080}
            height={1080}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '1080px',
              height: '1080px',
              objectFit: 'cover',
            }}
          />
        )}

        {/* Editorial Bottom Gradient Scrim (Keeps top 55% photo crystal clear & vibrant) */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '1080px',
            height: '1080px',
            display: 'flex',
            background:
              'linear-gradient(180deg, rgba(9,9,13,0.45) 0%, rgba(9,9,13,0.08) 42%, rgba(9,9,13,0.86) 76%, rgba(9,9,13,0.96) 100%)',
          }}
        />

        {/* Top Row: Brand Pill */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '54px 60px 0 60px',
          }}
        >
          <div
            style={{
              display: 'flex',
              padding: '14px 30px',
              borderRadius: '999px',
              backgroundColor: 'rgba(15, 15, 22, 0.78)',
              border: `2px solid ${palette.border}`,
              color: '#FFFFFF',
              fontSize: '26px',
              fontWeight: 700,
            }}
          >
            {offer}
          </div>

          <div
            style={{
              display: 'flex',
              padding: '10px 22px',
              borderRadius: '12px',
              backgroundColor: palette.badgeBg,
              color: palette.badgeText,
              fontSize: '22px',
              fontWeight: 800,
              letterSpacing: '1px',
            }}
          >
            FEATURED
          </div>
        </div>

        {/* Bottom Editorial Overlay: Headline + CTA */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '28px',
            padding: '0 60px 60px 60px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '56px',
              fontWeight: 800,
              lineHeight: 1.15,
              color: '#FFFFFF',
            }}
          >
            {headline}
          </div>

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
                padding: '20px 44px',
                borderRadius: '18px',
                backgroundColor: palette.badgeBg,
                color: palette.badgeText,
                fontSize: '30px',
                fontWeight: 800,
              }}
            >
              {`${cta} ->`}
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: '24px',
                fontWeight: 600,
                color: '#E4E4E7',
              }}
            >
              Limited Availability • Book Today
            </div>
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
