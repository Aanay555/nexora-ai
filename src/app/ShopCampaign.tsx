'use client'
import {useRef,useState} from 'react'

const posts=[
 {
  slug:'one-photo',title:'Monday · Product photo',creative:'Show a product photo beside two caption previews. Use a sample product and hide account details.',
  facebook:'Got a folder full of product photos and no time to post them? Send me one product name and the question shoppers ask most. I’ll show you how I would turn that into a Facebook post and an Instagram caption.',
  instagram:'One photo. Two captions. What do shoppers always ask about your product? DM me the question and the product name. #ShopOwners #ProductPhotography #NexoraAI'
 },
 {
  slug:'demo',title:'Tuesday · 15-second reel',creative:'0–4s Show a product photo. Say “Here’s the photo.” 4–10s Screen record the two caption editors. Say “I can change the wording for each audience.” 10–15s Show the review step. Say “Want to see this with your product?”',
  facebook:'Watch one product photo become two different posts. In Nexora AI, I can adjust each caption before it goes out. Want a walkthrough for your store? Tell me what you sell.',
  instagram:'From camera roll to caption review in one short demo. DM “DEMO” with your shop category. #SmallBusiness #ReelsTips #NexoraAI'
 },
 {
  slug:'calendar',title:'Wednesday · Carousel',creative:'Three slides using a sample bag. Show the dimensions, a packing demo and a customer question about the strap.',
  facebook:'Stuck on what to post this week? For a bag store I’d start with dimensions, then show what fits inside, then answer a question about strap length. Share your product category and let’s plan your week.',
  instagram:'Three posts for one bag 👜 Show the size. Pack it on camera. Answer a strap question. Save this for your next shoot. #ContentPlanning #OnlineStore #ShopTips'
 },
 {
  slug:'faq',title:'Thursday · FAQ graphic',creative:'Create a two-panel graphic showing a draft caption and its edited version. Highlight the corrected detail.',
  facebook:'Can I check a caption before it goes live? Yes. In the Nexora calendar you can review the wording, check prices against your offer and edit each caption. Ask me about setting up a review process for your team.',
  instagram:'Before you post, check the price, size and delivery promise. Which detail do you double-check first? #ContentReview #ShopOwner #NexoraAI'
 },
 {
  slug:'timer',title:'Friday · 15-second reel',creative:'0–5s Film the shop closing. Say “Busy at posting time?” 5–11s Show the local time picker on a draft. Say “Choose a posting time in advance.” 11–15s Show the draft only. Say “Ask me about scheduling.”',
  facebook:'If your busiest sales hour is also when you want to post, prepare your content earlier. I build scheduling workflows for Facebook and Instagram. Tell me your preferred posting time and time zone.',
  instagram:'Closing the shop when your audience comes online? Plan the post earlier. DM “SCHEDULE” for a walkthrough. #SocialScheduling #RetailBusiness #NexoraAI'
 },
 {
  slug:'tracking',title:'Saturday · Dashboard graphic',creative:'Show two clearly marked sample links, one per channel. Keep the private inbox and all customer names off screen.',
  facebook:'Which channel brings in enquiries? I use separate campaign links for Facebook and Instagram so a submitted brief can show where it came from. Want this on your services page?',
  instagram:'One offer, two links. Use a different link for each channel to track submitted enquiries. DM “TRACK” for a demo. #MarketingTips #LeadTracking #NexoraAI'
 },
 {
  slug:'pilot',title:'Sunday · Pilot invitation',creative:'Show three cards labelled Product, Audience and Goal. End with the Nexora AI name and a short invitation.',
  facebook:'Let’s start with one product. Tell me what you sell, who buys it and what you want the next post to achieve. I’ll review your brief and suggest a pilot with scope and pricing before we begin.',
  instagram:'Ready to plan a one-product pilot? DM your product, audience and goal. No account passwords needed. #BusinessAutomation #SmallBusiness #NexoraAI'
 }
]

function timerRequest(now:number){
 return {data:{probe:true},due:now+15000}
}

function TimerCheck(){
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 const running=useRef(false)
 async function check(){
  if(running.current)return
  running.current=true
  setBusy(true)
  setMessage('Starting a 15-second timer…')
  async function send(payload:object){
   const res=await fetch('/api/schedule',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)})
   if(!res.ok)throw Error()
   return res.json()
  }
  try{
   const {runId}=await send(timerRequest(Date.now()))
   if(!runId)throw Error()
   for(let i=0;i<10;i++){
    await new Promise(resolve=>setTimeout(resolve,4000))
    const {status,result}=await send({runId})
    if(status==='completed'&&result?.success===true&&result.receipt==='Server timer completed. No post sent.'){
     setMessage('Cloud timer confirmed. No post sent.')
     return
    }
    if(['completed','failed','cancelled','canceled'].includes(status))break
    setMessage('Waiting for the cloud timer…')
   }
   throw Error()
  }catch{setMessage('Timer unconfirmed. Check owner login and Vercel Workflows.')}
  finally{running.current=false;setBusy(false)}
 }
 return <div className="space-y-2">
  <button type="button" disabled={busy} onClick={check} className="underline text-amber-200 disabled:opacity-50">Test cloud timer without posting</button>
  <p className="text-xs text-zinc-400">Runs a workflow without media. Meta account permissions are tested separately.</p>
  <p role="status">{message}</p>
 </div>
}

export default function ShopCampaign({base}:{base:string}){
 const [drafts,setDrafts]=useState<Record<string,string>>({})
 const [notice,setNotice]=useState('')
 return <section className="rounded-xl border border-amber-300/30 p-4 space-y-3 text-sm">
  <h3 className="font-bold text-amber-100">Nexora AI · One week for shop owners</h3>
  <p>Seven ideas, two channels. Review each draft before sharing. Edits last until reload. Nothing is scheduled.</p>
  <TimerCheck/>
  {posts.map(post=><details key={post.slug} className="rounded-lg bg-black/30 p-3">
   <summary className="cursor-pointer text-amber-200">{post.title}</summary>
   <p className="my-3 text-zinc-300">{post.creative}</p>
   <div className="grid gap-4 lg:grid-cols-2">{(['facebook','instagram'] as const).map(channel=>{
    const key=channel+'-'+post.slug
    const link=base+'?'+new URLSearchParams({utm_source:channel,utm_medium:'social',utm_campaign:'shop-'+post.slug})+'#enquiry'
    const value=drafts[key]??(post[channel]+(channel==='facebook'?'\n\n'+link:''))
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
  </details>)}
 </section>
}
