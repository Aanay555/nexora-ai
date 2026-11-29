import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const headline = (searchParams.get('headline') || 'Transform Your Business with Nexora AI')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110);
  const offer = (searchParams.get('offer') || 'Nexora AI Growth System')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);
  const cta = (searchParams.get('cta') || 'Book Now')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1080px',
          height: '1080px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '80px',
          background: 'linear-gradient(135deg, #09090D 0%, #14121A 55%, #231B0E 100%)',
          color: '#FAFAFA',
          fontFamily: 'sans-serif',
        }}
      >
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
              padding: '14px 28px',
              borderRadius: '999px',
              background: 'rgba(245, 158, 11, 0.16)',
              border: '2px solid rgba(251, 191, 36, 0.55)',
              color: '#FCD34D',
              fontSize: '26px',
              fontWeight: 700,
            }}
          >
            {offer}
          </div>
          <div
            style={{
              display: 'flex',
              color: '#F59E0B',
              fontSize: '26px',
              fontWeight: 800,
              letterSpacing: '2px',
            }}
          >
            NEXORA AI
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '28px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '62px',
              fontWeight: 800,
              lineHeight: 1.2,
              color: '#FEF3C7',
            }}
          >
            {`"${headline}"`}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '30px',
              color: '#D4D4D8',
              lineHeight: 1.4,
            }}
          >
            24/7 AI Client Concierge • Instant Replies • Verified Results
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTopWidth: '2px',
            borderTopStyle: 'solid',
            borderTopColor: 'rgba(245, 158, 11, 0.35)',
            paddingTop: '40px',
          }}
        >
          <div
            style={{
              display: 'flex',
              padding: '20px 44px',
              borderRadius: '20px',
              background: 'linear-gradient(90deg, #FCD34D 0%, #F59E0B 100%)',
              color: '#09090B',
              fontSize: '32px',
              fontWeight: 800,
            }}
          >
            {`${cta} ->`}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '24px',
              color: '#A1A1AA',
            }}
          >
            Limited Slots Open This Week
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
