'use client';

import { useState } from 'react';

type SearchRow = { query: string; clicks: number; impressions: number; ctr: number; position: number };
type SearchReport = {
  configured?: boolean;
  siteUrl?: string;
  period?: { startDate: string; endDate: string };
  rows?: SearchRow[];
  error?: string;
};

export default function SearchConsoleInsights() {
  const [report, setReport] = useState<SearchReport | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    try {
      const response = await fetch('/api/integrations/search-console', { cache: 'no-store' });
      const data = await response.json() as SearchReport;
      setReport(data);
    } catch {
      setReport({ error: 'Search Console request failed. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  const rows = report?.rows || [];
  const totalClicks = rows.reduce((sum, row) => sum + row.clicks, 0);
  const totalImpressions = rows.reduce((sum, row) => sum + row.impressions, 0);

  const opportunities = rows.filter(r=>r.impressions>=100 && r.position>0 && (
    (r.position<=10 && r.ctr<0.02) || (r.position>10 && r.position<=20)
  )).sort((a,b)=>b.impressions-a.impressions).slice(0,3);

  return (
    <section className="rounded-xl border border-amber-300/25 bg-black/30 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-amber-300">SEO performance · Read only</p>
          <h3 className="font-bold text-amber-100 mt-1">Google Search Console Insights</h3>
          <p className="text-sm text-zinc-400 mt-1">Top search queries, clicks, impressions, CTR and average position. Data is fetched on demand.</p>
        </div>
        <button type="button" disabled={busy} onClick={load} className="rounded-lg bg-amber-300 px-3 py-2 text-sm font-bold text-black disabled:opacity-50">
          {busy ? 'Loading…' : 'Load Search Console data'}
        </button>
      </div>
      {!report && <p className="text-sm text-zinc-500">Connect a verified Search Console property to load organic search performance.</p>}
      {report?.error && <div className="rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-100">
        <p>{report.error}</p>
        <p className="mt-2 text-xs text-zinc-400">Required Vercel environment variables: GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_OAUTH_REFRESH_TOKEN and GOOGLE_SEARCH_CONSOLE_SITE_URL. Grant the OAuth account read access to the property and the webmasters.readonly scope.</p>
      </div>}
      {report?.rows && <div className="space-y-3">
        <p className="text-xs text-zinc-500">{report.siteUrl} · {report.period?.startDate} to {report.period?.endDate} · Top 10 queries</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-lg bg-zinc-900 p-3"><p className="text-xs text-zinc-400">Clicks (top queries)</p><p className="text-xl font-bold text-amber-200">{totalClicks.toLocaleString()}</p></div>
          <div className="rounded-lg bg-zinc-900 p-3"><p className="text-xs text-zinc-400">Impressions (top queries)</p><p className="text-xl font-bold">{totalImpressions.toLocaleString()}</p></div>
          <div className="rounded-lg bg-zinc-900 p-3"><p className="text-xs text-zinc-400">Queries returned</p><p className="text-xl font-bold">{rows.length}</p></div>
          <div className="rounded-lg bg-zinc-900 p-3"><p className="text-xs text-zinc-400">Average CTR</p><p className="text-xl font-bold">{totalImpressions ? (totalClicks / totalImpressions * 100).toFixed(2) + '%' : '—'}</p></div>
        </div>
        <div className="rounded-lg bg-zinc-900 p-3 text-sm space-y-2">
          <h4 className="font-bold text-amber-200">SEO suggestions</h4>
          {opportunities.map(r=><p key={r.query}><strong>{r.query}</strong> · {r.impressions} impressions · {r.position<=10
            ? 'CTR below 2% in the top 10. Check whether the page title and description answer this query.'
            : 'Average position between 10 and 20. Expand the relevant section and link to it from related pages.'}</p>)}
          {!opportunities.length&&<p>No matches among these queries with at least 100 impressions.</p>}
          <p className="text-xs text-zinc-400">These rules flag pages to review. Check the matching page in Search Console before editing.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs text-zinc-400"><tr><th className="p-2">Search query</th><th className="p-2 text-right">Clicks</th><th className="p-2 text-right">Impressions</th><th className="p-2 text-right">CTR</th><th className="p-2 text-right">Avg. position</th></tr></thead>
            <tbody>{rows.map((row, index) => <tr key={row.query + index} className="border-t border-zinc-800">
              <td className="p-2">{row.query || '(not provided)'}</td>
              <td className="p-2 text-right tabular-nums">{row.clicks.toLocaleString()}</td>
              <td className="p-2 text-right tabular-nums">{row.impressions.toLocaleString()}</td>
              <td className="p-2 text-right tabular-nums">{(row.ctr * 100).toFixed(2)}%</td>
              <td className="p-2 text-right tabular-nums">{row.position.toFixed(1)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className="text-xs text-zinc-500">This report shows the top 10 queries only. Totals cover those queries. Search Console data can be delayed.</p>
      </div>}
    </section>
  );
}
