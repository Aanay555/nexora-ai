import {NextRequest} from 'next/server'
import {owner} from '../../../lib/owner'

export async function POST(req:NextRequest){
  if(!owner(req))return new Response(null,{status:401})
  if(req.headers.get('origin')!==req.nextUrl.origin)return new Response(null,{status:403})
  const token=process.env.META_PAGE_ACCESS_TOKEN?.trim()
  async function check(id:string|undefined){
    if(!token)return 'Missing page token'
    if(!id||!/^\d+$/.test(id))return 'Check account ID'
    try{
      const response=await fetch('https://graph.facebook.com/v21.0/'+id+'?fields=id',{
        method:'GET',headers:{Authorization:'Bearer '+token},cache:'no-store',
        redirect:'error',signal:AbortSignal.timeout(8000)
      })
      if(!response.ok)return 'Could not verify access. Check ID and token.'
      const result=await response.json()
      return result?.id===id?'Account ID verified':'Account ID mismatch'
    }catch{return 'No response. Try again later.'}
  }
  const [facebook,instagram]=await Promise.all([
    check(process.env.META_PAGE_ID?.trim()),check(process.env.IG_USER_ID?.trim())
  ])
  return Response.json({facebook,instagram},{headers:{'Cache-Control':'private, no-store'}})
}
