'use client'
import BrandKit from './BrandKit'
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

export function TimerCheck(){
 const [storage,setStorage]=useState('')
 const [testing,setTesting]=useState(false)
 const [verified,setVerified]=useState('')
 async function verifyProposal(){
  setTesting(true);setVerified('Checking Gemini and private proposal storage…')
  try{
   const res=await fetch('/api/proposals',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'verify-services'}),signal:AbortSignal.timeout(65000)})
   const data=await res.json()
   setVerified(data.message||data.error||'Check unconfirmed.')
  }catch{setVerified('Check unconfirmed. Verify the connection and owner session.')}
  finally{setTesting(false)}
 }
 async function testStorage(){
  setTesting(true)
  setStorage('Checking private storage…')
  try{
   const res=await fetch('/api/schedule/check',{method:'POST',signal:AbortSignal.timeout(25000)})
   if(res.status===401){setStorage('Please sign in again.');return}
   if(!res.ok)throw Error()
   setStorage((await res.json()).message)
  }catch{setStorage('Storage unconfirmed. Check private bucket access and the server connection.')}
  finally{setTesting(false)}
 }
 const [channels,setChannels]=useState('')
 const [message,setMessage]=useState('')
 const [seconds,setSeconds]=useState(0)
 const [busy,setBusy]=useState(false)
 const running=useRef(false)
 async function check(){
  if(running.current)return
  running.current=true
  setBusy(true)
  setSeconds(0)
  const start=Date.now()
  const clock=setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),1000)
  try{
   await Promise.all([accounts(setChannels),probe(setMessage)])
  }finally{
   clearInterval(clock)
   running.current=false
   setBusy(false)
  }
 }
 return <div className="rounded-xl bg-black/20 p-3 space-y-2">
  <button type="button" className="underline text-amber-200" disabled={testing} onClick={testStorage}>Verify private cloud storage</button>
  <p role="status">{storage}</p>
  <button type="button" className="text-amber-200 underline" disabled={testing} onClick={verifyProposal}>Verify Gemini and proposal storage</button>
  <p className="text-xs">Uses Gemini quota for an internal check. No client record or message. Temporary test data is removed after readback.</p>
  <p role="status">{verified}</p>
  <p className="text-xs text-zinc-300">Check account IDs and a 15-second cloud timer. No posts are sent. Publishing permissions are separate.</p>
  <button type="button" disabled={busy} onClick={check} className="underline text-amber-200 disabled:opacity-70">{busy?'Checking · '+seconds+'s / 60s':'Check accounts & timer without posting'}</button>
  <p role="status" className="whitespace-pre-line">{channels}</p>
  <p role="status" className={message.startsWith('Cloud timer confirmed')?'text-emerald-300':'text-amber-100'}>{message}</p>
 </div>
}

type Post=typeof posts[number]
type Job={runId:string;due:number;name:string;status:string}
function captionFor(post:Post,channel:'facebook'|'instagram',drafts:Record<string,string>,base:string){
 const key=channel+'-'+post.slug
 const link=base+'?'+new URLSearchParams({utm_source:channel,utm_medium:'social',utm_campaign:post.slug})+'#enquiry'
 return {link,key,value:drafts[key]??(post.title+'\n\n'+post[channel]+(channel==='facebook'?'\n\n'+link:''))}
}

function Review({post,facebook,instagram,onJob}:{post:Post;facebook:string;instagram:string;onJob:(job:Job)=>void}){
 const [time,setTime]=useState('')
 const [preview,setPreview]=useState('')
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 const guard=useRef(false)
 const due=Date.parse(time)
 const signature=JSON.stringify([facebook,instagram,time])
 const ready=preview===signature
 const valid=()=>Number.isFinite(due)&&due>=Date.now()+60000&&due<=Date.now()+30*86400000
 function review(){
  if(!facebook.trim()||!instagram.trim()||instagram.length>2200||facebook.length>63206){
   setMessage('Enter both captions. Keep Instagram within 2,200 characters and Facebook within 63,206.')
   return
  }
  if(!valid()){setMessage('Choose a time between one minute and 30 days from now.');return}
  setMessage('')
  setPreview(signature)
 }
 async function schedule(){
  if(!ready||guard.current)return
  if(!valid()){setPreview('');setMessage('Choose a later time and review again.');return}
  guard.current=true
  setBusy(true)
  setMessage('Submitting schedule…')
  try{
   const data={mediaType:'IMAGE',fdeAsset:post.slug,adCopy:facebook.trim(),instagramCaption:instagram.trim(),ctaButton:''}
   const response=await fetch('/api/schedule',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({due,data}),signal:AbortSignal.timeout(25000)})
   const job=await response.json()
   if(!response.ok||!job.runId)throw Error()
   setTime('')
   setMessage('Schedule submitted for '+new Date(due).toLocaleString()+'. See Scheduled posts above to check status.')
   onJob({runId:job.runId,due,name:'AI FDE · '+post.slug.replace('ai-fde-',''),status:'Submitted'})
  }catch{setMessage('Schedule unconfirmed. Check Vercel Workflows before retrying to avoid duplicates.')}
  finally{guard.current=false;setBusy(false);setPreview('')}
 }
 return <section className="border-t border-white/10 mt-4 pt-4 space-y-3">
  <div className="flex flex-wrap gap-3 items-end">
   <label className="grid gap-1">Local time · {Intl.DateTimeFormat().resolvedOptions().timeZone}
    <input type="datetime-local" className="rounded-lg bg-zinc-800 p-3" value={time} disabled={busy} onChange={e=>{setTime(e.target.value);setPreview('');setMessage('')}}/>
   </label>
   <button type="button" disabled={busy} className="px-4 py-3 rounded-lg border border-amber-200/40 text-amber-100" onClick={review}>Review schedule</button>
  </div>
  {ready&&<div className="rounded-xl bg-[#12332d] p-4 space-y-4">
   <h5 className="font-bold">Facebook &amp; Instagram · {new Date(due).toLocaleString()}</h5>
   <div className="grid md:grid-cols-[120px_1fr_1fr] gap-4">
    <img src={post.image} alt={post.alt} width={120} height={120} className="rounded-lg"/>
    {[['Facebook',facebook],['Instagram',instagram]].map(([name,copy])=><div key={name} className="min-w-0"><strong>{name}</strong><p className="whitespace-pre-wrap break-words mt-1">{copy.trim()}</p></div>)}
   </div>
   <p>Confirming will schedule this image and both captions for public posting. Later edits will not change the scheduled copy.</p>
   <button type="button" disabled={busy} onClick={schedule} className="bg-amber-200 text-black font-bold rounded-xl p-3">Confirm schedule on both channels</button>
   <button type="button" disabled={busy} onClick={()=>setPreview('')} className="ml-4 underline">Back to editing</button>
  </div>}
  <p role="status" className="text-amber-100">{message}</p>
 </section>
}

export default function ShopCampaign({base,onJob}:{base:string;onJob:(job:Job)=>void}){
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
  <h3 className="font-bold text-amber-100">AI FDE</h3><BrandKit/>
  <p>Two posts for Facebook and Instagram. Review each draft before sharing. Edits survive reloads in this tab until you close it. Review both captions before confirming a schedule.</p><p role="status">{saved}</p>

  {posts.map(post=><article key={post.slug} className="rounded-xl bg-black/30 p-4">
   <h4 className="text-amber-200 text-lg font-semibold mb-3">{post.title}</h4>
   <div className="grid gap-4 xl:grid-cols-3">
   <div><img src={post.image} alt={post.alt} width={1254} height={1254} className="w-full max-w-sm rounded-xl"/>
   <a href={post.image} download className="inline-block mt-3 text-amber-200 underline">Download image</a></div>{(['facebook','instagram'] as const).map(channel=>{
    const {key,link,value}=captionFor(post,channel,drafts,base)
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
   <Review post={post} facebook={captionFor(post,'facebook',drafts,base).value} instagram={captionFor(post,'instagram',drafts,base).value} onJob={onJob}/>
  </article>)}
 </section>
}
