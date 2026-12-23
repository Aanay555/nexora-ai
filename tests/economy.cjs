const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
const js=ts.transpile(fs.readFileSync('src/app/api/agents/marketing/route.ts','utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022})
const api={},rows=[],calls=[]
let throttle=false
const fake=()=>({from(table){
const client={select(){return this},eq(){return this},gte(){return this},order(){return this},limit(){return {data:rows.slice(-30)}},single(){return {data:{id:'p',name:'Test',brand_tone:'warm ||MEDIA:{"imageUrl":"demo.jpg"}||'}}},insert(data){
if(table==='campaigns')rows.push(...data)
return {select:()=>({data})}
}}
return client}})
const ai=async(url,config)=>{
const body=JSON.parse(config.body)
calls.push(body)
if(throttle)return new Response('',{status:429})
const v={ad_copy:'ad',hook_angle:'hook',visual_or_video_script:'script',audience_targeting:'audience',cta_button:'CTA'}
return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({variations:[v,v,v]})}]}}],usageMetadata:{totalTokenCount:75}})
}
Function('exports','require','fetch','process',js)(api,id=>id==='@supabase/supabase-js'?{createClient:fake}:id==='../../../lib/owner'?{owner:()=>true}:require(id),ai,{env:{GEMINI_API_KEY:'fake'}})
async function run(body={}){return api.POST({headers:new Headers({origin:'https://example.test','content-type':'application/json'}),nextUrl:new URL('https://example.test'),json:async()=>({productId:'p',...body})})}
;(async()=>{
assert.equal((await (await run()).json()).campaigns.length,1)
assert.ok(!JSON.stringify(calls).includes('demo.jpg'))
assert.equal((await (await run()).json()).telemetry.tokens_used,0)
assert.equal(calls.length,1)
assert.equal((await (await run({count:3})).json()).campaigns.length,3)
assert.equal(calls.length,2)
assert.ok(calls[0].generationConfig.maxOutputTokens<calls[1].generationConfig.maxOutputTokens)
throttle=true
assert.equal((await run({fresh:true})).status,429)
assert.equal(calls.length,3)
console.log('Economy, reuse, three variants and quota checks passed')
})()
