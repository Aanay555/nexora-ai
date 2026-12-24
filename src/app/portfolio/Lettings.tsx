'use client'
import {useState} from 'react'
import {preference} from './preference'

const homes=[
 {name:'Alder Studio',area:'Riverside',rent:950,beds:1,features:['Station nearby']},
 {name:'Willow Court',area:'Old Town',rent:1250,beds:2,features:['Outdoor space','Home office']},
 {name:'Canal Loft',area:'Riverside',rent:1450,beds:2,features:['Station nearby','Home office']},
 {name:'Orchard House',area:'Old Town',rent:1800,beds:3,features:['Outdoor space','Station nearby']},
]
const field='block w-full rounded-xl bg-white text-slate-900 p-3 mt-1 border border-black/20'
export default function Lettings(){
 const [area,A]=useState('Any area'),[budget,B]=useState('1500'),[beds,D]=useState('2'),[feature,F]=useState('Any feature')
 const [selected,S]=useState(''),[request,R]=useState(''),[busy,P]=useState(false),[info,I]=useState(''),[note,N]=useState('')
 const matches=homes.filter(h=>h.rent<=Number(budget)&&h.beds>=Number(beds)&&(area==='Any area'||h.area===area)&&(feature==='Any feature'||h.features.includes(feature)))
 const home=matches.find(h=>h.name===selected)
 function reset(){S('');N('');I('')}
 async function match(){
  P(true);reset()
  const tag=await preference(request).catch(()=>null)
  P(false)
  if(!tag||tag==='Unclear'){F('Any feature');I('No AI filter applied. Choose a feature below.');return}
  F(tag);I('Gemini selected “'+tag+'”. You can change it below.')
 }
 return <section id="property" className="my-12 scroll-mt-6 rounded-3xl bg-[#f9f1de] p-5 text-[#123932] sm:p-9">
 <p className="text-xs font-bold uppercase tracking-widest">Real estate assistant · UK rental demo</p>
 <h2 className="my-3 text-4xl font-serif">From a shortlist to a viewing</h2>
 <p>Try four fictional rentals. Prices and viewing slots are examples. No booking or message is sent.</p>
 <fieldset disabled={busy} className="mt-6 min-w-0">
 <label className="font-semibold">What matters most? <input className={field} maxLength={140} placeholder="I work from home and need a study" value={request} onChange={e=>{R(e.target.value);I('')}}/></label>
 <p className="my-3 text-sm">Optional. “Match with AI” sends only this preference to Google Gemini. Leave out personal details.</p>
 <button type="button" onClick={match} disabled={!request.trim()} className="rounded-full bg-[#124e41] px-5 py-3 text-white disabled:opacity-60">{busy?'Matching…':'Match with AI'}</button>
 <p role="status" className="mt-2 text-sm">{info}</p>
 <div className="my-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
 <label>Monthly limit (£)<input className={field} type="number" min="1" value={budget} onChange={e=>{B(e.target.value);reset()}}/></label>
 <label>Minimum bedrooms<select className={field} value={beds} onChange={e=>{D(e.target.value);reset()}}>{[1,2,3].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Neighbourhood<select className={field} value={area} onChange={e=>{A(e.target.value);reset()}}>{['Any area','Riverside','Old Town'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Feature<select className={field} value={feature} onChange={e=>{F(e.target.value);reset()}}>{['Any feature','Home office','Station nearby','Outdoor space'].map(x=><option key={x}>{x}</option>)}</select></label>
 </div>
 <div className="grid gap-3 sm:grid-cols-2">{matches.map(h=><button key={h.name} aria-pressed={h===home} onClick={()=>{S(h.name);N('')}} className="rounded-2xl border-2 border-transparent bg-white p-5 text-left aria-pressed:border-emerald-700">
 <span className="block text-xs uppercase tracking-widest">{h.area} · {h.beds} bed</span><strong className="my-2 block text-xl">{h.name} · £{h.rent}/mo</strong>{h.features.join(' · ')}
 <span className="mt-3 block font-bold text-emerald-800">{h===home?'Selected ✓':'Choose a viewing →'}</span></button>)}</div>
 {!matches.length&&<p role="status">No sample homes match. Try a higher budget or fewer filters.</p>}
 {home&&<form key={home.name} className="mt-5 rounded-2xl bg-[#143e36] p-5 text-white" onChange={()=>N('')} onSubmit={e=>{
 e.preventDefault()
 const data=new FormData(e.currentTarget)
 N([data.get('contact'),home.name,home.area,home.beds+' bed','£'+home.rent+'/mo','Budget £'+budget+'/mo',feature,data.get('slot')].join(' · '))
 }}>
 <h3 className="text-xl font-bold">Viewing request · {home.name}</h3>
 <div className="my-4 grid gap-3 sm:grid-cols-2">
 <label>Sample lead<select className={field} name="contact"><option>Sam · sam@example.com</option><option>Alex · alex@example.com</option></select></label>
 <label>Sample slot (UK time)<select className={field} name="slot"><option>Tuesday 10 am</option><option>Thursday 2 pm</option><option>Saturday 11 am</option></select></label></div>
 <button className="rounded-full bg-amber-200 px-4 py-3 font-bold text-black">Preview viewing request</button>
 {note&&<div role="status" className="mt-4 break-words"><b>Agent preview · unsent</b><p>{note}</p><p>Awaiting agent approval in this simulation. No slot reserved.</p></div>}
 </form>}
 </fieldset>
 <a className="mt-6 inline-block font-bold underline" href="/services#enquiry">Discuss a version for your agency →</a>
 </section>
}
