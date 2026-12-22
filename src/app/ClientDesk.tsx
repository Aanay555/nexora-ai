'use client'
import {useState} from 'react'
type Row={id:string;email:string;date:string;brief:string}
const link='https://nexora-ai-lemon-gamma.vercel.app/services'
export default function ClientDesk(){
 const [rows,save]=useState<Row[]>([])
 const [message,set]=useState('')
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
 return <details className="mb-5 p-5 rounded-xl bg-zinc-900 border border-amber-300/30 break-words" onToggle={e=>{if(e.currentTarget.open)load()}}>
 <summary className="cursor-pointer text-amber-200 font-bold">Client enquiries &amp; weekly promotion</summary>
 <div className="space-y-4 mt-4">
 <button className="underline" onClick={load}>Refresh inbox</button>
 <p role="status">{message}</p>
 {rows.map(r=><article key={r.id} className="rounded-lg bg-black/40 p-4 space-y-2">
 <p>{new Date(r.date).toLocaleString()} · {r.email}</p><p className="whitespace-pre-wrap">{r.brief}</p>
 <a className="underline text-amber-200" href={'mailto:'+encodeURIComponent(r.email)+'?subject=Nexora%20setup&body='+encodeURIComponent('Thanks for reaching out. Which channels do you use and how often do you post? We can start with one approved product post and agree on the scope and price before setup.')}>Draft email reply</a>
 <button className="ml-4 underline" onClick={async()=>{if(confirm('Permanently delete this enquiry?')){const res=await fetch('/api/enquiries?id='+r.id,{method:'DELETE'});if(res.ok)load();else set('Deletion failed.')}}}>Delete</button>
 </article>)}
 <h3 className="font-bold">This week’s posts for shop owners</h3>
 <p className="text-sm text-zinc-400">Copy a draft for your professional profile. Replies go to this inbox only when visitors use the form. Your email becomes visible if you send a reply.</p>
 {['Monday · Still posting the same product twice? I build workflows that schedule a product photo and caption for both Facebook and Instagram. Tell me about your shop.', 'Wednesday · I scheduled a 10-second product reel in Nexora using a cloud timer. Instagram confirmed publishing and Facebook accepted the upload. Explore my workflow.', 'Friday · What takes longer in your store, writing captions or remembering to post? Send me your routine and we can plan a one-product pilot.'].map(t=><div key={t}><strong>{t.split(' · ')[0]}</strong><textarea readOnly className="block w-full p-3 bg-black/30 mt-2" rows={4} onFocus={e=>e.target.select()} value={t.split(' · ')[1]+'\n'+link}/></div>)}
 </div></details>
}
