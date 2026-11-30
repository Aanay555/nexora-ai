import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  const reqUrl = new URL(req.url);
  const { searchParams, origin } = reqUrl;

  const headline = (searchParams.get('headline') || 'Upgrade Your Results Today')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 88);
  const offer = (searchParams.get('offer') || 'Featured Offer')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  const cta = (searchParams.get('cta') || 'Book Now')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 22);
  const scene = (searchParams.get('scene') || offer)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  const customImg = (searchParams.get('customImg') || '').trim();
  const variant = Number(searchParams.get('variant') || '0') % 3;

  let bgDataUri: string | null = null;
  try {
    const targetVisualUrl =
      customImg && customImg.startsWith('https://')
        ? customImg
        : `${origin}/api/meta/visual?prompt=${encodeURIComponent(`${offer} ${scene}`)}&scene=${variant}`;

    const visualRes = await fetch(targetVisualUrl, { cache: 'no-store' });
    if (visualRes.ok) {
      const buf = Buffer.from(await visualRes.arrayBuffer());
      const mime = visualRes.headers.get('content-type') || 'image/jpeg';
      if (mime.startsWith('image/')) {
        bgDataUri = `data:${mime};base64,${buf.toString('base64')}`;
      }
    }
  } catch {
    bgDataUri = null;
  }

  const accents = [
    { badgeBg: '#F59E0B', badgeText: '#09090B', border: '#FBBF24', glow: 'rgba(245, 158, 11, 0.35)' },
    { badgeBg: '#10B981', badgeText: '#042F2E', border: '#34D399', glow: 'rgba(16, 185, 129, 0.35)' },
    { badgeBg: '#F43F5E', badgeText: '#FFFFFF', border: '#FB7185', glow: 'rgba(244, 63, 94, 0.35)' },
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
          backgroundColor: '#09090D',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Full-Bleed Commercial Product Photography */}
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

        {/* Top & Bottom Editorial Vignette */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '1080px',
            height: '1080px',
            display: 'flex',
            background:
              'linear-gradient(180deg, rgba(9,9,13,0.62) 0%, rgba(9,9,13,0.05) 36%, rgba(9,9,13,0.75) 68%, rgba(9,9,13,0.97) 100%)',
          }}
        />

        {/* Top Header Bar */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '50px 56px 0 56px',
          }}
        >
          <div
            style={{
              display: 'flex',
              padding: '14px 28px',
              borderRadius: '999px',
              backgroundColor: 'rgba(10, 10, 16, 0.84)',
              border: `2px solid ${palette.border}`,
              color: '#FFFFFF',
              fontSize: '25px',
              fontWeight: 800,
            }}
          >
            {offer}
          </div>

          <div
            style={{
              display: 'flex',
              padding: '12px 24px',
              borderRadius: '999px',
              backgroundColor: 'rgba(10, 10, 16, 0.84)',
              border: '2px solid rgba(255,255,255,0.25)',
              color: '#FDE68A',
              fontSize: '22px',
              fontWeight: 800,
            }}
          >
            ★ 4.9 VERIFIED
          </div>
        </div>

        {/* Bottom Glassmorphic Commercial Card */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            margin: '0 48px 48px 48px',
            padding: '40px 44px',
            borderRadius: '32px',
            backgroundColor: 'rgba(12, 12, 18, 0.88)',
            border: `2px solid ${palette.border}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '50px',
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
              paddingTop: '8px',
            }}
          >
            <div
              style={{
                display: 'flex',
                padding: '18px 40px',
                borderRadius: '18px',
                backgroundColor: palette.badgeBg,
                color: palette.badgeText,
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
                fontWeight: 700,
                color: '#E4E4E7',
              }}
            >
              Limited Slots • Fast Delivery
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
