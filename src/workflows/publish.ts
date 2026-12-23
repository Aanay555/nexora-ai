import {sleep} from 'workflow'
export async function dispatch(data:Record<string,unknown>,due:number){
 'use workflow'
 await sleep(new Date(due))
 return sendOnce(data,due)
}
async function sendOnce(data:Record<string,unknown>,due:number){
 'use step'
 if(Date.now()-due>15*60000)return {success:false,error:'Missed window. Not sent.'}
 if(data.probe===true)return {success:true,receipt:'Server timer completed. No post sent.'}
 const {NextRequest}=await import('next/server')
 if(!['IMAGE','REEL'].includes(String(data.mediaType))||typeof data.adCopy!=='string'||!data.adCopy.trim())return {success:false,error:'Invalid scheduled post.'}
 const {publishMeta}=await import('../app/lib/publish-meta')
 const site='https://nexora-ai-lemon-gamma.vercel.app'
 const response=await publishMeta(new NextRequest(site+'/api/meta/publish',{method:'POST',headers:{host:new URL(site).host,'Content-Type':'application/json'},body:JSON.stringify(data)}))
 return await response.json()
}
sendOnce.maxRetries=0
