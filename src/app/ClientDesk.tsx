'use client'
import {useEffect,useState, type FormEvent} from 'react'

import MarketingCalendar from './MarketingCalendar'
import SearchConsoleInsights from './SearchConsoleInsights'

type Row={id:string;email:string;date:string;brief:string;utm_source?:string;utm_medium?:string;utm_campaign?:string}
type LeadRow={id:string;customer_name:string;intent_score:number|null;stage:string;created_at:string;product_id?:string;products?:{name:string}|null}
type ProposalRow={
 deliveryStep?:number;
 id:string;email:string;service:string;createdAt:string;tokensUsed:number;
 draft:{subject:string;summary:string;scope:string;deliverables:string[];assumptions:string[];questions:string[];timeline:string;pricing:string;next_step:string;email_body:string}
}
const link='https://nexora-ai-lemon-gamma.vercel.app/services'

const reminderKey='nexora.followups.v1'
type Reminders=Record<string,number>
function reviewQueue(leads:LeadRow[], reminders:Reminders, now:number){
 return leads.filter(lead=>{
  if(lead.stage!=='qualified')return false
  const due=reminders[lead.id]??(Date.parse(lead.created_at)+86400000)
  return Number.isFinite(due)&&due>0&&due<=now
 }).sort((a,b)=>(b.intent_score??-1)-(a.intent_score??-1))
}
function readReminders():Reminders{
 const data=JSON.parse(localStorage.getItem(reminderKey)||'{}')
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.values(data).some(v=>typeof v!=='number'||!Number.isSafeInteger(v)||v<0||v>8640000000000000))throw Error()
 return data
}

function summarizeOffers(leads:LeadRow[]){
 const groups=new Map<string,{label:string,total:number,qualified:number,won:number}>()
 for(const lead of leads){
  const label=lead.products?.name?.trim()||'Unassigned'
  const key=lead.product_id||label
  const row=groups.get(key)||{label,total:0,qualified:0,won:0}
  row.total++
  if(lead.stage==='qualified')row.qualified++
  if(lead.stage==='closed_won')row.won++
  groups.set(key,row)
 }
 return Array.from(groups.values()).sort((a,b)=>b.total-a.total).map(row=>({...row,share:(100*row.won/row.total).toFixed(1)+'%'}))
}

export default function ClientDesk(){
 const [rows,save]=useState<Row[]>([])
 const [message,set]=useState('')
 const [storageNote,setStorageNote]=useState('Refresh the workspace to check saved projects.')
 const [proposals,setProposals]=useState<ProposalRow[]>([])
 const [leads,setLeads]=useState<LeadRow[]>([])
 const [leadMessage,setLeadMessage]=useState('')
 const [leadFilter,setLeadFilter]=useState('all')
 const [visibleCount,setVisibleCount]=useState(12)
 const [drafts,setDrafts]=useState<Record<string,string>>({})
 const [copyStatus,setCopyStatus]=useState<{id:string;message:string}|null>(null)
 const [reminders,setReminders]=useState<Reminders>({})
 const [clock,setClock]=useState(0)
 const [notice,setNotice]=useState('')
 useEffect(()=>{
  function sync(){
   setClock(Date.now())
   try{setReminders(readReminders())}catch{setNotice('Could not read reminders on this browser.')}
  }
  sync()
  const timer=window.setInterval(()=>setClock(Date.now()),60000)
  window.addEventListener('storage',sync)
  return ()=>{window.clearInterval(timer);window.removeEventListener('storage',sync)}
 },[])
 function updateReminder(id:string,value:number|null){
  try{
   const next=readReminders()
   if(value===null)delete next[id]
   else next[id]=value
   localStorage.setItem(reminderKey,JSON.stringify(next))
   setReminders(next)
   setClock(Date.now())
   setNotice('Updated on this browser. Use the Qualified filter to change reminders.')
  }catch{setNotice('Could not save on this browser. No changes made.')}
 }
 const dueLeads=reviewQueue(leads,reminders,clock)
 const filteredLeads=leadFilter==='review'?dueLeads:leads.filter(x=>leadFilter==='all'||(x.stage||'new')===leadFilter)
 async function copyFollowUp(id:string,body:string){
  try{
   await navigator.clipboard.writeText(body)
   setCopyStatus({id,message:'Copied'})
  }catch{
   setCopyStatus({id,message:'Select the draft and copy manually.'})
  }
 }
 const [proposalMessage,setProposalMessage]=useState('')
 const [generating,setGenerating]=useState(false)
 const [form,setForm]=useState({email:'',service:'AI workflow automation',brief:'',budget:'',timeline:''})

 async function load(){
  set('Checking inbox…')
  try{
   const r=await fetch('/api/enquiries',{cache:'no-store'})
   if(!r.ok)throw Error()
   const items=await r.json()
   if(!Array.isArray(items))throw Error()
   save(items)
   const skipped=Number(r.headers.get('X-Unreadable-Enquiries'))
   if(skipped>0){
    set(`Showing ${items.length} of ${items.length+skipped} recent enquiries. Could not load ${skipped}. Refresh the private workspace to retry.`)
    return
   }
   set(items.length?'Latest enquiries (up to 30)':'No enquiries yet.')
  }catch{save([]);set('Inbox unavailable. Check your login and private storage.')}
 }
 async function loadLeads(){
  setLeadMessage('Loading recent lead activity…')
  try{
   const r=await fetch('/api/leads',{cache:'no-store'})
   if(!r.ok)throw Error()
   const data=await r.json()
   setLeads(Array.isArray(data.leads)?data.leads:[])
   setLeadMessage('Showing the latest '+(Array.isArray(data.leads)?data.leads.length:0)+' sales conversations.')
  }catch{
   setLeads([])
   setDrafts({})
   setLeadMessage('Lead analytics unavailable. Check the Supabase leads table and owner login.')
  }
 }
 async function loadProposals(){
  setProposalMessage('Loading saved proposal drafts…')
  try{
   const r=await fetch('/api/proposals',{cache:'no-store'})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(!Array.isArray(data.drafts))throw Error()
   setStorageNote([data.unreadable?'Some files could not be read. Refresh before making changes.':'',data.limited?'Only the latest 25 files were checked. Older projects may be outside this list.':''].filter(Boolean).join(' '))
   setProposals(data.drafts)
   setProposalMessage(data.drafts?.length?'Saved drafts are private and have not been sent.':data.unreadable||data.limited?'No readable proposals in this batch.':'No proposal drafts saved yet.')
  }catch{setStorageNote('Refresh failed. Any projects shown may be out of date.');setProposalMessage('Proposal storage unavailable. Check owner login and Supabase configuration.')}
 }
 async function generateProposal(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  setGenerating(true)
  setProposalMessage('Preparing a proposal draft…')
  try{
   const r=await fetch('/api/proposals',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)})
   const data=await r.json()
   if(!r.ok||!data.success)throw new Error(data.error||'Proposal generation failed.')
   setProposals(current=>[data.proposal,...current.filter(p=>p.id!==data.proposal.id)].slice(0,25))
   setProposalMessage('Proposal saved privately as a draft. Nothing has been emailed or sent.')
  }catch(error){
   setProposalMessage(error instanceof Error?error.message:'Proposal generation failed.')
  }finally{setGenerating(false)}
 }
 async function deleteProposal(id:string){
  if(!confirm('Permanently delete this proposal and its delivery progress? This cannot be undone.'))return
  try{
   const r=await fetch('/api/proposals?id='+encodeURIComponent(id),{method:'DELETE'})
   if(!r.ok)throw Error()
   setProposals(current=>current.filter(p=>p.id!==id))
   setProposalMessage('Proposal draft deleted.')
  }catch{setProposalMessage('Could not delete this draft.')}
 }

 return <details className="mb-5 p-3 sm:p-5 rounded-xl bg-zinc-900 border border-amber-300/30 [overflow-wrap:anywhere]" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open){load();loadLeads();loadProposals()}}}>
 <summary className="cursor-pointer text-amber-200 font-bold">Enquiries &amp; project delivery</summary>
 <div className="space-y-4 mt-4">


 <nav aria-label="Project steps" className="grid grid-cols-3 gap-1 py-2">
 {['Inbox','Proposal','Delivery'].map((label,i)=><button type="button" key={label} className="min-h-12 min-w-0 rounded-lg border border-amber-200/30 bg-black/30 px-1 text-xs font-semibold text-amber-100 sm:text-sm" onClick={()=>document.getElementById(['desk-inbox','nexora-proposal-form','desk-delivery'][i])?.scrollIntoView({block:'start'})}>{label}</button>)}
 </nav>
 <button className="underline min-h-11" onClick={()=>{load();loadLeads();loadProposals()}}>Refresh private workspace</button>

 <details><summary className="cursor-pointer text-stone-300">Sales conversations &amp; reports</summary><section className="rounded-xl border border-amber-300/20 bg-black/30 p-4 space-y-4">
  <div className="flex flex-wrap items-start justify-between gap-2">
   <div><h3 className="font-bold text-amber-100">Lead acquisition dashboard</h3><p className="text-xs text-zinc-500 mt-1">Sales conversations from the latest 100 records, plus website enquiries and proposal drafts.</p></div>
   <span className="text-xs text-zinc-400">{leadMessage}</span>
  </div>
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
   <div className="rounded-lg bg-zinc-900 p-3"><p className="text-xs text-zinc-400">Sales leads</p><p className="text-2xl font-bold text-amber-200">{leads.length}</p></div>
   <div className="rounded-lg bg-zinc-900 p-3"><p className="text-xs text-zinc-400">Qualified</p><p className="text-2xl font-bold">{leads.filter(x=>x.stage==='qualified').length}</p></div>
   <div className="rounded-lg bg-zinc-900 p-3"><p className="text-xs text-zinc-400">Closed won</p><p className="text-2xl font-bold text-emerald-300">{leads.filter(x=>x.stage==='closed_won').length}</p></div>
   <div className="rounded-lg bg-zinc-900 p-3"><p className="text-xs text-zinc-400">Website enquiries</p><p className="text-2xl font-bold">{rows.length}</p></div>
  </div>
  <div className="grid gap-3 sm:grid-cols-2">
   <div className="rounded-lg bg-zinc-900/70 p-3 space-y-2">
    <p className="text-sm font-semibold">Pipeline by stage</p>
    {['new','qualified','closed_won','escalated'].map(stage=>{
     const count=leads.filter(x=>x.stage===stage).length
     const width=leads.length?Math.round(count/leads.length*100):0
     return <div key={stage} className="space-y-1"><div className="flex justify-between text-xs"><span className="capitalize">{stage.replace('_',' ')}</span><span>{count} · {width}%</span></div><div className="h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-amber-300" style={{width:width+'%'}}/></div></div>
    })}
   </div>
   <div className="rounded-lg bg-zinc-900/70 p-3 space-y-2">
    <p className="text-sm font-semibold">Follow-up snapshot</p>
    <button type="button" className="underline text-amber-200" onClick={()=>{setLeadFilter('review');setVisibleCount(12)}}>Review follow-ups ({dueLeads.length})</button>
    <p className="text-xs text-zinc-400">Qualified leads enter review 24 hours after creation, highest intent first. Check contact history manually. Reminders stay in this browser and only apply to loaded leads.</p>
    <p role="status" className="text-xs text-amber-100">{notice}</p>
    <p className="text-sm text-zinc-300">{proposals.length} proposal draft(s) saved for review.</p>
    <p className="text-xs text-zinc-500">No messages are sent automatically. Review each conversation before contacting a prospect.</p>
   </div>
  </div>
  {leads.length>0&&<details className="rounded-lg bg-black/30 p-3 text-sm">
   <summary className="cursor-pointer text-amber-200">Sales by offer · {leads.length} conversations</summary>
   <p className="my-2 text-xs text-zinc-400">Across all loaded stages. Won share is the percentage of conversations currently marked closed won for each offer.</p>
   <div className="overflow-x-auto">
    <table className="w-full min-w-[460px] text-right tabular-nums">
     <thead><tr><th className="text-left">Offer</th><th>Total</th><th>Qualified</th><th>Won</th><th>Won share</th></tr></thead>
     <tbody>{summarizeOffers(leads).map((row,i)=><tr key={i} className="border-t border-zinc-800">
      <th scope="row" className="text-left py-2">{row.label}</th><td>{row.total}</td><td>{row.qualified}</td><td>{row.won}</td><td>{row.share}</td>
     </tr>)}</tbody>
    </table>
   </div>
  </details>}
  <div className="flex flex-wrap items-center justify-between gap-2">
   <h4 className="font-semibold text-sm">Recent sales conversations</h4>
   <select aria-label="Filter leads" value={leadFilter} onChange={e=>{setLeadFilter(e.target.value);setVisibleCount(12)}} className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm">
    <option value="all">All stages</option><option value="review">Follow-ups due</option><option value="new">New</option><option value="qualified">Qualified</option><option value="closed_won">Closed won</option><option value="escalated">Escalated</option>
   </select>
  </div>
  <div className="space-y-2">
   {filteredLeads.slice(0,visibleCount).map(lead=>{
    const body=drafts[lead.id]??`Hi ${lead.customer_name?.trim()||'there'}, thanks for your interest in ${lead.products?.name?.trim()||'our services'}. Are you still exploring options? I’d be happy to answer any questions or walk you through the next steps.`
    return <article key={lead.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 p-3">
    <div className="min-w-0"><p className="font-medium text-sm break-words">{lead.customer_name||'Inbound client'}</p><p className="text-xs text-zinc-500">{lead.products?.name||'Service enquiry'} · {lead.created_at?new Date(lead.created_at).toLocaleString():'Date unavailable'}</p></div>
    <div className="flex items-center gap-3 text-xs"><span className="text-zinc-400">Intent {Number.isFinite(lead.intent_score)?lead.intent_score+'/100':'—'}</span><span className="rounded-full bg-zinc-800 px-2 py-1 capitalize">{(lead.stage||'new').replace('_',' ')}</span></div>
    {lead.stage==='qualified'&&<div className="w-full flex flex-wrap gap-3 text-xs">
     <span>{reminders[lead.id]===0?'Reviewed':dueLeads.includes(lead)?'Due for review':reminders[lead.id]?'Next review '+new Date(reminders[lead.id]).toLocaleString():'Awaiting first review or creation date'}</span>
     <button type="button" className="underline" onClick={()=>updateReminder(lead.id,Date.now()+86400000)}>Remind in 24h</button>
     <button type="button" className="underline" onClick={()=>updateReminder(lead.id,0)}>Mark reviewed</button>
     {reminders[lead.id]!==undefined&&<button type="button" className="underline" onClick={()=>updateReminder(lead.id,null)}>Reset reminder</button>}
    </div>}
    {lead.stage==='qualified'&&<details className="w-full text-sm">
     <summary className="cursor-pointer text-amber-200">Draft follow-up</summary>
     <textarea aria-label="Follow-up draft" rows={4} className="mt-2 w-full rounded-lg bg-black p-3" value={body}
      onChange={e=>{const value=e.target.value;setDrafts(prev=>({...prev,[lead.id]:value}));setCopyStatus(null)}}/>
     <p className="text-xs text-zinc-400">Review before sharing. Edits last until you reload this page.</p>
     <button type="button" disabled={!body.trim()} className="mt-2 mr-3 text-amber-200 underline disabled:opacity-50" onClick={()=>copyFollowUp(lead.id,body)}>Copy draft</button>
     <span role="status">{copyStatus?.id===lead.id?copyStatus.message:''}</span>
    </details>}
   </article>})}
   {filteredLeads.length>0&&<div className="flex items-center justify-between text-xs text-zinc-400">
    <span>Showing {Math.min(visibleCount,filteredLeads.length)} of {filteredLeads.length}</span>
    {visibleCount<filteredLeads.length&&<button type="button" className="text-amber-200 underline" onClick={()=>setVisibleCount(n=>n+12)}>Show more leads</button>}
   </div>}
   {!filteredLeads.length&&<p className="text-sm text-zinc-500 py-2">No leads in this stage yet.</p>}
  </div>
 </section>
 <CampaignReport rows={rows}/></details><h3 id="desk-inbox" className="scroll-mt-24 text-xl font-semibold">1. Review enquiries</h3>
 <p role="status">{message}</p>
 {rows.map(r=><article key={r.id} className="rounded-lg bg-black/40 p-4 space-y-2">
 <p className="text-xs text-amber-200">{[r.utm_source,r.utm_medium,r.utm_campaign].filter(Boolean).join(' / ')||'No campaign tags'}</p>
 <p>{new Date(r.date).toLocaleString()} · {r.email}</p><p className="whitespace-pre-wrap">{r.brief}</p>
 <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
 <a className="inline-flex min-h-11 items-center underline text-amber-200" href={'mailto:'+encodeURIComponent(r.email)+'?subject=Nexora%20setup&body='+encodeURIComponent('Thank you for your enquiry. Could you share how you handle this task today, which tools you use and what outcome you would like? Please leave out passwords and private customer data.')}>Draft email reply</a>
 <button className="min-h-11 text-left underline text-amber-200" disabled={generating} onClick={()=>{
 if((form.email||form.brief||form.budget||form.timeline||form.service!=='AI workflow automation')&&!window.confirm('Replace the current proposal form with this enquiry? Unsaved edits will be lost. Saved drafts will stay private.'))return
 setForm({email:r.email,service:'AI workflow automation',brief:r.brief,budget:'',timeline:''});document.getElementById('nexora-proposal-form')?.scrollIntoView({behavior:'smooth',block:'center'});setProposalMessage('Check the service and add enough detail (at least 20 characters). Remove private details from the brief before generating.')}}>Use for AI proposal</button>
 <button className="min-h-11 text-left underline text-red-300" onClick={async()=>{if(confirm('Permanently delete this enquiry?')){const res=await fetch('/api/enquiries?id='+r.id,{method:'DELETE'});if(res.ok)load();else set('Deletion failed.')}}}>Delete enquiry</button></div>
 </article>)}

 <section id="nexora-proposal-form" className="scroll-mt-24 rounded-xl border border-amber-300/20 bg-black/25 p-4 space-y-3">
  <div>
   <h3 className="font-bold text-amber-100">2. Prepare a private proposal</h3>
   <p className="text-sm text-zinc-400 mt-1">Create a tailored first-draft proposal from a real enquiry. Review all scope, price and timeline details before sending.</p>
  </div>
  <form className="grid grid-cols-1 gap-3 sm:grid-cols-2 [&_label]:min-w-0 [&_input]:text-base [&_textarea]:text-base [&_select]:text-base" onSubmit={generateProposal}>
   <label className="text-sm">Client email
    <input required type="email" maxLength={200} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="mt-1 block w-full rounded-lg border border-zinc-700 bg-black p-2.5"/>
   </label>
   <label className="text-sm">Service
    <select value={form.service} onChange={e=>setForm({...form,service:e.target.value})} className="mt-1 block w-full rounded-lg border border-zinc-700 bg-black p-2.5">
     <option>AI workflow automation</option><option>AI agent or chatbot</option><option>Social media automation</option><option>Business website or web app</option><option>Custom integration</option><option>Other / discovery needed</option>
    </select>
   </label>
   <label className="text-sm">Budget (optional)
    <input maxLength={120} placeholder="Not discussed yet" value={form.budget} onChange={e=>setForm({...form,budget:e.target.value})} className="mt-1 block w-full rounded-lg border border-zinc-700 bg-black p-2.5"/>
   </label>
   <label className="text-sm">Client timeline (optional)
    <input maxLength={120} placeholder="Not discussed yet" value={form.timeline} onChange={e=>setForm({...form,timeline:e.target.value})} className="mt-1 block w-full rounded-lg border border-zinc-700 bg-black p-2.5"/>
   </label>
   <label className="text-sm sm:col-span-2">Client requirements / project brief
    <textarea required minLength={20} maxLength={3000} rows={4} aria-describedby="brief-help" value={form.brief} onChange={e=>setForm({...form,brief:e.target.value})} placeholder="Paste the client's requirements. Do not include passwords, API keys or account credentials." className="mt-1 block w-full rounded-lg border border-zinc-700 bg-black p-3"/>
    <span id="brief-help" className="block mt-1 text-xs text-amber-200">{form.brief.trim().length<20 ? 'At least 20 characters required. Add only confirmed details about the task and expected result. Ask the client if anything is unclear.' : 'Review the requirements before generating. Leave unknown budget and timeline fields empty.'}</span>
   </label>
   <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
    <button disabled={generating||form.brief.trim().length<20} className="rounded-lg bg-amber-300 px-4 py-2.5 font-bold text-black disabled:opacity-50">{generating?'Generating…':'Generate private proposal draft'}</button>
    <p role="status" className="text-sm text-amber-200">{proposalMessage}</p>
   </div>
  </form>
 </section>

 <section id="desk-delivery" className="scroll-mt-24 space-y-3">
  <h3 className="font-bold">3. Review drafts &amp; track delivery</h3>
  {storageNote&&<p role="status" className="text-sm text-amber-200">{storageNote}</p>}
  {proposals.map(p=><article key={p.id} className="rounded-lg border border-zinc-800 bg-black/30 p-4 space-y-2 min-w-0 [overflow-wrap:anywhere]">
   <div className="flex flex-wrap justify-between gap-2"><strong>{p.draft.subject}</strong><span className="text-xs text-zinc-500">{new Date(p.createdAt).toLocaleString()}</span></div>
   <p className="text-sm text-zinc-400">{p.service} · {p.email}</p>
   <p className="text-sm">{p.draft.summary}</p><Delivery proposal={p} update={step=>setProposals(list=>list.map(row=>row.id===p.id?{...row,deliveryStep:step}:row))}/>
   <details><summary className="cursor-pointer text-amber-200 text-sm">Review full proposal</summary>
    <div className="mt-3 space-y-3 text-sm">
     <p><strong>Scope:</strong> {p.draft.scope}</p>
     <p><strong>Deliverables:</strong> {(p.draft.deliverables||[]).join(' • ')}</p>
     <p><strong>Assumptions:</strong> {(p.draft.assumptions||[]).join(' • ')}</p>
     <p><strong>Questions:</strong> {(p.draft.questions||[]).join(' • ')}</p>
     <p><strong>Timeline:</strong> {p.draft.timeline}</p><p><strong>Pricing:</strong> {p.draft.pricing}</p><p><strong>Next step:</strong> {p.draft.next_step}</p>
     <textarea readOnly rows={10} value={p.draft.email_body} className="w-full rounded-lg bg-zinc-950 p-3"/>
     <button className="underline text-amber-200" onClick={()=>navigator.clipboard.writeText(p.draft.email_body)}>Copy email draft</button>
    </div>
   </details>
   <button className="text-xs text-red-300 underline" onClick={()=>deleteProposal(p.id)}>Delete proposal and progress</button>
  </article>)}
 </section>

 <details><summary className="cursor-pointer py-3 text-stone-300">Optional post drafts for shop owners</summary>
 <p className="text-sm text-zinc-400">Copy a draft for your professional profile. Replies go to this inbox only when visitors use the form. Your email becomes visible if you send a reply.</p>
 {['Monday · Still posting the same product twice? I build workflows that schedule a product photo and caption for both Facebook and Instagram. Tell me about your shop.', 'Wednesday · I scheduled a 10-second product reel in Nexora using a cloud timer. Instagram confirmed publishing and Facebook accepted the upload. Explore my workflow.', 'Friday · What takes longer in your store, writing captions or remembering to post? Send me your routine and we can plan a one-product pilot.'].map(t=><div key={t}><strong>{t.split(' · ')[0]}</strong><textarea readOnly className="block w-full p-3 bg-black/30 mt-2" rows={4} onFocus={e=>e.target.select()} value={t.split(' · ')[1]+'\n'+link}/></div>)}
 </details>
 <details><summary className="cursor-pointer text-stone-300">Marketing calendar, search &amp; LinkedIn</summary><MarketingCalendar/><SearchConsoleInsights/><LinkedInPanel/></details></div></details>
}

function LinkedInPanel(){
 const [name,setName]=useState<string|null>()
 const [text,setText]=useState('')
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 async function request(action:string){
  if(action==='publish'&&!window.confirm('Publish this public LinkedIn post as '+name+'?\n\n'+text.trim()))return
  setBusy(true)
  setMessage('')
  try{
   const response=await fetch('/api/integrations/linkedin',action==='status'?{cache:'no-store'}:{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(action==='publish'?{action,name,text,confirmed:true}:{action})
   })
   const data=await response.json()
   if(!response.ok){setMessage(data.error||'Connection failed.');return}
   if(data.url){window.location.assign(data.url);return}
   if(data.published){setText('');setMessage('Published on LinkedIn.');return}
   setName(data.name)
   setMessage(data.name?'Connected as '+data.name:'No profile connected in this session.')
  }catch{setMessage('Request failed. Check LinkedIn before retrying.')}
  finally{setBusy(false)}
 }
 return <section className="rounded-xl border border-amber-300/25 bg-black/30 p-4 space-y-3 text-sm">
  <h3 className="font-bold text-amber-100">LinkedIn · Personal profile</h3>
  <p>After connecting, reopen this panel and check your profile. Save any unsaved work before leaving the dashboard.</p>
  <div className="flex flex-wrap gap-4 text-amber-200">
   <button type="button" disabled={busy} onClick={()=>request('status')}>Check profile</button>
   <button type="button" disabled={busy} onClick={()=>request(name?'disconnect':'connect')}>{name?'Disconnect this session':'Connect LinkedIn'}</button>
  </div>
  <p role="status" className="break-words">{busy?'Please wait…':message}</p>
  {name&&<>
   <label>Public text post as {name}
    <textarea rows={6} maxLength={3000} disabled={busy} value={text} onChange={e=>{setText(e.target.value);setMessage('')}} placeholder="Paste a calendar draft or write a new post" className="mt-2 w-full rounded-lg bg-black p-3"/>
   </label>
   <p>{text.length}/3000 · Edits stay on this page until reload.</p>
   <button type="button" disabled={busy||!text.trim()} onClick={()=>request('publish')} className="rounded-lg bg-amber-300 text-black font-bold px-4 py-2 disabled:opacity-50">Review and publish publicly</button>
  </>}
 </section>
}

function campaignSummary(rows:Row[]){
 const totals=new Map<string,number>()
 for(const row of rows){
  const key=[row.utm_source||'Unknown source',row.utm_medium||'Unknown medium',row.utm_campaign||'Untagged'].join(' / ')
  totals.set(key,(totals.get(key)||0)+1)
 }
 return Array.from(totals).sort((a,b)=>b[1]-a[1])
}
function campaignUrl(source:string,medium:string,campaign:string){
 const tag=campaign.trim().toLowerCase().replace(/\s+/g,'-')
 if(!/^[a-z][a-z0-9_-]{0,63}$/.test(tag))return ''
 const params=new URLSearchParams({utm_source:source,utm_medium:medium,utm_campaign:tag})
 return link+'?'+params+'#enquiry'
}

function CampaignReport({rows}:{rows:Row[]}){
 const [source,setSource]=useState('facebook')
 const [medium,setMedium]=useState('social')
 const [campaign,setCampaign]=useState('services-pilot')
 const [status,setStatus]=useState('')
 const url=campaignUrl(source,medium,campaign)
 return <section className="space-y-3 rounded-xl bg-black/30 border border-amber-300/20 p-4 text-sm">
  <h3 className="font-bold text-amber-100">Website enquiries by campaign</h3>
  <p className="text-zinc-400">Based on link tags in the latest {rows.length} loaded enquiries (up to 30). Tags are visitor-supplied. Counts reflect submissions only.</p>
  {campaignSummary(rows).map(([label,count])=><div key={label} className="flex gap-3 justify-between border-b border-zinc-800 py-1"><span className="break-all">{label}</span><strong>{count}</strong></div>)}
  <h4 className="font-semibold">Create a services link</h4>
  <div className="grid gap-3 sm:grid-cols-3" onChange={()=>setStatus('')}>
   <label>Source<select className="block bg-black w-full p-2" value={source} onChange={e=>setSource(e.target.value)}>
    {['facebook','instagram','whatsapp','google','newsletter','youtube','tiktok'].map(x=><option key={x}>{x}</option>)}
   </select></label>
   <label>Medium<select className="block bg-black w-full p-2" value={medium} onChange={e=>setMedium(e.target.value)}>
    {['social','paid_social','email','cpc','referral'].map(x=><option key={x}>{x}</option>)}
   </select></label>
   <label>Campaign name<input maxLength={64} className="block bg-black w-full p-2" value={campaign} onChange={e=>setCampaign(e.target.value)}/></label>
  </div>
  <p className="text-xs text-zinc-400">Use a public campaign name. Leave out personal information.</p>
  {url?<><input readOnly aria-label="Campaign link" onFocus={e=>e.target.select()} className="bg-black rounded-lg p-2 w-full" value={url}/>
   <button type="button" className="underline text-amber-200" onClick={async()=>{
    try{await navigator.clipboard.writeText(url);setStatus('Copied')}catch{setStatus('Select the link and copy manually.')}
   }}>Copy campaign link</button> <span role="status">{status}</span></>:<p>Start with a letter and use English letters, digits, spaces, underscores or hyphens.</p>}
 </section>
}

const milestones=['Proposal drafted','Scope and price agreed','Build completed','Tests passed','Client accepted','Files handed over']
function Delivery({proposal,update}:{proposal:ProposalRow;update:(step:number)=>void}){
 const step=proposal.deliveryStep??0
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 async function record(next:number){
  if(busy||!confirm('Record "'+milestones[next]+'" in your private tracker? Only confirm if this happened. No message or file will be sent.'))return
  setBusy(true)
  try{
   const r=await fetch('/api/proposals',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:proposal.id,step:next,previous:step})})
   if(!r.ok||(await r.json()).step!==next)throw Error()
   update(next);setMessage('Status saved privately.')
  }catch{setMessage('Change unconfirmed. Refresh the workspace before retrying.')}
  finally{setBusy(false)}
 }
 return <section className="rounded-xl bg-emerald-950/60 p-4 text-sm space-y-3">
 <strong>{step+1} / 6 · {milestones[step]}</strong>
 <p className="text-emerald-100">Manual record only. No emails or files are sent.</p>
 <p className="text-sm">{[
 'Review the scope, price and timeline with the client. Record agreement only after they confirm.',
 'Build the agreed features and check each deliverable against the approved scope.',
 'Run the agreed checks on mobile and desktop. Resolve failures before marking tests passed.',
 'Show the tested work to the client and wait for explicit acceptance.',
 'Transfer the agreed files and instructions securely. Confirm the client can access them.',
 'Handover recorded. Keep the acceptance and transfer confirmations with your project records.'
 ][step]}</p>
 <div className="flex flex-wrap gap-3">
 {step<5&&<button className="rounded-lg bg-amber-200 p-3 text-black" disabled={busy} onClick={()=>record(step+1)}>Record next step · {milestones[step+1]}</button>}
 {step>0&&<button disabled={busy} onClick={()=>record(step-1)}>Move back</button>}</div>
 <p role="status">{message}</p></section>
}
