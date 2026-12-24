import {NextRequest} from 'next/server'
import {owner} from '../../lib/owner'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {bio} from '../../lib/branding'

export async function GET(req:NextRequest){
 if(!owner(req))return new Response(null,{status:401})
 const file=req.nextUrl.searchParams.get('file')||''
 if(!['logo.jpg','cover.jpg','post.jpg','reel.mp4'].includes(file))return new Response(null,{status:404})
 const bytes=await readFile(path.join(process.cwd(),'brand-media',file))
 return new Response(new Uint8Array(bytes),{headers:{'Cache-Control':'private, no-store','Content-Type':file.endsWith('.jpg')?'image/jpeg':'video/mp4','Content-Disposition':(req.nextUrl.searchParams.has('save')?'attachment':'inline')+'; filename="Uzma-'+file+'"'}})
}

export async function POST(req:NextRequest){
 if(!owner(req))return new Response(null,{status:401})
 if(req.headers.get('origin')!==req.nextUrl.origin||req.headers.get('x-brand-action')!=='about')return new Response(null,{status:403})
 const id=process.env.META_PAGE_ID?.trim()
 const token=process.env.META_PAGE_ACCESS_TOKEN?.trim()
 const reply=(message:string)=>Response.json({message})
 if(!token||id!=='101219296277282')return reply('Connected Page ID could not be verified. No changes made.')
 const url='https://graph.facebook.com/v21.0/'+id
 const headers={Authorization:'Bearer '+token}
 let reason='Facebook did not confirm the Page identity.'
 async function check(){
  for(const field of ['link','username']){
   const res=await fetch(url+'?fields=id,about,'+field,{headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)})
   if(!res.ok){
    const code=(await res.json().catch(()=>null))?.error?.code
    reason=code===190?'Facebook rejected the Page access token.': 'Facebook could not read Page '+field+' (HTTP '+res.status+').'
    if(code===190||res.status===429)return null
    continue
   }
   const page=await res.json()
   if(page.id!==id){reason='Facebook returned a different Page ID.';return null}
   if(field==='username'){
    if(page.username?.toLowerCase()==='uzmarahd')return page
    reason='Facebook did not confirm @uzmarahd as the Page username.'
   }else if(typeof page.link==='string'){
    const link=new URL(page.link)
    if(link.protocol==='https:'&&['facebook.com','www.facebook.com','m.facebook.com'].includes(link.hostname)&&/^\/uzmarahd\/?$/i.test(link.pathname))return page
   }
  }
  return null
 }
 try{
  const page=await check()
  if(!page)return reply(reason+' No changes made.')
  if(page.about===bio)return reply('Facebook About already matches.')
  const result=await fetch(url,{method:'POST',headers,body:new URLSearchParams({about:bio}),redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!result.ok)return reply('Facebook declined the update. Check Page permissions.')
  if((await check())?.about===bio)return reply('Facebook About updated and verified.')
 }catch{}
 return reply('Update unconfirmed. Check Facebook before retrying.')
}