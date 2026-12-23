import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync('src/app/lib/cloud-check.ts','utf8')
const {probe,accounts}=await import('data:text/javascript,'+encodeURIComponent(stripTypeScriptTypes(source)))
let clock=0,id=0,queue=new Map(),store=new Map(),calls=[],out=[]
Date.now=()=>clock
globalThis.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
globalThis.setTimeout=(fn,delay)=>{queue.set(++id,{fn,time:clock+delay});return id}
globalThis.clearTimeout=k=>queue.delete(k)
async function run(fn,callback){
 clock=0;out=[];calls=[]
 globalThis.fetch=async(url,o)=>{let data=JSON.parse(o.body);calls.push(data);return callback(data)}
 let done=false
 const pending=fn(m=>out.push(m)).then(()=>done=true)
 while(!done){
  await new Promise(resolve=>setImmediate(resolve))
  if(done)break
  const [k,t]=[...queue.entries()].sort((a,b)=>a[1].time-b[1].time)[0]
  queue.delete(k);clock=t.time;t.fn()
  assert.ok(clock<=60000)
 }
 await pending
 assert.equal(queue.size,0)
 console.log(clock,out.at(-1))
 return out.at(-1)
}
const stuck=()=>new Promise(()=>{})
const start=()=>Response.json({runId:'abc'})
const pass=()=>Response.json({status:'completed',result:{success:true,receipt:'Server timer completed. No post sent.'}})
assert.match(await run(probe,stuck),/Start.*timed out/)
assert.match(await run(probe,()=>({ok:true,json:stuck})),/timed out/)
assert.match(await run(probe,()=>new Response(null,{status:401})),/Sign in/)
assert.match(await run(probe,d=>d.runId?stuck():start()),/unconfirmed/)
assert.equal(clock,60000)
assert.match(await run(probe,pass),/Cloud timer confirmed/)
assert.deepEqual(calls,[{runId:'abc'}])
assert.match(await run(probe,d=>d.runId?Response.json({status:'completed'}):start()),/receipt missing/)
assert.match(await run(probe,d=>d.runId?Response.json({status:'failed'}):start()),/failed/)
assert.match(await run(probe,d=>d.runId?(clock<15000?Response.json({status:'running'}):pass()):start()),/Cloud timer confirmed/)
assert.equal(clock,15000)
assert.deepEqual(calls[0],{data:{probe:true}})
assert.match(await run(accounts,stuck),/unavailable/)

const ui=readFileSync('src/app/ShopCampaign.tsx','utf8')
const component=ui.slice(ui.indexOf('export default function ShopCampaign'))
const actions=component.slice(component.indexOf('useEffect('),component.indexOf('return <section'))
let drafts={},notice=''
const restore=Function('useEffect','posts','setDrafts','setSaved','setNotice',stripTypeScriptTypes(actions)+';return edit')
function mount(){
 drafts={}
 return restore(f=>f(),[{slug:'ai-fde-workflow'}],v=>drafts=typeof v==='function'?v(drafts):v,m=>notice=m,()=>{})
}
const edit=mount()
edit('facebook-ai-fde-workflow','Revised')
edit('instagram-ai-fde-workflow','')
mount()
assert.equal(drafts['facebook-ai-fde-workflow'],'Revised')
assert.equal(drafts['instagram-ai-fde-workflow'],'')
assert.match(notice,/restored/)
console.log('Draft recovery passed')
