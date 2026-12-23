import {start,getRun} from 'workflow/api'
import {dispatch} from '../../../workflows/publish'
import {owner} from '../../lib/owner'
import {NextRequest,after} from 'next/server'
import {indexSchedule,schedules} from '../../lib/schedule-index'
export async function GET(req:NextRequest){
 if(!owner(req))return new Response(null,{status:401})
 try{return Response.json(await schedules(),{headers:{'Cache-Control':'private, no-store'}})}
 catch{return new Response(null,{status:503})}
}
export async function POST(req:NextRequest){
 if(!owner(req))return new Response(null,{status:401})
 if(req.headers.get('origin')!==req.nextUrl.origin)return new Response(null,{status:403})
 if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return new Response(null,{status:415})
 try{
 const {runId,cancel,due:requestedDue,data}=await req.json()
 const due=data?.probe===true?Date.now()+15000:requestedDue
 if(runId){
 const run=getRun(runId)
 if(cancel)await run.cancel()
 const status=await run.status
 return Response.json({status,result:status==='completed'?await run.returnValue:null})
 }
 if(!Number.isSafeInteger(due)||due<Date.now()+3000||due>Date.now()+30*86400000||(data?.probe!==true&&(!['IMAGE','REEL'].includes(data?.mediaType)||!data?.adCopy||data.mediaType==='REEL'&&!data.videoUrl?.startsWith('https://'))))return Response.json({error:'Invalid post or start time. Allow time for preparation.'},{status:400})
 const run=await start(dispatch,[data.probe===true?{probe:true}:data,due])
 if(data.probe!==true){
  try{
   after(async()=>{
    try{await indexSchedule(run.runId,due,data)}
    catch{console.warn('Schedule submitted but history index unavailable')}
   })
  }catch{console.warn('Schedule history task unavailable')}
 }
 return Response.json({runId:run.runId})
 }catch{return Response.json({error:'Cannot confirm cloud job. Check Vercel Workflows before retrying.'},{status:503})}
}
