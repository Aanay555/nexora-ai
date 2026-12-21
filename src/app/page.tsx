'use client'
import {useState} from 'react'
import {ArrowUpRight,Layers,ShieldCheck,Workflow,Terminal,ArrowRight} from 'lucide-react'
import {decide,scenarios} from './lib/policy'
import './studio.css'
const presets=[['Price',0],['Discount',5],['Discount',20],['Refund',0],['Delivery',0]] as const
export default function Studio(){
 const [price,P]=useState('4200'),[cap,C]=useState('10'),[choice,S]=useState(2),[history,H]=useState<string[]>([]),[output,O]=useState('Run a sample tool call to verify this deployment.')
 const [topic,requested]=presets[choice]
 const valid=[price,cap].every(v=>/^\d+$/.test(v))&&+price>0&&+price<=1e7&&+cap<=100
 const result=valid?decide(topic,+price,+cap,requested):null
 const questions=['How much is this gown?','Could you do 5% off?','Can you give me 20% off?','Can I get a refund?','Will it arrive tomorrow?']
 async function test(){
 O('Checking MCP…')
 try{
 const res=await fetch('/api/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'nexora_preview_policy',arguments:{topic,price:+price,cap:+cap,requested}}})})
 const value=JSON.parse((await res.json()).result.content[0].text)
 O('MCP response • '+questions[choice]+' · '+value.reason+' — '+value.reply)
 }catch{O('No valid response. Check /api/mcp and try again.')}
 }
 return <div className="studio"><div className="wrap">
 <header><b><Layers/> Nexora <i>AI</i></b><nav><a href="#tools">MCP</a><a href="/workspace">Owner workspace <ArrowUpRight size={16}/></a></nav></header>
 <main><section><small>01 / RETAIL SALES AUTOMATION</small>
 <h1>Know when to sell.<br/><em>Know when<br/>to ask.</em></h1>
 <p>Let shoppers get a price without waiting. Keep refunds, exceptions and unverified promises with your team.</p>
 <a className="cta" href="#lab">Try the sales desk <ArrowRight size={18}/></a>
 <p className="note">Interactive policy simulation · No account or API key needed</p></section>
 <article id="lab"><div className="row"><b>Sales desk</b><small>● SANDBOX</small></div>
 <div className="item"><div className="swatch"/><div>Chocolate brown gown<br/><span>Boutique collection / Sample item</span></div></div>
 <div className="row"><label>Price · PKR<input type="number" min="1" max="10000000" value={price} onChange={e=>P(e.target.value)}/></label><label>Discount cap · %<input type="number" min="0" max="100" value={cap} onChange={e=>C(e.target.value)}/></label></div>
 <div className="chips">{['Price','5% off','20% off','Refund','Delivery'].map((v,i)=><button key={v} aria-pressed={choice===i} onClick={()=>S(i)}>{v}</button>)}</div>
 <div className="buyer">{questions[choice]}</div>
 <div aria-live="polite">{result?<><div className="bubble">{result.reply}</div><div className="reason"><ShieldCheck size={17}/>{result.reason}</div>
 <button className="action" onClick={()=>H(h=>[questions[choice]+' · PKR '+price+' / '+cap+'% cap → '+result.reason,...h].slice(0,20))}>{result.review?'Simulate handoff':'Log sample reply'} <ArrowRight size={16}/></button></>: 'Use a whole price from 1 to 10,000,000 and a cap of 0–100.'}</div>
 </article></main>
 <div className="panels"><article><b><Workflow/> Decision history</b><p>Session only · No customer messages sent</p>
 {history.length?<><button onClick={()=>H([])}>Clear session</button>{history.map((h,i)=><p key={i}>{h}</p>)}</>:<p>Choose a request and log the decision to compare policy outcomes here.</p>}</article>
 <article id="tools"><b><Terminal/> MCP playground</b><p>Use your current scenario to call the public pricing tool. It has no access to live orders.</p><a href="/api/mcp">/api/mcp ↗</a> <button disabled={!valid} onClick={test}>Run tool</button><p role="status">{output}</p></article></div>
 <footer><b>Build a pilot for your shop</b><p>Bring one product and ten buyer questions. We’ll test price limits and handoff rules together.</p><a href="https://github.com/Aanay555">Contact via GitHub ↗</a></footer>
 </div></div>
}
