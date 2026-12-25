// Local route integration. No external services or persistent records.
const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict')
const stores=new Map()
const storage={
 getBucket:async()=>({data:{public:false}}),
 from(name){
  if(!stores.has(name))stores.set(name,new Map())
  const files=stores.get(name)
  const write=async(k,v)=>{files.set(k,new Blob([v]));return {}}
  return {upload:write,update:write,list:async()=>({data:[...files.keys()].map(name=>({name}))}),
   download:async k=>({data:files.get(k)})}
 }
}
const draft={subject:'Review',summary:'Pilot',scope:'Inbox',deliverables:['Inbox'],assumptions:[],questions:[],timeline:'TBD',pricing:'TBD',next_step:'Review',email_body:'Please review.'}
const mocks={
 '../../lib/supabase':{supabaseAdmin:{storage}},
 '../../lib/owner':{owner:r=>r.authorized},
 '@google/genai':{Type:{},GoogleGenAI:class {models={generateContent:async()=>({text:JSON.stringify(draft)})}}}
}
function route(name){
 const result={}
 const js=ts.transpile(fs.readFileSync('src/app/api/'+name+'/route.ts','utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022})
 Function('exports','require','process',js)(result,id=>mocks[id]||require(id),{env:{SUPABASE_SERVICE_ROLE_KEY:'local',GEMINI_API_KEY:'local'}})
 return result
}
const inbox=route('enquiries'),proposals=route('proposals')
const req=(body,authorized=true)=>({authorized,nextUrl:new URL('https://example.test'),headers:new Headers({origin:'https://example.test','content-type':'application/json'}),json:async()=>body})
async function run(){
 const input={email:'qa@example.test',brief:'Check the private inbox workflow',utm_source:'Demo'}
 assert.equal((await inbox.POST(req(input,false))).status,200)
 assert.equal((await inbox.GET(req(null,false))).status,401)
 const files=[...stores.values()][0]
 files.set('broken.json',new Blob(['{']))
 files.set('missing.json',null)
 const res=await inbox.GET(req())
 assert.equal(res.headers.get('X-Unreadable-Enquiries'),'2')
 const rows=await res.json()
 assert.equal(rows.length,1)
 assert.equal(rows[0].utm_source,'demo')
 const response=await proposals.POST(req({...rows[0],service:'AI workflow automation'}))
 const payload=await response.json()
 assert.equal(response.status,200,JSON.stringify(payload))
 const {proposal}=payload
 assert.equal(proposal.email,input.email)
 assert.equal(proposal.brief,input.brief)
 const move=previous=>proposals.PATCH(req({id:proposal.id,previous,step:previous+1}))
 for(let n=0;n<5;n++)assert.equal((await move(n)).status,200)
 assert.equal((await move(0)).status,409)
 assert.equal((await proposals.GET(req()).then(r=>r.json())).drafts[0].deliveryStep,5)
 console.log('Partial inbox, proposal handoff, delivery steps and stale update checks passed')
}
run().catch(error=>{console.error(error);process.exitCode=1})
