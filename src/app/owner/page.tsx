'use client'
import {useState} from 'react'
export default function Login(){
 const [error,set]=useState('')
 return <main className="mx-auto my-24 w-full max-w-md px-6"><form className="rounded-3xl bg-zinc-900 p-8 border border-amber-400/30 space-y-5" onSubmit={async e=>{
 e.preventDefault()
 const key=new FormData(e.currentTarget).get('key')
 set('Checking…')
 try{const r=await fetch('/api/owner',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key})})
 if(r.ok)location.replace('/?dashboard=1')
 else set(r.status===401?'Check your private owner code.':'Login unavailable. Check server configuration.')}catch{set('Network error. Try again.')}
 }}>
 <p className="text-amber-300 text-xs tracking-widest">NEXORA AI</p><h1 className="text-2xl font-bold">Owner sign-in</h1>
 <label className="block text-sm">Private owner code<input className="block w-full mt-2 bg-black p-3 rounded-xl" name="key" autoComplete="current-password" required type="password"/></label>
 <button className="w-full rounded-xl bg-amber-300 text-black p-3 font-bold">Open dashboard</button><p role="status">{error}</p>
 <a className="text-amber-200" href="/">Back to home</a></form></main>
}
