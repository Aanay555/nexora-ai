'use client'
import {useState, type FormEvent} from 'react'

type Row={id:string;email:string;date:string;brief:string}
type ProposalRow={
 id:string;email:string;service:string;createdAt:string;tokensUsed:number;
 draft:{subject:string;summary:string;scope:string;deliverables:string[];assumptions:string[];questions:string[];timeline:string;pricing:string;next_step:string;email_body:string}
}
const link='https://nexora-ai-lemon-gamma.vercel.app/services'

export default function ClientDesk(){
 const [rows,save]=useState<Row[]>([])
 const [message,set]=useState('')
 const [proposals,setProposals]=useState<ProposalRow[]>([])
 const [proposalMessage,setProposalMessage]=useState('')
 const [generating,setGenerating]=useState(false)
 const [form,setForm]=useState({email:'',service:'AI workflow automation',brief:'',budget:'',timeline:''})

 async function load(){
  set('Checking inbox…')
  try{
   const r=await fetch('/api/enquiries',{cache:'no-store'})
   if(!r.ok)throw Error()
   const items=await r.json()
   save(items)
   set(items.length?'Latest enquiries (up to 30)':'No enquiries yet.')
  }catch{set('Inbox unavailable. Check your login and private storage.')}
 }
 async function loadProposals(){
  setProposalMessage('Loading saved proposal drafts…')
  try{
   const r=await fetch('/api/proposals',{cache:'no-store'})
   if(!r.ok)throw Error()
   const data=await r.json()
   setProposals(Array.isArray(data.drafts)?data.drafts:[])
   setProposalMessage(data.drafts?.length?'Saved drafts are private and have not been sent.':'No proposal drafts saved yet.')
  }catch{setProposalMessage('Proposal storage unavailable. Check owner login and Supabase configuration.')}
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
  if(!confirm('Permanently delete this proposal draft?'))return
  try{
   const r=await fetch('/api/proposals?id='+encodeURIComponent(id),{method:'DELETE'})
   if(!r.ok)throw Error()
   setProposals(current=>current.filter(p=>p.id!==id))
   setProposalMessage('Proposal draft deleted.')
  }catch{setProposalMessage('Could not delete this draft.')}
 }

 return <details className="mb-5 p-5 rounded-xl bg-zinc-900 border border-amber-300/30 break-words" onToggle={e=>{if(e.currentTarget.open){load();loadProposals()}}}>
 <summary className="cursor-pointer text-amber-200 font-bold">Client enquiries, AI proposals &amp; weekly promotion</summary>
 <div className="space-y-4 mt-4">
 <button className="underline" onClick={()=>{load();loadProposals()}}>Refresh private workspace</button>
 <p role="status">{message}</p>
 {rows.map(r=><article key={r.id} className="rounded-lg bg-black/40 p-4 space-y-2">
 <p>{new Date(r.date).toLocaleString()} · {r.email}</p><p className="whitespace-pre-wrap">{r.brief}</p>
 <a className="underline text-amber-200" href={'mailto:'+encodeURIComponent(r.email)+'?subject=Nexora%20setup&body='+encodeURIComponent('Thanks for reaching out. Which channels do you use and how often do you post? We can start with one approved product post and agree on the scope and price before setup.')}>Draft email reply</a>
 <button className="ml-4 underline text-amber-200" onClick={()=>{setForm({email:r.email,service:'AI workflow automation',brief:r.brief,budget:'',timeline:''});document.getElementById('nexora-proposal-form')?.scrollIntoView({behavior:'smooth',block:'center'});setProposalMessage('Enquiry copied into the proposal form. Choose the correct service and review before generating.')}}>Use for AI proposal</button>
 <button className="ml-4 underline" onClick={async()=>{if(confirm('Permanently delete this enquiry?')){const res=await fetch('/api/enquiries?id='+r.id,{method:'DELETE'});if(res.ok)load();else set('Deletion failed.')}}}>Delete</button>
 </article>)}

 <section id="nexora-proposal-form" className="rounded-xl border border-amber-300/20 bg-black/25 p-4 space-y-3">
  <div>
   <h3 className="font-bold text-amber-100">AI Client Proposal Generator</h3>
   <p className="text-sm text-zinc-400 mt-1">Create a tailored first-draft proposal from a real enquiry. Review all scope, price and timeline details before sending.</p>
  </div>
  <form className="grid gap-3 sm:grid-cols-2" onSubmit={generateProposal}>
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
    <textarea required minLength={20} maxLength={3000} rows={4} value={form.brief} onChange={e=>setForm({...form,brief:e.target.value})} placeholder="Paste the client's requirements. Do not include passwords, API keys or account credentials." className="mt-1 block w-full rounded-lg border border-zinc-700 bg-black p-3"/>
   </label>
   <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
    <button disabled={generating} className="rounded-lg bg-amber-300 px-4 py-2.5 font-bold text-black disabled:opacity-50">{generating?'Generating…':'Generate private proposal draft'}</button>
    <p role="status" className="text-sm text-amber-200">{proposalMessage}</p>
   </div>
  </form>
 </section>

 <section className="space-y-3">
  <h3 className="font-bold">Saved proposal drafts</h3>
  {proposals.map(p=><article key={p.id} className="rounded-lg border border-zinc-800 bg-black/30 p-4 space-y-2">
   <div className="flex flex-wrap justify-between gap-2"><strong>{p.draft.subject}</strong><span className="text-xs text-zinc-500">{new Date(p.createdAt).toLocaleString()}</span></div>
   <p className="text-sm text-zinc-400">{p.service} · {p.email}</p>
   <p className="text-sm">{p.draft.summary}</p>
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
   <button className="text-xs text-red-300 underline" onClick={()=>deleteProposal(p.id)}>Delete draft</button>
  </article>)}
  {!proposals.length&&<p className="text-sm text-zinc-500">No saved proposals to display.</p>}
 </section>

 <h3 className="font-bold">This week’s posts for shop owners</h3>
 <p className="text-sm text-zinc-400">Copy a draft for your professional profile. Replies go to this inbox only when visitors use the form. Your email becomes visible if you send a reply.</p>
 {['Monday · Still posting the same product twice? I build workflows that schedule a product photo and caption for both Facebook and Instagram. Tell me about your shop.', 'Wednesday · I scheduled a 10-second product reel in Nexora using a cloud timer. Instagram confirmed publishing and Facebook accepted the upload. Explore my workflow.', 'Friday · What takes longer in your store, writing captions or remembering to post? Send me your routine and we can plan a one-product pilot.'].map(t=><div key={t}><strong>{t.split(' · ')[0]}</strong><textarea readOnly className="block w-full p-3 bg-black/30 mt-2" rows={4} onFocus={e=>e.target.select()} value={t.split(' · ')[1]+'\n'+link}/></div>)}
 </div></details>
}
