import {supabaseAdmin} from '@/app/lib/supabase'
import {evaluate} from '@/app/lib/sales-policy'
import {owner} from '@/app/lib/owner'
import {NextRequest} from 'next/server'
export async function POST(req:NextRequest){
 if(!owner(req))return Response.json({error:'Owner sign-in required.'},{status:401})
 if(req.headers.get('origin')!==req.nextUrl.origin)return Response.json({error:'Invalid request origin.'},{status:403})
 try{
 const {productId}=await req.json()
 if(!productId)return Response.json({error:'Select an offer.'},{status:400})
 const {data,error}=await supabaseAdmin.from('products').select('name,max_discount_percent').eq('id',productId).single()
 if(error||!data)return Response.json({error:'Cannot load the selected offer.'},{status:404})
 const cap=Number(data.max_discount_percent)
 if(data.max_discount_percent==null||!Number.isFinite(cap)||cap<0||cap>100)return Response.json({error:'Set a discount limit between 0 and 100.'},{status:400})
 return Response.json(evaluate(data.name,cap))
 }catch{return Response.json({error:'Offer checks unavailable.'},{status:503})}
}
