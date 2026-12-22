const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
function compile(path,fetch){
const exports={}
const js=ts.transpile(fs.readFileSync(path,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022})
const mockRequire=id=>id==='@/app/lib/owner'?{owner:()=>true}:require(id)\nFunction('exports','require','fetch','setTimeout','process',js)(exports,mockRequire,fetch,cb=>cb(),{env:{META_PAGE_ID:'demo',META_PAGE_ACCESS_TOKEN:'demo',IG_USER_ID:'demo',NEXT_PUBLIC_SITE_URL:'https://example.test'}})
return exports
}
const {evaluate,applyPolicy}=compile('src/app/lib/sales-policy.ts')
for(const cap of [0,10,25,100])assert.equal(evaluate('demo',cap).passedCount,6)
assert.equal(applyPolicy('Please give me 50% off',10,{reply:'ok',action_tool:'none',guardrail_triggered:false}).action_tool,'escalate_to_human')
async function run(mediaType,fb,ig,expected){
const seq=mediaType==='IMAGE'?[new Response('image',{headers:{'content-type':'image/png'}}),fb,{id:'container'},ig]:[fb,{id:'container'},{status_code:'FINISHED'},ig]
const {POST}=compile('src/app/api/meta/publish/route.tsx',async()=>{const r=seq.shift();return r instanceof Response?r:Response.json(r)})
const r=await POST(new (require('next/server').NextRequest)('https://example.test',{method:'POST',headers:{origin:'https://example.test','content-type':'application/json'},body:JSON.stringify({mediaType,videoUrl:'https://cdn.example.test/reel.mp4'})}))
const data=await r.json()
assert.equal(!!data.success,expected,JSON.stringify(data))
if(expected){assert.match(data.fbStatus,/abc/);assert.match(data.igStatus,/xyz/)}
}
;(async()=>{for(const kind of ['IMAGE','REEL']){
await run(kind,{id:'abc'},{id:'xyz'},true)
await run(kind,{},{id:'xyz'},false)
await run(kind,{id:'abc'},{},false)
await run(kind,{id:'abc'},{error:{message:'denied'}},false)
}console.log('Policy tests and 8 mocked Meta checks passed')})()
