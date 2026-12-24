'use client'
import {useState} from 'react'
import {answer} from './guide'

export default function Support(){
 const [draft,setDraft]=useState('')
 const [question,setQuestion]=useState('How long does shipping take?')
 const result=answer(question)
 function ask(q:string){if(q.trim()){setQuestion(q.trim());setDraft('')}}
 return <section id="demo" className="scroll-mt-6 rounded-3xl bg-[#eff6ee] p-5 text-[#102d29] sm:p-9">
 <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">Customer support agent</h2><span className="rounded-full bg-[#d4e9db] px-3 py-1 text-xs font-bold">Interactive demo</span></div>
 <p className="mt-3 text-sm">Try a question for a fictional shop. This demo matches your words to sample policies in your browser. Use made-up details only.</p>
 <div className="my-5 flex flex-wrap gap-2">{['How long does shipping take?','Can I return an unused item?','I was charged twice','I need a bulk quote'].map(q=><button key={q} onClick={()=>ask(q)} className="cursor-pointer rounded-full border border-[#25604e]/30 px-3 py-2 text-sm hover:bg-white" aria-pressed={question===q}>{q}</button>)}</div>
 <div aria-live="polite" className="space-y-4 rounded-2xl bg-white p-4 sm:p-6">
 <p className="ml-auto w-fit max-w-[92%] rounded-2xl rounded-br-sm bg-[#104c41] px-4 py-3 text-white [overflow-wrap:anywhere]">{question}</p>
 <div className="max-w-lg"><strong className="text-xs tracking-widest text-[#216052]">SHOP ASSISTANT</strong><p className="mt-2 leading-relaxed">{result.reply}</p></div>
 {result.handoff?<aside className="rounded-xl bg-amber-100 p-4 text-sm [overflow-wrap:anywhere]"><b>Review note · simulation only</b><p>Customer asked “{question}”</p>Check the details before replying. Nothing has been sent.</aside>:<p className="text-xs font-semibold text-[#326052]">Source · Sample shop guide / {result.name}</p>}
 </div>
 <form onSubmit={e=>{e.preventDefault();ask(draft)}} className="mt-4 flex gap-2"><input aria-label="Ask the shop" placeholder="Ask your own question" maxLength={240} value={draft} onChange={e=>setDraft(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-emerald-900/30 bg-white p-3 text-[#102d29]"/><button disabled={!draft.trim()} className="rounded-xl bg-[#103f37] px-5 font-bold text-white disabled:opacity-60">Ask</button></form>
 </section>
}
