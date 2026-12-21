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

  if(searchParams.get('style')==='type'){
    return new ImageResponse(
      <div style={{display:'flex',width:'100%',height:'100%',backgroundImage:'linear-gradient(138deg,#102c27,#165345 56%,#122c24)',padding:46,color:'#fff7dd'}}>
        <div style={{display:'flex',flexDirection:'column',justifyContent:'space-between',width:'100%',border:'2px solid #acbb8d',padding:62}}>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:26,letterSpacing:5,color:'#d6deb3'}}>PRODUCT SPOTLIGHT<span>01</span></div>
          <div style={{display:'flex',flexDirection:'column'}}><div style={{display:'flex',fontSize:offer.length>25?76:100,fontWeight:800,lineHeight:1.06,letterSpacing:-3}}>{offer}</div>
          <div style={{display:'flex',width:116,height:5,background:'#c9d595',marginTop:52,marginBottom:42}}/>
          <div style={{display:'flex',fontSize:39,lineHeight:1.25,color:'#e2ebd0'}}>{headline}</div></div>
          <div style={{display:'flex',alignSelf:'flex-start',borderRadius:50,background:'#e7efc7',color:'#123d30',fontSize:32,padding:'20px 38px'}}>{cta}</div>
        </div>
      </div>,{width:1080,height:1080})
  }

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

  if(customImg && !bgDataUri) return new Response('Product image not available',{status:422});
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
            PRODUCT SPOTLIGHT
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
              Message for details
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
