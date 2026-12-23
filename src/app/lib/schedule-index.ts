import {supabaseAdmin} from './supabase'
const bucket='nexora-schedule-index-v1'
const labels={workflow:'AI FDE · workflow',integration:'AI FDE · integration',image:'Image post',reel:'Reel'}
async function privateStore(create:boolean){
 if(!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())throw Error('Private storage unavailable')
 const storage=supabaseAdmin.storage
 let result=await storage.getBucket(bucket)
 if(!result.data&&create){
  await storage.createBucket(bucket,{public:false,fileSizeLimit:1024})
  result=await storage.getBucket(bucket)
 }
 if(result.error||result.data?.public!==false)throw Error('Private storage unavailable')
 return storage.from(bucket)
}
export async function indexSchedule(id:string,due:number,data:{fdeAsset?:string;mediaType?:string}){
 if(!/^[a-zA-Z0-9_-]{1,180}$/.test(id))throw Error('Invalid ID')
 const kind=data.fdeAsset==='ai-fde-workflow'?'workflow':data.fdeAsset==='ai-fde-integration'?'integration':data.mediaType==='REEL'?'reel':'image'
 const storage=await privateStore(true)
 const result=await storage.upload(due+'-'+kind+'-'+id+'.json','{}',{contentType:'application/json',upsert:false})
 if(result.error)throw Error('Index unavailable')
}
export async function schedules(){
 const storage=await privateStore(true)
 const result=await storage.list('',{limit:100,sortBy:{column:'created_at',order:'desc'}})
 if(result.error)throw Error('Index unavailable')
 return result.data.flatMap(item=>{
  const m=/^(\d{13})-(workflow|integration|image|reel)-([a-zA-Z0-9_-]{1,180})\.json$/.exec(item.name)
  return m?[{runId:m[3],due:Number(m[1]),name:labels[m[2] as keyof typeof labels],status:'Submitted · refresh for current status'}]:[]
 })
}
export async function verifyStorage(){
 const storage=await privateStore(true)
 const id=crypto.randomUUID()
 const key='checks/'+id+'.json'
 const body=JSON.stringify({id})
 const written=await storage.upload(key,body,{contentType:'application/json',upsert:false})
 if(written.error)return 'Write failed. Check private storage access.'
 let result='Read failed.'
 try{
  const read=await storage.download(key)
  if(!read.error&&await read.data.text()===body){
   const list=await storage.list('checks',{search:id})
   result=list.data?.some(item=>item.name===id+'.json')?'Write, read and list verified.':'List unconfirmed.'
  }
 }catch{result='Read or list unavailable.'}
 const deleted=await storage.remove([key])
 return result+(deleted.error||!deleted.data?.length?' Test file cleanup unconfirmed.':' Test file removed.')
}
