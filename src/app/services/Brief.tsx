'use client'
import {useState} from 'react'
export default function Brief(){
 const [status,set]=useState('')
 return <form className="space-y-5" onSubmit={async e=>{
  e.preventDefault()
  const form=e.currentTarget
  set('Sending…')
  try{
   const res=await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))})
   if(res.status===429)return set('Please wait a minute before sending another request.')
   if(!res.ok||!(await res.json()).ok)throw Error()
   form.reset()
   set('Request received. Look out for a personal reply by email.')
  }catch{set('Delivery unconfirmed. Keep your brief and check back later.')}
 }}>
 <label className="block">Your email<input className="mt-2 block w-full rounded-lg border border-zinc-600 p-3" name="email" type="email" maxLength={200} required /></label>
 <input hidden name="companyUrl" autoComplete="off"/>
 <label className="block">What would you like to automate?<textarea className="mt-2 block w-full rounded-lg border border-zinc-600 p-3" rows={5} placeholder="I run a clothing shop and want to schedule three Instagram reels each week." name="brief" minLength={10} maxLength={800} required/></label>
 <p className="text-sm text-zinc-400">Your email and brief are saved for the project owner to review and reply. Leave out passwords and account credentials.</p>
 <button disabled={status==='Sending…'} className="bg-amber-300 text-black font-bold rounded-xl px-5 py-3">Request a custom setup →</button>
 <p role="status" className="text-amber-200">{status}</p>
 </form>
}
