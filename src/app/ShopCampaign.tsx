'use client'
import {accounts,probe} from './lib/cloud-check'
import {useEffect,useRef,useState} from 'react'

const posts=[
 {
  slug:'ai-fde-workflow',title:'AI FDE',image:'/ai-fde-workflow.jpg',alt:'AI FDE engineer reviewing a workflow on a monitor',
  facebook:'What happens after a customer asks for a quote? As an AI Forward Deployed Engineer, I work with your team to map each step. A new enquiry can become a draft quote with missing details flagged for review. Your team checks the price and sends the reply. Which step takes you the longest?',
  instagram:'From a customer message to a draft quote. AI collects the details, flags gaps and leaves the final decision to your team. DM me the step you repeat every day. #AIFDE #WorkflowAutomation'
 },
 {
  slug:'ai-fde-integration',title:'AI FDE',image:'/ai-fde-integration.jpg',alt:'AI FDE processor connected to a network of gold circuits',
  facebook:'Still copying order details between your inbox, spreadsheet and CRM? I build integrations that match incoming orders to customer records and flag duplicates. We can start with one order type and check the results together before expanding. Tell me which two tools you want to connect.',
  instagram:'One order, three tools, too much typing. I connect your inbox and CRM so your team can review exceptions instead of retyping every order. Which tools should talk to each other? #AIFDE #AIIntegration'
 }
]

function TimerCheck(){
 const [channels,setChannels]=useState('')
 const [message,setMessage]=useState('')
 const [seconds,setSeconds]=useState(0)
 const [busy,setBusy]=useState(false)
 const running=useRef(false)
 const button=useRef<HTMLButtonElement>(null)
 async function check(){
  if(running.current)return
  running.current=true
  setBusy(true)
  setSeconds(0)
  const start=Date.now()
  const clock=setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),1000)
  try{
   try{sessionStorage.setItem('nexora.checked.v2','1')}catch{}
   await Promise.all([accounts(setChannels),probe(setMessage)])
  }finally{
   clearInterval(clock)
   running.current=false
   setBusy(false)
  }
 }
 useEffect(()=>{
  const target=button.current
  if(!target||typeof IntersectionObserver==='undefined')return
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting))return
   observer.disconnect()
   try{if(!sessionStorage.getItem('nexora.checked.v2'))void check()}catch{}
  })
  observer.observe(target)
  return ()=>observer.disconnect()
 },[])
 return <div className="rounded-xl bg-black/20 p-3 space-y-2">
  <p className="text-xs text-zinc-300">First visit in this tab checks account IDs and a 15-second cloud timer automatically. No posts are sent. Publishing permissions are separate.</p>
  <button ref={button} type="button" disabled={busy} onClick={check} className="underline text-amber-200 disabled:opacity-70">{busy?'Checking · '+seconds+'s / 60s':'Check accounts & timer without posting'}</button>
  <p role="status" className="whitespace-pre-line">{channels}</p>
  <p role="status" className={message.startsWith('Cloud timer confirmed')?'text-emerald-300':'text-amber-100'}>{message}</p>
 </div>
}

export default function ShopCampaign({base}:{base:string}){
 const [drafts,setDrafts]=useState<Record<string,string>>({})
 const [notice,setNotice]=useState('')
 const [saved,setSaved]=useState('')
 useEffect(()=>{
  try{
   const restored:Record<string,string>={}
   for(const post of posts)for(const channel of ['facebook','instagram']){
    const key=channel+'-'+post.slug
    const value=sessionStorage.getItem('nexora.caption.'+key)
    if(value!==null)restored[key]=value
   }
   if(Object.keys(restored).length){setDrafts(restored);setSaved('Drafts restored in this tab.')}
  }catch{setSaved('Storage unavailable. Copy your edits before reloading.')}
 },[])
 function edit(key:string,value:string){
  setDrafts(prev=>({...prev,[key]:value}))
  setNotice('')
  try{sessionStorage.setItem('nexora.caption.'+key,value);setSaved('Edits saved in this tab.')}
  catch{setSaved('Could not save. Copy your edits before reloading.')}
 }
 return <section className="rounded-xl border border-amber-300/30 p-4 space-y-3 text-sm">
  <h3 className="font-bold text-amber-100">AI FDE</h3>
  <p>Two posts for Facebook and Instagram. Review each draft before sharing. Edits survive reloads in this tab until you close it. Nothing is scheduled.</p><p role="status">{saved}</p>
  <TimerCheck/>
  {posts.map(post=><article key={post.slug} className="rounded-xl bg-black/30 p-4">
   <h4 className="text-amber-200 text-lg font-semibold mb-3">{post.title}</h4>
   <div className="grid gap-4 xl:grid-cols-3">
   <div><img src={post.image} alt={post.alt} width={1254} height={1254} className="w-full max-w-sm rounded-xl"/>
   <a href={post.image} download className="inline-block mt-3 text-amber-200 underline">Download image</a></div>{(['facebook','instagram'] as const).map(channel=>{
    const key=channel+'-'+post.slug
    const link=base+'?'+new URLSearchParams({utm_source:channel,utm_medium:'social',utm_campaign:post.slug})+'#enquiry'
    const value=drafts[key]??(post.title+'\n\n'+post[channel]+(channel==='facebook'?'\n\n'+link:''))
    async function copy(text:string,kind:string){
     try{await navigator.clipboard.writeText(text);setNotice(key+kind)}
     catch{setNotice(key+'failed')}
    }
    return <div key={key} className="space-y-2">
     <label className="block">{channel==='facebook'?'Facebook · Link included':'Instagram · Use the link in a story or profile'}
      <textarea rows={9} value={value} onChange={e=>edit(key,e.target.value)} className="block mt-2 w-full rounded-lg bg-zinc-950 p-3"/>
     </label>
     <input readOnly aria-label={channel+' campaign link'} value={link} onFocus={e=>e.target.select()} className="w-full rounded bg-black p-2 text-xs"/>
     <button type="button" disabled={!value.trim()} onClick={()=>copy(value,'caption')} className="text-amber-200 underline">Copy caption</button>
     <button type="button" onClick={()=>copy(link,'link')} className="ml-4 text-amber-200 underline">Copy link</button>
     <p role="status">{notice===key+'failed'?'Select and copy manually.':notice===key+'caption'?'Caption copied.':notice===key+'link'?'Link copied.':''}</p>
    </div>
   })}</div>
  </article>)}
 </section>
}
