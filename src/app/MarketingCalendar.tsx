'use client';
import { useEffect, useState, type FormEvent } from 'react';

type Offer = { id: string; name: string };
type CalendarDay = {
  date: string; platform: string; contentPillar: string; objective: string;
  hook: string; caption: string; hashtags: string[]; creativeBrief: string; cta: string;
};
type Calendar = {
  id: string; createdAt: string; productId: string; productName: string;
  platform: string; goal: string; audience: string; startDate: string;
  days: CalendarDay[]; tokensUsed: number; status: string;
};

export default function MarketingCalendar() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [productId, setProductId] = useState('');
  const [platform, setPlatform] = useState('Facebook & Instagram');
  const [goal, setGoal] = useState('Attract relevant enquiries');
  const [audience, setAudience] = useState('');
  const [duration,setDuration] = useState(7);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 1);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  });
  const [calendars, setCalendars] = useState<Calendar[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const response = await fetch('/api/marketing/calendar', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setCalendars(Array.isArray(data.calendars) ? data.calendars : []);
    } catch { setMessage('Saved calendars unavailable. Check owner login and private storage.'); }
  }
  useEffect(() => {
    void load();
    void fetch('/api/products', { cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      setOffers(Array.isArray(data.products) ? data.products.map((p: Offer) => ({ id: p.id, name: p.name })) : []);
    }).catch(() => setMessage('Could not load services. Check owner login and Supabase.'));
  }, []);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!productId) { setMessage('Add or select a service in the Service & Offer Engine first.'); return; }
    setBusy(true); setMessage('Creating '+duration+' days of tailored content…');
    try {
      const response = await fetch('/api/marketing/calendar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, platform, goal, audience, startDate, duration })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Calendar generation failed.');
      setCalendars(current => [data.calendar, ...current.filter(x => x.id !== data.calendar.id)].slice(0, 10));
      setMessage('Calendar saved privately as drafts. Nothing has been published.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Calendar generation failed.'); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!confirm('Delete this saved calendar?')) return;
    try {
      const response = await fetch('/api/marketing/calendar?id=' + encodeURIComponent(id), { method: 'DELETE' });
      if (!response.ok) throw new Error();
      setCalendars(current => current.filter(x => x.id !== id));
      setMessage('Calendar deleted.');
    } catch { setMessage('Could not delete this calendar.'); }
  }
  function copyCalendar(calendar: Calendar) {
    const text = calendar.days.map(day => [
      day.date + ' · ' + day.platform + ' · ' + day.contentPillar,
      day.hook, day.caption, day.hashtags.join(' '), 'Creative: ' + day.creativeBrief, 'CTA: ' + day.cta
    ].join('\n')).join('\n\n---\n\n');
    void navigator.clipboard.writeText(text).then(() => setMessage('Full calendar copied.')).catch(() => setMessage('Clipboard unavailable. Copy each post individually.'));
  }

  return <section className="rounded-xl border border-amber-300/30 bg-black/30 p-4 sm:p-5 space-y-4">
    <div>
      <p className="text-xs uppercase tracking-widest text-amber-300">New marketing module</p>
      <h3 className="text-lg font-bold text-amber-100 mt-1">AI Content Calendar</h3>
      <p className="text-sm text-zinc-400 mt-1">Generate a 7-day or 30-day plan for your own services. Review and edit every caption before publishing.</p>
    </div>
    <label className="block text-sm">Plan length
      <select className="ml-3 rounded-lg border border-zinc-700 bg-black p-2" disabled={busy} value={duration} onChange={e=>setDuration(Number(e.target.value))}>
        <option value={7}>7 days</option><option value={30}>30 days</option>
      </select>
    </label>
    {duration===30&&<p className="text-xs text-amber-200">Longer plans can take more time and use more AI tokens. All posts remain drafts.</p>}
    <form onSubmit={generate} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">Service / offer
        <select required value={productId} onChange={e => setProductId(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-2.5">
          <option value="">Select a saved service…</option>
          {offers.map(offer => <option key={offer.id} value={offer.id}>{offer.name}</option>)}
        </select>
      </label>
      <label className="text-sm">Platforms
        <select value={platform} onChange={e => setPlatform(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-2.5">
          <option>Facebook & Instagram</option><option>Facebook</option><option>Instagram</option><option>LinkedIn</option>
        </select>
      </label>
      <label className="text-sm">Main goal
        <select value={goal} onChange={e => setGoal(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-2.5">
          <option>Attract relevant enquiries</option><option>Build professional credibility</option><option>Showcase a product or service</option><option>Drive website visits</option><option>Educate potential clients</option>
        </select>
      </label>
      <label className="text-sm">First posting date
        <input type="date" required value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-2.5"/>
      </label>
      <label className="text-sm sm:col-span-2">Target audience (optional)
        <input maxLength={240} value={audience} onChange={e => setAudience(e.target.value)} placeholder="e.g. small businesses, online stores, service providers" className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-2.5"/>
      </label>
      <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
        <button disabled={busy || !offers.length} className="rounded-lg bg-amber-300 px-4 py-2.5 font-bold text-black disabled:opacity-50">{busy ? 'Generating…' : 'Generate '+duration+'-day calendar'}</button>
        <button type="button" onClick={() => void load()} className="text-sm text-amber-200 underline">Refresh saved calendars</button>
      </div>
    </form>
    <p role="status" className="text-sm text-amber-200">{message}</p>
    {calendars.map(calendar => <article key={calendar.id} className="rounded-xl border border-zinc-800 p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h4 className="font-semibold">{calendar.productName} · {calendar.platform}</h4><p className="text-xs text-zinc-500">Starts {calendar.startDate} · {calendar.days.length} draft posts</p></div>
        <div className="flex gap-3 text-sm"><button onClick={() => copyCalendar(calendar)} className="text-amber-200 underline">Copy calendar</button><button onClick={() => void remove(calendar.id)} className="text-red-300 underline">Delete</button></div>
      </div>
      {calendar.days.map((day, index) => <details key={day.date} className="rounded-lg bg-zinc-900/70 p-3">
        <summary className="cursor-pointer flex flex-wrap justify-between gap-2 text-sm"><span><strong>Day {index+1} · {day.date}</strong> — {day.contentPillar}</span><span className="text-zinc-500">{day.platform}</span></summary>
        <div className="mt-3 space-y-2 text-sm">
          <p className="text-amber-200 font-semibold">{day.hook}</p>
          <p className="whitespace-pre-wrap">{day.caption}</p>
          <p className="text-sky-200">{day.hashtags.join(' ')}</p>
          <p className="text-zinc-400"><strong>Creative:</strong> {day.creativeBrief}</p>
          <p className="text-zinc-300"><strong>CTA:</strong> {day.cta}</p>
          <button onClick={() => void navigator.clipboard.writeText([day.hook,day.caption,day.cta,day.hashtags.join(' ')].join('\n')).then(()=>setMessage('Post copied.')).catch(()=>setMessage('Clipboard unavailable.'))} className="text-amber-200 underline">Copy this post</button>
        </div>
      </details>)}
      <p className="text-xs text-zinc-500">Draft only. AI calendar generation does not publish, schedule, or message anyone.</p>
    </article>)}
    {!calendars.length && <p className="text-sm text-zinc-500">No saved calendars yet.</p>}
  </section>;
}
