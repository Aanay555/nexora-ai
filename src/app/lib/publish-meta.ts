import {NextRequest, NextResponse} from 'next/server';

async function safeMetaJson(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return {
      error: {
        message: `Meta API returned non-JSON response (HTTP ${res.status}): ${text.slice(0, 140)}`,
      },
    };
  }
}

// Called only by the authenticated route or the owner-authorized workflow step.
export async function publishMeta(req: NextRequest) {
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
      mediaType = 'IMAGE',
      hookAngle = '',
      adCopy = '',
      videoScript = '',
      ctaButton = 'Learn More',
      offerName = 'Nexora AI',
      variant = 0,
      imageUrl = '',
      videoUrl = '',
    } = body;

    const caption = `${hookAngle ? `${hookAngle}\n\n` : ''}${adCopy}${
      ctaButton ? `\n\n👉 ${ctaButton}` : ''
    }`.trim();

    if (mediaType === 'REEL') {
      if (!videoUrl || !videoUrl.startsWith('https://')) {
        return NextResponse.json(
          { error: 'A valid public HTTPS MP4 video URL is required to publish a Reel.' },
          { status: 400 }
        );
      }

      const fbVideoRes = await fetch(`https://graph.facebook.com/v21.0/${pageId}/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_url: videoUrl,
          description: caption,
          access_token: accessToken,
        }),
      });
      const fbVideoData = await safeMetaJson(fbVideoRes);
      if (!fbVideoRes.ok || fbVideoData.error || !fbVideoData.id) {
        return NextResponse.json(
          { error: `Facebook Video Error: ${fbVideoData.error?.message || 'Failed to upload video to Facebook Page'}` },
          { status: 400 }
        );
      }
      const fbVideoId = fbVideoData.id;

      const igContainerRes = await fetch(`https://graph.facebook.com/v21.0/${igUserId}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          media_type: 'REELS',
          video_url: videoUrl,
          caption,
          share_to_feed: true,
          access_token: accessToken,
        }),
      });
      const igContainerData = await safeMetaJson(igContainerRes);
      if (!igContainerRes.ok || igContainerData.error || !igContainerData.id) {
        return NextResponse.json(
          {
            error: `Facebook video accepted (ID: ${fbVideoId}), but Instagram Reel upload failed: ${
              igContainerData.error?.message || 'Unknown IG Reel error'
            }`,
          },
          { status: 400 }
        );
      }

      let isReady = false;
      for (let attempt = 0; attempt < 15; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        const statusRes = await fetch(
          `https://graph.facebook.com/v21.0/${igContainerData.id}?fields=status_code,status&access_token=${accessToken}`
        );
        const statusData = await safeMetaJson(statusRes);
        if (statusData.status_code === 'FINISHED') {
          isReady = true;
          break;
        }
        if (statusData.status_code === 'ERROR') {
          return NextResponse.json(
            { error: `Facebook accepted video ${fbVideoId}. Check before retrying. Instagram video processing failed: ${statusData.status || 'Encoding error'}` },
            { status: 400 }
          );
        }
      }

      if (!isReady) {
        return NextResponse.json(
          {
            error: `Facebook video accepted (ID: ${fbVideoId}), and Instagram Reel is still processing on Meta servers. Check both profiles before retrying.`,
          },
          { status: 400 }
        );
      }

      const igPublishRes = await fetch(`https://graph.facebook.com/v21.0/${igUserId}/media_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creation_id: igContainerData.id,
          access_token: accessToken,
        }),
      });
      const igPublishData = await safeMetaJson(igPublishRes);
      if (!igPublishRes.ok || igPublishData.error || !igPublishData.id) {
        return NextResponse.json(
          {
            error: `Facebook video accepted (ID: ${fbVideoId}), but Instagram Reel publish failed: ${
              igPublishData.error?.message || 'Unknown publish error'
            }`,
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        fbStatus: `Facebook video accepted (ID: ${fbVideoId})`,
        igStatus: `Instagram Reel Published (ID: ${igPublishData.id})`,
      });
    }

    const forwardedHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
    const proto = req.headers.get('x-forwarded-proto') || (forwardedHost.includes('localhost') ? 'http' : 'https');
    const siteBase =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || (forwardedHost ? `${proto}://${forwardedHost}` : '');

    const sceneSnippet = (videoScript || adCopy).replace(/\s+/g, ' ').trim().slice(0, 110);
    const customImgParam = imageUrl && imageUrl.startsWith('https://') ? `&customImg=${encodeURIComponent(imageUrl)}` : '';
    const typeStyle = body.textPoster === true ? "&style=type" : "";
    const autoPosterUrl = siteBase
      ? `${siteBase}/api/meta/poster?headline=${encodeURIComponent(hookAngle)}&offer=${encodeURIComponent(
          offerName
        )}&cta=${encodeURIComponent(ctaButton)}&scene=${encodeURIComponent(sceneSnippet)}&variant=${variant}${typeStyle || customImgParam}`
      : '';

    const fde=body.fdeAsset==='ai-fde-workflow'||body.fdeAsset==='ai-fde-integration'
    if(body.fdeAsset!==undefined&&(!fde||typeof body.instagramCaption!=='string'||!body.instagramCaption.trim()||body.instagramCaption.length>2200||typeof adCopy!=='string'||!adCopy.trim())){
      return NextResponse.json({error:'Invalid AI FDE image or captions.'},{status:400})
    }
    const finalImageUrl = fde ? 'https://nexora-ai-lemon-gamma.vercel.app/'+body.fdeAsset+'.jpg' : autoPosterUrl.trim();
    const isPublicHttpsImage =
      finalImageUrl.startsWith('https://') &&
      !finalImageUrl.includes('localhost') &&
      !finalImageUrl.includes('127.0.0.1');

    if (isPublicHttpsImage) {
      const imgCheck = await fetch(finalImageUrl, { cache: 'no-store' });
      const contentType = imgCheck.headers.get('content-type') || '';
      if (!imgCheck.ok || !contentType.startsWith('image/')) {
        return NextResponse.json(
          {
            error: `Creative URL returned status ${imgCheck.status} (${contentType}) instead of an image.`,
          },
          { status: 400 }
        );
      }
    }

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
      const fbData = await safeMetaJson(fbRes);
      if (!fbRes.ok || fbData.error || !(fbData.post_id || fbData.id)) {
        return NextResponse.json(
          { error: `Facebook Error: ${fbData.error?.message || 'Failed to publish photo to Facebook Page'}` },
          { status: 400 }
        );
      }
      fbPostId = fbData.post_id || fbData.id;
    } else {
      const fbRes = await fetch(`https://graph.facebook.com/v21.0/${pageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: caption,
          access_token: accessToken,
        }),
      });
      const fbData = await safeMetaJson(fbRes);
      if (!fbRes.ok || fbData.error || !(fbData.post_id || fbData.id)) {
        return NextResponse.json(
          { error: `Facebook Error: ${fbData.error?.message || 'Failed to publish post to Facebook Page'}` },
          { status: 400 }
        );
      }
      fbPostId = fbData.id || fbData.post_id;
    }

    let igStatus = '';
    if (!isPublicHttpsImage) {
      return NextResponse.json({error:'Facebook accepted post '+fbPostId+'. Instagram skipped: a public HTTPS image is required. Check Facebook before retrying.'},{status:422});
    } else {
      const containerRes = await fetch(`https://graph.facebook.com/v21.0/${igUserId}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: finalImageUrl,
          caption: fde ? body.instagramCaption.trim() : caption,
          access_token: accessToken,
        }),
      });
      const containerData = await safeMetaJson(containerRes);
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
      const publishData = await safeMetaJson(publishRes);
      if (!publishRes.ok || publishData.error || !publishData.id) {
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

    return NextResponse.json({ error: 'Publication could not be verified. Check both profiles before retrying.' }, { status: 500 });
  }
}
