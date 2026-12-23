import {NextRequest, NextResponse} from 'next/server'
import {createCipheriv, createDecipheriv, randomBytes, createHmac} from 'node:crypto'
import {owner} from '../../../lib/owner'

const path = '/api/integrations/linkedin'
const options = {httpOnly:true, secure:true, sameSite:'lax' as const, path}
const reply = (data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
type Session = {token:string, sub:string, name:string, expires:number}

function seal(key:Buffer, session:Session){
  const iv=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',key,iv)
  const body=Buffer.concat([cipher.update(JSON.stringify(session),'utf8'),cipher.final()])
  return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url')
}
function read(key:Buffer,value:string){
  try{
    const raw=Buffer.from(value,'base64url')
    const cipher=createDecipheriv('aes-256-gcm',key,raw.subarray(0,12))
    cipher.setAuthTag(raw.subarray(12,28))
    const session:Session=JSON.parse(Buffer.concat([cipher.update(raw.subarray(28)),cipher.final()]).toString())
    if(session.expires>Date.now())return session
  }catch{ return undefined }
}

async function handle(req:NextRequest){
  if(!owner(req))return reply({error:'Sign in as owner.'},401)
  const post=req.method==='POST'
  const {origin,searchParams:q}=req.nextUrl
  if(post && (req.headers.get('origin')!==origin || req.headers.get('content-type')!=='application/json'))return reply({error:'Invalid request.'},403)
  const id=process.env.LINKEDIN_CLIENT_ID?.trim()
  const secret=process.env.LINKEDIN_CLIENT_SECRET?.trim()
  const redirect=process.env.LINKEDIN_REDIRECT_URI?.trim()
  if(!id||!secret||redirect!==origin+path||!origin.startsWith('https://')){
    return reply({error:'Configure LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET and LINKEDIN_REDIRECT_URI. Register '+origin+path+' for this deployment.'},503)
  }
  const key=createHmac('sha256',secret).update('linkedin-session:'+req.cookies.get('nx_owner')?.value).digest()
  const session=read(key,req.cookies.get('nx_li')?.value||'')
  const fetchOptions={cache:'no-store' as const,redirect:'error' as const,signal:AbortSignal.timeout(15000)}
  try{
    if(!post){
      if(q.has('error'))return reply({error:'Authorization cancelled. Return to the dashboard.'},400)
      if(!q.has('code'))return reply({name:session?.name||null})
      const state=req.cookies.get('nx_li_state')?.value
      if(!state||state!==q.get('state'))return reply({error:'Connection expired. Please reconnect.'},403)
      const exchange=await fetch('https://www.linkedin.com/oauth/v2/accessToken',{
        ...fetchOptions,method:'POST',body:new URLSearchParams({grant_type:'authorization_code',client_id:id,client_secret:secret,redirect_uri:redirect,code:q.get('code')!})
      })
      if(!exchange.ok)throw Error()
      const {access_token:token,expires_in}=await exchange.json()
      if(typeof token!=='string'||!token||!Number.isFinite(expires_in)||expires_in<=0)throw Error()
      const profile=await fetch('https://api.linkedin.com/v2/userinfo',{...fetchOptions,headers:{Authorization:'Bearer '+token}})
      if(!profile.ok)throw Error()
      const {sub,name}=await profile.json()
      if(typeof sub!=='string'||!sub||typeof name!=='string'||!name)throw Error()
      const maxAge=Math.min(86400,expires_in)
      const value=seal(key,{token,sub,name,expires:Date.now()+maxAge*1000})
      if(value.length>3800)throw Error()
      const res=NextResponse.redirect(origin+'/',{status:303,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
      res.cookies.set('nx_li_state','',{...options,maxAge:0})
      res.cookies.set('nx_li',value,{...options,maxAge})
      return res
    }
    const body=await req.json().catch(()=>null)
    if(body?.action==='connect'){
      const state=randomBytes(32).toString('hex')
      const params=new URLSearchParams({response_type:'code',client_id:id,redirect_uri:redirect,state,scope:'openid profile w_member_social'})
      const res=reply({url:'https://www.linkedin.com/oauth/v2/authorization?'+params})
      res.cookies.set('nx_li_state',state,{...options,maxAge:600})
      return res
    }
    if(body?.action==='disconnect'){
      const res=reply({name:null})
      for(const name of ['nx_li','nx_li_state'])res.cookies.set(name,'',{...options,maxAge:0})
      return res
    }
    if(!session||body?.name!==session.name)return reply({error:'Check the connected profile again.'},409)
    const text=typeof body.text==='string'?body.text.trim():''
    if(body.action!=='publish'||body.confirmed!==true||!text||text.length>3000)return reply({error:'Review and confirm a valid text post.'},400)
    const result=await fetch('https://api.linkedin.com/v2/ugcPosts',{
      ...fetchOptions,method:'POST',headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json','X-Restli-Protocol-Version':'2.0.0'},
      body:JSON.stringify({author:'urn:li:person:'+session.sub,lifecycleState:'PUBLISHED',
        specificContent:{'com.linkedin.ugc.ShareContent':{shareCommentary:{text},shareMediaCategory:'NONE'}},
        visibility:{'com.linkedin.ugc.MemberNetworkVisibility':'PUBLIC'}})
    })
    if(result.status!==201)return reply({error:'LinkedIn did not confirm publication. Check your profile before retrying.'},502)
    return reply({published:true})
  }catch{
    return reply({error:'LinkedIn request failed. Check your profile before retrying.'},502)
  }
}
export async function GET(req:NextRequest){return handle(req)}
export async function POST(req:NextRequest){return handle(req)}
