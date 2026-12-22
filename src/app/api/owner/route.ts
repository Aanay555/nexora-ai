import {NextRequest,NextResponse} from 'next/server'
import {accepts,sign,owner} from '../../lib/owner'
export function GET(req:NextRequest){return NextResponse.json({owner:owner(req)},{headers:{'Cache-Control':'no-store'}})}
export async function POST(req:NextRequest){
 if(!req.headers.get('content-type')?.startsWith('application/json'))return new Response(null,{status:415})
 const body=await req.json()
 const res=NextResponse.json({ok:true})
 if(body.logout){res.cookies.delete('nx_owner');return res}
 if(typeof body.key!=='string'||!accepts(body.key.trim()))return new Response(null,{status:401})
 const expires=String(Date.now()+12*3600000),mac=sign(expires)
 if(!mac)return new Response(null,{status:503})
 res.cookies.set('nx_owner',expires+'.'+mac,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:43200})
 return res
}
