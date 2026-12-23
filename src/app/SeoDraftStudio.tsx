'use client';
import { useEffect, useState, type FormEvent } from 'react';

type SeoDraft = {
  id:string; createdAt:string; topic:string; keywords:string; audience:string; intent:string;
  title:string; metaDescription:string; slug:string; excerpt:string; articleHtml:string;
  internalLinkSuggestions:string[]; factCheckChecklist:string[]; tokensUsed:number; status:string;
};

export default function SeoDraftStudio() {
  const [topic,setTopic]=useState('');
  const [keywords,setKeywords]=useState('');
  const [audience,setAudience]=useState('Small business owners and operators');
  const [intent,setIntent]=useState('Informational');
  const [drafts,setDrafts]=useState<SeoDraft[]>([]);
  const [selected,setSelected]=useState<SeoDraft|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [preview,setPreview]=useState(false);

  async function load(){
    try{
      const r=await fetch('/api/seo/drafts',{cache:'no-store'});
      if(!r.ok)throw new Error();
      const d=await r.json();setDrafts(Array.isArray(d.drafts)?d.drafts:[]);
    }catch{setMessage('Saved SEO drafts unavailable. Check owner login and private Supabase storage.');}
  }
  useEffect(()=>{void load();},[]);

  async function generate(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setMessage('Researching the search intent and preparing your SEO draft…');
    try{
      const r=await fetch('/api/seo/drafts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic,keywords,audience,intent})});
      const d=await r.json();
      if(!r.ok||!d.success)throw new Error(d.error||'Draft generation failed.');
      setDrafts(current=>[d.draft,...current.filter(x=>x.id!==d.draft.id)].slice(0,30));
      setSelected(d.draft);setPreview(false);setMessage('SEO draft saved privately. It has NOT been published.');
    }catch(error){setMessage(error instanceof Error?error.message:'Could not generate draft.');}
    finally{setBusy(false);}
  }
  async function remove(id:string){
    if(!confirm('Delete this SEO draft permanently?'))return;
    try{
      const r=await fetch('/api/seo/drafts?id='+encodeURIComponent(id),{method:'DELETE'});
      if(!r.ok)throw new Error();
      setDrafts(current=>current.filter(x=>x.id!==id));if(selected?.id===id)setSelected(null);
      setMessage('SEO draft deleted.');
    }catch{setMessage('Could not delete this draft.');}
  }
  async function copy(value:string,label:string){
    try{await navigator.clipboard.writeText(value);setMessage(label+' copied.');}
    catch{setMessage('Clipboard access is unavailable in this browser.');}
  }

  return <section className="rounded-2xl border border-amber-400/30 bg-[#101015]/95 p-5 space-y-4">
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-amber-300">SEO workflow · Draft first</p>
      <h3 className="text-xl font-bold text-amber-50 mt-1">AI SEO Article Planner & Draft Studio</h3>
      <p className="text-sm text-zinc-400 mt-1">Generate search-focused articles, metadata and editorial checks. Review the draft before publishing it to Blogger.</p>
    </div>
    <form onSubmit={generate} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm sm:col-span-2">Article topic
        <input required minLength={8} maxLength={180} value={topic} onChange={e=>setTopic(e.target.value)} placeholder="e.g. How small businesses can automate customer enquiries" className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-3"/>
      </label>
      <label className="text-sm sm:col-span-2">Primary and secondary keywords
        <input required minLength={3} maxLength={500} value={keywords} onChange={e=>setKeywords(e.target.value)} placeholder="AI automation, customer enquiry automation, small business tools" className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-3"/>
      </label>
      <label className="text-sm">Target audience
        <input maxLength={180} value={audience} onChange={e=>setAudience(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-3"/>
      </label>
      <label className="text-sm">Search intent
        <select value={intent} onChange={e=>setIntent(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-3">
          <option>Informational</option><option>Commercial</option><option>Transactional</option><option>Local</option>
        </select>
      </label>
      <div className="sm:col-span-2 flex flex-wrap gap-3 items-center">
        <button disabled={busy} className="rounded-lg bg-amber-300 px-4 py-2.5 font-bold text-black disabled:opacity-50">{busy?'Generating…':'Generate SEO article draft'}</button>
        <button type="button" onClick={()=>void load()} className="text-sm text-amber-200 underline">Refresh saved drafts</button>
      </div>
    </form>
    <p role="status" className="text-sm text-amber-200">{message}</p>
    <div className="grid gap-3 sm:grid-cols-[minmax(180px,0.8fr)_minmax(0,1.5fr)]">
      <div className="space-y-2">
        <h4 className="text-sm font-semibold">Saved drafts ({drafts.length})</h4>
        {drafts.map(d=><button key={d.id} onClick={()=>{setSelected(d);setPreview(false)}} className={'block w-full rounded-lg border p-3 text-left text-sm '+(selected?.id===d.id?'border-amber-300 bg-amber-300/10':'border-zinc-800 bg-black/30')}>
          <span className="block font-medium">{d.title}</span><span className="text-xs text-zinc-500">{new Date(d.createdAt).toLocaleDateString()} · {d.intent}</span>
        </button>)}
        {!drafts.length&&<p className="text-xs text-zinc-500">No saved drafts yet.</p>}
      </div>
      <div className="min-w-0">
        {selected?<div className="space-y-3 rounded-xl border border-zinc-800 bg-black/30 p-3 sm:p-4">
          <div className="flex flex-wrap justify-between gap-2"><h4 className="font-bold text-amber-100">SEO review</h4><button onClick={()=>void remove(selected.id)} className="text-xs text-red-300 underline">Delete draft</button></div>
          <div><p className="text-xs text-zinc-500">SEO title · {selected.title.length}/60 recommended characters</p><p className="font-semibold">{selected.title}</p><button onClick={()=>void copy(selected.title,'SEO title')} className="text-xs text-amber-200 underline">Copy title</button></div>
          <div><p className="text-xs text-zinc-500">Meta description · {selected.metaDescription.length}/160 characters</p><p className="text-sm">{selected.metaDescription}</p><button onClick={()=>void copy(selected.metaDescription,'Meta description')} className="text-xs text-amber-200 underline">Copy description</button></div>
          <div><p className="text-xs text-zinc-500">Suggested URL slug</p><p className="text-sm break-all">{selected.slug}</p><button onClick={()=>void copy(selected.slug,'URL slug')} className="text-xs text-amber-200 underline">Copy slug</button></div>
          <div><p className="text-xs text-zinc-500">Search excerpt</p><p className="text-sm">{selected.excerpt}</p><button onClick={()=>void copy(selected.excerpt,'Excerpt')} className="text-xs text-amber-200 underline">Copy excerpt</button></div>
          <div className="flex flex-wrap gap-3"><button onClick={()=>setPreview(x=>!x)} className="rounded-lg border border-amber-300/40 px-3 py-2 text-sm text-amber-200">{preview?'Hide':'Show'} article preview</button><button onClick={()=>void copy(selected.articleHtml,'Article HTML')} className="rounded-lg border border-zinc-700 px-3 py-2 text-sm">Copy article HTML</button></div>
          {preview&&<iframe title="SEO article preview" sandbox="" srcDoc={'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px/1.7 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 18px;color:#222}h2,h3{line-height:1.25;margin-top:1.7em}a{color:#1769aa}blockquote{border-left:3px solid #aaa;padding-left:1em;color:#555}</style></head><body>'+selected.articleHtml+'</body></html>'} className="h-[560px] w-full rounded-lg bg-white"/>
          }
          <div><h5 className="text-sm font-semibold">Internal link opportunities</h5><ul className="list-disc pl-5 text-sm text-zinc-300">{selected.internalLinkSuggestions.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
          <div><h5 className="text-sm font-semibold">Fact-check before publishing</h5><ul className="list-disc pl-5 text-sm text-zinc-300">{selected.factCheckChecklist.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
          <p className="text-xs text-amber-200">Private draft only. No article is published or indexed automatically. Check all facts, add relevant internal links and select a featured image before using Blogger.</p>
        </div>:<p className="rounded-xl border border-dashed border-zinc-700 p-6 text-sm text-zinc-500">Generate a new article or select a saved draft to review its SEO fields and content.</p>}
      </div>
    </div>
  </section>;
}
