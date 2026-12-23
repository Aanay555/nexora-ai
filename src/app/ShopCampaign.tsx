'use client'
import {useRef,useState} from 'react'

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
 async function checkChannels(){
  setChannels('Checking account access…')
  try{
   const response=await fetch('/api/meta/status',{method:'POST',signal:AbortSignal.timeout(12000)})
   if(!response.ok)throw Error()
   const {facebook,instagram}=await response.json()
   setChannels('Facebook · '+facebook+'\nInstagram · '+instagram)
  }catch{setChannels('Account check unavailable. Check owner sign-in and try again.')}
 }
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 const running=useRef(false)
 async function check(){
  if(running.current)return
  running.current=true
  setBusy(true)
  void checkChannels()
  setMessage('Starting a 15-second timer…')
  let phase='Start'
  async function send(payload:object){
   const res=await fetch('/api/schedule',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)})
   if(res.status===401)throw Error('Owner session expired. Sign in again.')
   if(res.status===403)throw Error('Site address rejected. Open the production dashboard.')
   if(!res.ok)throw Error(phase+' request failed (HTTP '+res.status+').')
   return res.json()
  }
  try{
   const {runId}=await send({data:{probe:true}})
   if(!runId)throw Error('No timer ID returned.')
   phase='Status'
   for(let i=0;i<18;i++){
    await new Promise(resolve=>setTimeout(resolve,4000))
    let reply
    try{reply=await send({runId})}
    catch(error){
     if(i<17 && error instanceof Error && /HTTP 50|TimeoutError|Failed to fetch/.test(error.name+' '+error.message)){
      setMessage('Retrying the status check…')
      continue
     }
     throw error
    }
    const {status,result}=reply
    if(status==='completed'&&result?.success===true&&result.receipt==='Server timer completed. No post sent.'){
     setMessage('Cloud timer confirmed. No post sent.')
     return
    }
    if(status==='completed')throw Error('Workflow finished without the expected test receipt.')
    if(['failed','cancelled','canceled'].includes(status))throw Error('Workflow '+status+'. Check the run in Vercel.')
    setMessage('Waiting for the cloud timer…')
   }
   throw Error('Timer started but completion is still pending.')
  }catch(error){
   const detail=error instanceof Error && /^(Owner session|Site address|Start request|Status request|No timer|Workflow |Timer started)/.test(error.message)
    ?error.message:phase+' request timed out or returned an unreadable response.'
   setMessage('Timer unconfirmed. '+detail)
  }
  finally{running.current=false;setBusy(false)}
 }
 return <div className="space-y-2">
  <button type="button" disabled={busy} onClick={check} className="underline text-amber-200 disabled:opacity-50">Check accounts &amp; timer without posting</button>
  <p className="text-xs text-zinc-400">Checks account IDs and a 15-second cloud timer. Nothing is posted. Publishing permissions are not tested.</p>
  <p role="status" className="whitespace-pre-line">{channels}</p>
  <p role="status">{message}</p>
 </div>
}

export default function ShopCampaign({base}:{base:string}){
 const [drafts,setDrafts]=useState<Record<string,string>>({})
 const [notice,setNotice]=useState('')
 return <section className="rounded-xl border border-amber-300/30 p-4 space-y-3 text-sm">
  <h3 className="font-bold text-amber-100">AI FDE</h3>
  <p>Two posts for Facebook and Instagram. Review each draft before sharing. Edits last until reload. Nothing is scheduled.</p>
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
      <textarea rows={9} value={value} onChange={e=>{const v=e.target.value;setDrafts(prev=>({...prev,[key]:v}));setNotice('')}} className="block mt-2 w-full rounded-lg bg-zinc-950 p-3"/>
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
