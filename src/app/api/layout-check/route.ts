import { NextRequest } from 'next/server'
import { owner } from '../../lib/owner'
export function GET(req:NextRequest){
 if(!owner(req))return new Response(null,{status:404})
 return new Response('<!doctype html><title>Workspace layout checks</title><style>body{display:flex;gap:12px;background:#132322;color:white;font:16px sans-serif}iframe{border:none}</style>'+[360,390].map(w=>'<section><p>'+w+' px</p><iframe inert title="Preview '+w+'" width="'+w+'" height="1800" src="/?dashboard=1"></iframe></section>').join(''),{headers:{'Cache-Control':'private, no-store','Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-src 'self'; frame-ancestors 'none'"}})
}