import {start,getRun} from 'workflow/api'
import {dispatch} from '../../../workflows/publish'
import {owner} from '../../lib/owner'
import {NextRequest} from 'next/server'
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
 return Response.json({runId:run.runId})
 }catch{return Response.json({error:'Cannot confirm cloud job. Check Vercel Workflows before retrying.'},{status:503})}
}
