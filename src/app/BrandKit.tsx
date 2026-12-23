'use client'
import {useState} from 'react'
import {bio} from './lib/branding'
const fields=[['Display name','Uzma | AI FDE'],['Bio',bio],['Website','https://nexora-ai-lemon-gamma.vercel.app/services'],['Introduction',"AI FDE\n\nIf you followed this page for shopping updates, you’ll notice a change. I’m Uzma, and I’m sharing what I build to help small teams handle everyday work.\n\nImagine a customer asks for a booking. One message could create a customer record, check the calendar and draft a reply for your approval.\n\nWhich step takes up the most time in your business? Send me a message with one example.\n\n#AIFDE #BusinessAutomation #SmallBusiness"],['Reel caption',"AI FDE\n\nOne image, two captions, one scheduled time. I tested Nexora AI on my own Facebook and Instagram accounts. Facebook got a link to my services. Instagram got an invitation to DM. Both platforms confirmed publication.\n\nWhat would you like to automate next?\n\n#AIFDE #NexoraAI #SocialMediaAutomation"]]
export default function BrandKit(){
 const [open,toggle]=useState(false)
 const [info,setInfo]=useState('')
 const [busy,setBusy]=useState(false)
 async function update(){
  if(busy||!window.confirm('Update only the public About text on facebook.com/uzmarahd?\n\n'+bio))return
  setBusy(true)
  try{
   const r=await fetch('/api/brand',{method:'POST',headers:{'x-brand-action':'about'}})
   setInfo(r.ok?(await r.json()).message:'Check your owner login.')
  }catch{setInfo('Update unconfirmed. Check the Page before retrying.')}
  finally{setBusy(false)}
 }
 return <div className="rounded-xl border border-emerald-300/30 bg-[#102521] p-4 my-3">
 <button type="button" aria-expanded={open} onClick={()=>toggle(!open)} className="cursor-pointer font-semibold text-amber-100">Uzma | AI FDE · Brand kit {open?"−":"+"}</button>{open&&<>
 <p className="my-3">Facebook Page · @uzmarahd</p>
 <p>{bio}</p>
 <button type="button" disabled={busy} onClick={update} className="my-3 rounded-lg bg-amber-200 text-black p-3">{busy?'Checking Facebook…':'Update Facebook About'}</button>
 <p role="status">{info}</p>
 <div className="grid sm:grid-cols-2 gap-4">{['logo.jpg','cover.jpg','post.jpg','reel.mp4'].map((file,i)=>{
 const url='/api/brand?file='+file
 const title=['Profile logo','Facebook cover','Introduction post','Nexora reel'][i]
 return <div key={file} className="p-3 rounded-xl bg-black/30">
 {i===3?<video controls playsInline preload="none" src={url} className="h-48 w-full"/>:<img className="object-contain h-48 w-full" src={url} alt={title}/>}
 <a className="underline text-amber-200" target="_blank" rel="noreferrer" href={url}>{title}</a> · <a href={url+'&save=1'} download>Save</a></div>})}</div>
 {fields.map(([label,value])=><div className="mt-4" key={label}><button type="button" className="underline text-amber-200" onClick={async()=>{try{await navigator.clipboard.writeText(value);setInfo(label+' copied.')}catch{setInfo('Select the text to copy it.')}}}>Copy {label}</button><p className="whitespace-pre-line break-words">{value}</p></div>)}
 </>}</div>
}