import { NextRequest, NextResponse } from 'next/server';
import { owner } from '../../../lib/owner';

export const dynamic = 'force-dynamic';

function reportPeriod() {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date());
  const day = (offset: number) => new Date(Date.parse(today) - offset * 86400000).toISOString().slice(0,10);
  return { startDate: day(29), endDate: day(2) };
}

async function getGoogleAccessToken() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_OAUTH_REFRESH_TOKEN?.trim();
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Google Search Console OAuth is not configured.');
  }
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Google OAuth token refresh failed.');
  const data = await response.json();
  if (typeof data.access_token !== 'string') throw new Error('Google did not return an access token.');
  return data.access_token as string;
}

export async function GET(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  const siteUrl = process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL?.trim();
  if (!siteUrl) {
    return NextResponse.json({ configured: false, error: 'Set GOOGLE_SEARCH_CONSOLE_SITE_URL and Google OAuth credentials.' }, { status: 200, headers: { 'Cache-Control': 'private, no-store' } });
  }
  try {
    const period = reportPeriod();
    const accessToken = await getGoogleAccessToken();
    const response = await fetch(
      'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(siteUrl) + '/searchAnalytics/query',
      {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...period,
          dimensions: ['query'],
          rowLimit: 10,
          dataState: 'final',
          type: 'web',
        }),
        cache: 'no-store',
      }
    );
    if (!response.ok) {
      const status = response.status;
      return NextResponse.json(
        { configured: true, error: status === 403 ? 'Google account does not have access to this Search Console property, or the Search Console API scope is missing.' : 'Search Console query failed. Check the property URL and OAuth permissions.' },
        { status: status === 401 ? 401 : 502, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }
    const data = await response.json();
    const rows = Array.isArray(data.rows) ? data.rows : [];
    return NextResponse.json({
      configured: true,
      siteUrl,
      period,
      rows: rows.map((row: {keys?:string[], clicks:number, impressions:number, ctr:number, position:number}) => ({
        query: Array.isArray(row.keys) ? String(row.keys[0] || '') : '',
        clicks: Number(row.clicks || 0),
        impressions: Number(row.impressions || 0),
        ctr: Number(row.ctr || 0),
        position: Number(row.position || 0),
      })),
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    return NextResponse.json(
      { configured: false, error: error instanceof Error ? error.message : 'Search Console is unavailable.' },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
