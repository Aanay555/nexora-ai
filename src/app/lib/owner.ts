const fingerprint='f9010ca3ae04fbdb16786c081343470eb5f9e2f6d35f11c327ce2f72f600870e'
import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import type {NextRequest} from 'next/server'
function digest(text:string){return createHash('sha256').update(text).digest()}
export function accepts(key:string){
 const known=process.env.NEXORA_OWNER_PASSWORD
 return timingSafeEqual(digest(key),known?digest(known):Buffer.from(fingerprint,'hex'))
}
export function sign(expiry:string){
 const secret=process.env.NEXORA_SESSION_SECRET||process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.META_PAGE_ACCESS_TOKEN
 if(!secret)return ''
 return createHmac('sha256',secret).update('nexora.owner.v1.'+expiry+'.'+(process.env.NEXORA_OWNER_PASSWORD||fingerprint)).digest('base64url')
}
export function owner(req:NextRequest){
 const [expiry,mac]=(req.cookies.get('nx_owner')?.value||'').split('.')
 if(!mac||!Number.isSafeInteger(Number(expiry))||Number(expiry)<=Date.now())return false
 const expected=sign(expiry)
 return !!expected&&timingSafeEqual(digest(mac),digest(expected))
}
