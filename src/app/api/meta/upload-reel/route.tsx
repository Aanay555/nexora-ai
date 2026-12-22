import { NextRequest, NextResponse } from 'next/server';
import { owner } from '@/app/lib/owner';
import { createClient } from '@supabase/supabase-js';

export const maxDuration = 60;

function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    '';
  return { supabaseUrl, supabaseKey, supabase: createClient(supabaseUrl, supabaseKey) };
}

export async function GET(req:NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  try {
    const { supabaseUrl, supabaseKey, supabase } = getSupabaseAdmin();
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: 'Missing Supabase credentials.' }, { status: 400 });
    }
    const bucketName = 'nexora-reels';
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((b) => b.name === bucketName)) {
      await supabase.storage.createBucket(bucketName, { public: true });
    }
    const type=req.nextUrl.searchParams.get('type')
    if(type){
      const path=crypto.randomUUID()+(type.startsWith('image/')?(type.includes('png')?'.png':'.jpg'):'.mp4')
      const bucket=supabase.storage.from(bucketName)
      const {data,error}=await bucket.createSignedUploadUrl(path)
      if(error)return NextResponse.json({error:'Upload ticket unavailable'},{status:503})
      return NextResponse.json({signedUrl:data.signedUrl,url:bucket.getPublicUrl(path).data.publicUrl},{headers:{'Cache-Control':'no-store'}})
    }
    return NextResponse.json({ success: true, bucketName });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Bucket check failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    const { supabaseUrl, supabaseKey, supabase } = getSupabaseAdmin();
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: 'Missing Supabase credentials in environment variables.' },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = (formData.get('file') || formData.get('video')) as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No media file received.' }, { status: 400 });
    }

    const bucketName = 'nexora-reels';
    const { data: buckets } = await supabase.storage.listBuckets();
    if (!buckets?.some((b) => b.name === bucketName)) {
      await supabase.storage.createBucket(bucketName, { public: true });
    }

    const isImage = file.type.startsWith('image/');
    const ext = isImage ? (file.type.includes('png') ? 'png' : 'jpg') : 'mp4';
    const contentType = file.type || (isImage ? 'image/jpeg' : 'video/mp4');

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const filePath = `${isImage ? 'product' : 'reel'}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, buffer, {
        contentType,
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Supabase Storage upload failed: ${uploadError.message}` },
        { status: 400 }
      );
    }

    const { data: publicUrlData } = supabase.storage.from(bucketName).getPublicUrl(filePath);

    return NextResponse.json({
      success: true,
      url: publicUrlData.publicUrl,
      videoUrl: publicUrlData.publicUrl,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected upload error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
