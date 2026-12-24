'use client'
import {useState} from 'react'
export default function Brief(){
 const [status,set]=useState('')
 return <form className="space-y-5" onSubmit={async e=>{
  e.preventDefault()
  if(status==='Sending…')return
  const form=e.currentTarget
  const brief=String(new FormData(form).get('brief')||'').trim()
  if(brief.length<10)return set('Please describe your task in at least 10 characters, excluding spaces at the start and end.')
  set('Sending…')
  try{
   const query=new URLSearchParams(window.location.search)
   const fields=new FormData(form)
   for(const key of ['utm_source','utm_medium','utm_campaign']){
    const value=query.get(key)?.trim()
    if(value&&/^[a-z][a-z0-9_-]{0,63}$/i.test(value))fields.set(key,value)
   }
   const res=await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(fields))})
   if(res.status===400)return set('Please check your email address and enter 10–800 characters for your request.')
   if(res.status===429)return set('Please wait a minute before sending another request.')
   if(!res.ok||!(await res.json()).ok)throw Error()
   form.reset()
   set('Request received. Look out for a personal reply by email.')
  }catch{set('Delivery unconfirmed. Keep your brief and check back later.')}
 }}>
 <label className="block">Your email<input className="mt-2 block w-full rounded-lg border border-zinc-600 p-3" readOnly={status==='Sending…'} name="email" type="email" maxLength={200} required /></label>
 <p className="text-xs text-zinc-400">If you followed a campaign link, its source, medium and campaign name are included with your enquiry.</p>
 <input hidden name="companyUrl" autoComplete="off"/>
 <label className="block">What would you like to automate?<textarea className="mt-2 block w-full rounded-lg border border-zinc-600 p-3" readOnly={status==='Sending…'} rows={5} placeholder="I run a clothing shop and want to schedule three Instagram reels each week." name="brief" minLength={10} maxLength={800} required/></label>
 <p className="text-sm text-zinc-400">Your email and brief are saved for the project owner to review and reply. Leave out passwords and account credentials.</p>
 <button disabled={status==='Sending…'} className="bg-amber-300 text-black font-bold rounded-xl px-5 py-3">Request a custom setup →</button>
 <p role="status" className="text-amber-200">{status}</p>
 </form>
}
