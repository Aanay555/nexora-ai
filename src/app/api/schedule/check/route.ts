import {NextRequest} from 'next/server'
import {owner} from '../../../lib/owner'
import {verifyStorage} from '../../../lib/schedule-index'
export async function POST(req:NextRequest){
 if(!owner(req))return new Response(null,{status:401})
 if(req.headers.get('origin')!==req.nextUrl.origin)return new Response(null,{status:403})
 try{return Response.json({message:await verifyStorage()},{headers:{'Cache-Control':'no-store'}})}
 catch{return new Response(null,{status:503})}
}
