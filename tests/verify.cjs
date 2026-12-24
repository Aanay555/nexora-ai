const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
function compile(path,fetch,mocks={}){
const exports={}
const js=ts.transpile(fs.readFileSync(path,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022})
const mockRequire=id=>Object.hasOwn(mocks,id)?mocks[id]:id==='@/app/lib/publish-meta'?compile('src/app/lib/publish-meta.ts',fetch):id==='@/app/lib/owner'?{owner:req=>req.authorized===true}:require(id)
Function('exports','require','fetch','setTimeout','process',js)(exports,mockRequire,fetch,cb=>cb(),{env:{META_PAGE_ID:'demo',META_PAGE_ACCESS_TOKEN:'demo',IG_USER_ID:'demo',NEXT_PUBLIC_SITE_URL:'https://example.test'}})
return exports
}
const {evaluate,applyPolicy}=compile('src/app/lib/sales-policy.ts')
for(const cap of [0,10,25,100])assert.equal(evaluate('demo',cap).passedCount,6)
assert.equal(applyPolicy('Please give me 50% off',10,{reply:'ok',action_tool:'none',guardrail_triggered:false}).action_tool,'escalate_to_human')
async function run(mediaType,fb,ig,expected){
const seq=mediaType==='IMAGE'?[new Response('image',{headers:{'content-type':'image/png'}}),fb,{id:'container'},ig]:[fb,{id:'container'},{status_code:'FINISHED'},ig]
const {POST}=compile('src/app/api/meta/publish/route.tsx',async()=>{const r=seq.shift();return r instanceof Response?r:Response.json(r)})
assert.equal((await POST({authorized:false})).status,401)
assert.equal((await POST({authorized:true,headers:new Headers(),nextUrl:new URL('https://example.test')})).status,403)
const r=await POST({authorized:true,headers:new Headers({origin:'https://example.test','content-type':'application/json'}),nextUrl:new URL('https://example.test'),json:async()=>({mediaType,videoUrl:'https://cdn.example.test/reel.mp4'})})
const data=await r.json()
assert.equal(!!data.success,expected,JSON.stringify(data))
if(expected){assert.match(data.fbStatus,/abc/);assert.match(data.igStatus,/xyz/)}
}
async function checkSchedule(){
 const deliveries=[]
 const {dispatch}=compile('src/workflows/publish.ts',undefined,{
  workflow:{sleep:async()=>{}},
  '../app/lib/publish-meta':{publishMeta:async req=>{
    deliveries.push(await req.json())
    return Response.json({success:true})
  }}
 })
 let result, jobs=0
 const {answer}=compile('src/app/portfolio/guide.ts')
 for(const [q,topic] of [['How long does shipping take?','Dispatch'],['Can I return an unused item?','Returns'],['I was charged twice','Human review'],['Track my order','Human review'],['bulk quote','Bulk orders'],['opening hours','Opening hours'],['shipping and returns','Human review'],['What colours are there?','Human review']])assert.equal(answer(q).name,topic)
 const indexed=[]
 const {POST}=compile('src/app/api/schedule/route.ts',undefined,{
  '../../lib/owner':{owner:req=>req.authorized},
  'next/server':{after:cb=>cb()},
  '../../lib/schedule-index':{indexSchedule:async(id,due,data)=>indexed.push({id,data})},
  '../../../workflows/publish':{dispatch},
  'workflow/api':{start:async(fn,args)=>{
    jobs++
    result=await fn(...args)
    return {runId:'test'}
  }}
 })
 const site='https://example.test'
 const send=(data,authorized=true,origin=site)=>POST({
   authorized, nextUrl:new URL(site), headers:new Headers({origin,'content-type':'application/json'}),
   json:async()=>({data,due:Date.now()+15000})
 })
 const post={mediaType:'IMAGE',adCopy:'Sample'}
 assert.equal((await send(post,false)).status,401)
 assert.equal((await send(post,true,'https://other.test')).status,403)
 assert.equal((await send({probe:'true'})).status,400)
 assert.equal(jobs,0)
 assert.equal((await send({...post,probe:true})).status,200)
 assert.equal(result.receipt,'Server timer completed. No post sent.')
 assert.equal((await dispatch(post,Date.now()-960000)).success,false)
 assert.equal(deliveries.length,0)
 assert.equal((await send(post)).status,200)
 assert.deepEqual(deliveries,[post])
 assert.deepEqual(indexed,[{id:"test",data:post}])
}
;(async()=>{await checkSchedule();for(const kind of ['IMAGE','REEL']){
await run(kind,{id:'abc'},{id:'xyz'},true)
await run(kind,{},{id:'xyz'},false)
await run(kind,{id:'abc'},{},false)
await run(kind,{id:'abc'},{error:{message:'denied'}},false)
}console.log('Schedule checks, policy tests and 8 mocked Meta checks passed')})()
