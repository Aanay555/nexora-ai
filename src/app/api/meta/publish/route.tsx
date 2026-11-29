import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const pageId = process.env.META_PAGE_ID?.trim();
    const igUserId = process.env.IG_USER_ID?.trim();
    const accessToken = process.env.META_PAGE_ACCESS_TOKEN?.trim();

    if (!pageId || !igUserId || !accessToken) {
      return NextResponse.json(
        {
          error:
            'Missing Meta credentials in environment variables (META_PAGE_ID, IG_USER_ID, or META_PAGE_ACCESS_TOKEN).',
        },
        { status: 400 }
      );
    }

    const body = await req.json();
    const {
      hookAngle = '',
      adCopy = '',
      ctaButton = 'Learn More',
      offerName = 'Nexora AI',
      imageUrl = '',
    } = body;

    const caption = `${hookAngle ? `${hookAngle}\n\n` : ''}${adCopy}${
      ctaButton ? `\n\n👉 ${ctaButton}` : ''
    }`.trim();

    const forwardedHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
    const proto = req.headers.get('x-forwarded-proto') || (forwardedHost.includes('localhost') ? 'http' : 'https');
    const siteBase =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || (forwardedHost ? `${proto}://${forwardedHost}` : '');

    const autoPosterUrl = siteBase
      ? `${siteBase}/api/meta/poster?headline=${encodeURIComponent(hookAngle)}&offer=${encodeURIComponent(
          offerName
        )}&cta=${encodeURIComponent(ctaButton)}`
      : '';

    const finalImageUrl = (imageUrl || autoPosterUrl).trim();
    const isPublicHttpsImage =
      finalImageUrl.startsWith('https://') &&
      !finalImageUrl.includes('localhost') &&
      !finalImageUrl.includes('127.0.0.1');

    // Verify the image URL actually serves a real image before calling Meta Graph API
    if (isPublicHttpsImage) {
      const imgCheck = await fetch(finalImageUrl, { cache: 'no-store' });
      const contentType = imgCheck.headers.get('content-type') || '';

      if (!imgCheck.ok || !contentType.startsWith('image/')) {
        if (imgCheck.status === 401 || imgCheck.status === 403) {
          return NextResponse.json(
            {
              error:
                'Vercel Deployment Protection is blocking Meta from reading your poster image. Open your main Production Vercel domain (or paste a public https:// image URL in the box above).',
            },
            { status: 400 }
          );
        }
        return NextResponse.json(
          {
            error: `Poster URL returned status ${imgCheck.status} (${contentType}) instead of PNG. Please check ${finalImageUrl}`,
          },
          { status: 400 }
        );
      }
    }

    // 1. Publish to Facebook Page
    let fbPostId = '';
    if (isPublicHttpsImage) {
      const fbRes = await fetch(`https://graph.facebook.com/v21.0/${pageId}/photos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: finalImageUrl,
          caption,
          access_token: accessToken,
        }),
      });
      const fbData = await fbRes.json();
      if (!fbRes.ok || fbData.error) {
        return NextResponse.json(
          { error: `Facebook Error: ${fbData.error?.message || 'Failed to publish photo to Facebook Page'}` },
          { status: 400 }
        );
      }
      fbPostId = fbData.post_id || fbData.id || 'published';
    } else {
      const fbRes = await fetch(`https://graph.facebook.com/v21.0/${pageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: caption,
          access_token: accessToken,
        }),
      });
      const fbData = await fbRes.json();
      if (!fbRes.ok || fbData.error) {
        return NextResponse.json(
          { error: `Facebook Error: ${fbData.error?.message || 'Failed to publish post to Facebook Page'}` },
          { status: 400 }
        );
      }
      fbPostId = fbData.id || 'published';
    }

    // 2. Publish to Instagram Business Account
    let igStatus = '';
    if (!isPublicHttpsImage) {
      igStatus =
        'Facebook Published! For Instagram, run on your live Vercel HTTPS URL (or paste a public https:// image URL).';
    } else {
      const containerRes = await fetch(`https://graph.facebook.com/v21.0/${igUserId}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: finalImageUrl,
          caption,
          access_token: accessToken,
        }),
      });
      const containerData = await containerRes.json();

      if (!containerRes.ok || containerData.error || !containerData.id) {
        return NextResponse.json(
          {
            error: `Facebook published (ID: ${fbPostId}), but Instagram media creation failed: ${
              containerData.error?.message || 'Unknown IG error'
            }`,
          },
          { status: 400 }
        );
      }

      await new Promise((resolve) => setTimeout(resolve, 3000));

      const publishRes = await fetch(`https://graph.facebook.com/v21.0/${igUserId}/media_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creation_id: containerData.id,
          access_token: accessToken,
        }),
      });
      const publishData = await publishRes.json();

      if (!publishRes.ok || publishData.error) {
        return NextResponse.json(
          {
            error: `Facebook published (ID: ${fbPostId}), but Instagram publish failed: ${
              publishData.error?.message || 'Unknown IG publish error'
            }`,
          },
          { status: 400 }
        );
      }

      igStatus = `Instagram Published (ID: ${publishData.id})`;
    }

    return NextResponse.json({
      success: true,
      fbStatus: `Facebook Published (ID: ${fbPostId})`,
      igStatus,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error while publishing to Meta.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
