type Report=(message:string)=>void
const pendingKey='nexora.probe.v2'
function remember(id:string){
 try{
  if(id)sessionStorage.setItem(pendingKey,JSON.stringify({id,time:Date.now()}))
  else sessionStorage.removeItem(pendingKey)
 }catch{}
}
export function pendingProbe():string{
 try{
  const item=JSON.parse(sessionStorage.getItem(pendingKey)||'null')
  if(typeof item?.id==='string' && item.id && Date.now()-item.time<600000)return item.id
 }catch{}
 return ''
}

async function request(path:string,body:object,ms:number){
 const controller=new AbortController()
 let timer:ReturnType<typeof setTimeout>|undefined
 const timeout=new Promise<never>((_,reject)=>{
  timer=setTimeout(()=>{reject(Error('Request timed out.'));controller.abort()},ms)
 })
 try{
  const response=await Promise.race([timeout,(async()=>{
   const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal,cache:'no-store'})
   if(res.status===401)throw Error('Sign in again.')
   if(res.status===403)throw Error('Site address rejected.')
   if(!res.ok)throw Error('HTTP '+res.status)
   return await res.json()
  })()])
  return response
 }finally{clearTimeout(timer)}
}

export async function accounts(report:Report){
 report('Checking account access…')
 try{
  const result=await request('/api/meta/status',{},12000)
  report('Facebook · '+result.facebook+'\nInstagram · '+result.instagram)
 }catch{report('Account check unavailable. Check your owner session.')}
}

export async function probe(report:Report){
 let runId=pendingProbe()
 const deadline=Date.now()+60000
 let last='No result yet.'
 try{
  if(!runId){
   report('Contacting the cloud scheduler…')
   const started=await request('/api/schedule',{data:{probe:true}},18000)
   if(typeof started?.runId!=='string'||!started.runId)throw Error('Missing timer ID.')
   runId=started.runId
   remember(runId)
  }
  report('Timer registered. Waiting for the server receipt…')
  for(let i=0;i<20;i++){
   const left=deadline-Date.now()
   if(left<=0)break
   await new Promise(resolve=>setTimeout(resolve,Math.min(left,3000)))
   const budget=deadline-Date.now()
   if(budget<=0)break
   try{
    const {status,result}=await request('/api/schedule',{runId},Math.min(budget,8000))
    if(status==='completed'){
     remember('')
     report(result?.success===true&&result.receipt==='Server timer completed. No post sent.'
      ?'Cloud timer confirmed. No post sent.':'Timer unconfirmed. Test receipt missing.')
     return
    }
    if(['failed','cancelled','canceled'].includes(status)){
     remember('')
     report('Timer unconfirmed. Workflow '+status+'.')
     return
    }
    last='Server has not finished.'
   }catch(error){
    const msg=error instanceof Error?error.message:''
    if(/^(Sign in|Site address|HTTP 4)/.test(msg))throw error
    last='Status check unavailable.'
   }
   report(last+' Checking again…')
  }
  report('Timer unconfirmed. '+last+' Check again to resume this run.')
 }catch(error){
  const msg=error instanceof Error?error.message:''
  report('Timer unconfirmed. '+(runId?'Status':'Start')+' · '+(/^(Sign in again\.|Site address rejected\.|HTTP \d{3}|Request timed out\.|Missing timer ID\.)$/.test(msg)?msg:'Connection error.'))
 }
}
