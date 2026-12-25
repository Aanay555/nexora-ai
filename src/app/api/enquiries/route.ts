import {NextRequest} from 'next/server'
import {supabaseAdmin} from '../../lib/supabase'
import {owner} from '../../lib/owner'
import {createHmac} from 'node:crypto'

const name='nexora-private-enquiries'
const fail=(status=503)=>Response.json({ok:false},{status})
function campaignTag(value:unknown){
 if(typeof value!=='string')return undefined
 const tag=value.trim().toLowerCase()
 return /^[a-z][a-z0-9_-]{0,63}$/.test(tag)?tag:undefined
}
async function inbox(){
 if(!process.env.SUPABASE_SERVICE_ROLE_KEY)throw Error()
 const storage=supabaseAdmin.storage
 let bucket=await storage.getBucket(name)
 if(!bucket.data){
  await storage.createBucket(name,{public:false,fileSizeLimit:8192})
  bucket=await storage.getBucket(name)
 }
 if(bucket.data?.public!==false)throw Error()
 return storage.from(name)
}
export async function POST(req:NextRequest){
 if(req.headers.get('origin')!==req.nextUrl.origin||!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>5000)return fail(400)
 try{
  const {email,brief,companyUrl,utm_source,utm_campaign,utm_medium}=await req.json()
  if(companyUrl||typeof email!=='string'||email.length>200||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||typeof brief!=='string'||brief.trim().length<10||brief.length>800)return fail(400)
  const box=await inbox()
  const source=req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')||email
  const id=createHmac('sha256',process.env.SUPABASE_SERVICE_ROLE_KEY!).update('lead:'+source+':'+Math.floor(Date.now()/60000)).digest('hex')
  const {error}=await box.upload(id+'.json',Buffer.from(JSON.stringify({email,brief,date:new Date().toISOString(),utm_source:campaignTag(utm_source),utm_campaign:campaignTag(utm_campaign),utm_medium:campaignTag(utm_medium)})),{contentType:'application/json',upsert:false})
  if(error)return fail(error.message.includes('exists')?429:503)
  return Response.json({ok:true})
 }catch{return fail()}
}
export async function GET(req:NextRequest){
 if(!owner(req))return fail(401)
 try{
  const box=await inbox()
  const {data,error}=await box.list('',{limit:30,sortBy:{column:'created_at',order:'desc'}})
  if(error)return fail()
  const rows=await Promise.all(data.map(async f=>{
   try{
    const {data,error}=await box.download(f.name)
    if(error||!data)return null
    const row=JSON.parse(await data.text())
    if(typeof row?.email!=='string'||typeof row.brief!=='string'||typeof row.date!=='string')return null
    return {email:row.email,brief:row.brief,date:row.date,id:f.name,
      utm_source:campaignTag(row.utm_source),utm_campaign:campaignTag(row.utm_campaign),utm_medium:campaignTag(row.utm_medium)}
   }catch{return null}
  }))
  const readable=rows.filter(row=>row!==null)
  return Response.json(readable,{headers:{
   'Cache-Control':'private,no-store',
   'X-Unreadable-Enquiries':String(rows.length-readable.length)
  }})
 }catch{return fail()}
}
export async function DELETE(req:NextRequest){
 if(!owner(req))return fail(401)
 const id=req.nextUrl.searchParams.get('id')||''
 if(!/^[a-f0-9]{64}\.json$/.test(id))return fail(400)
 const {error}=await (await inbox()).remove([id])
 return error?fail():Response.json({ok:true})
}
