import {publishMeta} from '@/app/lib/publish-meta';
import { NextRequest, NextResponse } from 'next/server';
import { owner } from '@/app/lib/owner';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  return publishMeta(req);
}
