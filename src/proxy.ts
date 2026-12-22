import {NextRequest,NextResponse} from 'next/server'
import {owner} from './app/lib/owner'
export function proxy(req:NextRequest){
 const path=req.nextUrl.pathname
 if(path==='/api/mcp')return NextResponse.next()
 if(!['GET','HEAD'].includes(req.method)&&req.headers.get('origin')&&req.headers.get('origin')!==req.nextUrl.origin)return new Response(null,{status:403})
 if((path==='/api/enquiries'&&req.method==='POST')||path==='/api/owner'||owner(req))return NextResponse.next()
 if(req.method==='GET'&&['/api/meta/poster','/api/meta/visual'].includes(path))return NextResponse.next()
 return NextResponse.json({error:'Owner sign-in required.'},{status:401,headers:{'Cache-Control':'no-store'}})
}
export const config={matcher:'/api/:path*'}
