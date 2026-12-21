import {NextRequest,NextResponse} from 'next/server'
export function proxy(req:NextRequest){
 if(req.nextUrl.pathname==='/api/mcp')return NextResponse.next()
 const secret=process.env.NEXORA_OWNER_PASSWORD?.trim()
 if(!secret)return new NextResponse('Private workspace. Configure NEXORA_OWNER_PASSWORD to enable owner access.',{status:503})
 if(req.headers.get('authorization')!=='Basic '+Buffer.from('owner:'+secret).toString('base64'))
 return new NextResponse('Owner login required',{status:401,headers:{'WWW-Authenticate':'Basic realm="Nexora"'}})
 const origin=req.headers.get('origin')
 if(origin&&origin!==req.nextUrl.origin)return new NextResponse(null,{status:403})
 return NextResponse.next()
}
export const config={matcher:['/api/:path*','/workspace/:path*']}
