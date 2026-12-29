// Run locally with Node 22+ after npm ci. No client keys or credentials in arguments.
import {createClient} from '@supabase/supabase-js'
import {mkdir,writeFile,rename} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const expected = [
 ['nexora-private-enquiries',8192],
 ['nexora-private-proposals',32768],
 ['nexora-private-calendars',65536],
 ['nexora-private-seo-drafts',262144],
 ['nexora-schedule-index-v1',1024],
 ['nexora-reels',null]
]
const [action,ref,folder]=process.argv.slice(2)
const url=process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/,'')
const key=process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
if(!['init','check','backup'].includes(action)||!/^[a-z0-9]{20}$/.test(ref)||url!=='https://'+ref+'.supabase.co'||!key)
 throw Error('Check command, project reference, server key and HTTPS project URL.')
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
function checked({data,error}){if(error)throw Error(error.message);return data}
const fields={
 products:'id,name,category,price,stock_count,max_discount_percent,target_audience,pain_points,knowledge_base,guardrail_rules,brand_tone,created_at',
 campaigns:'id,product_id,platform,hook_angle,post_copy,status,created_at,products(name)',
 leads:'id,product_id,customer_name,intent_score,stage,chat_history,created_at,products(name)',
 agent_logs:'id,product_id,agent_name,user_message,ai_reasoning,tool_called,guardrail_triggered,tokens_used,latency_ms,created_at,products(name)'
}
for(const [table,columns] of Object.entries(fields)) checked(await db.from(table).select(columns).limit(0))
const buckets=checked(await db.storage.listBuckets())
if(action==='init'&&buckets.some(b=>!expected.some(([id])=>b.id===id)))throw Error('Unexpected buckets. Confirm this is a dedicated Nexora project.')
for(const [id,limit] of expected){
 const isPublic=id==='nexora-reels'
 if(action==='init'&&!buckets.some(b=>b.id===id)){
   checked(await db.storage.createBucket(id,{public:isPublic,...(limit?{fileSizeLimit:limit}:{})}))
 }
 const bucket=checked(await db.storage.getBucket(id))
 if(bucket.public!==isPublic || (limit&&Number(bucket.file_size_limit)!==limit))throw Error('Check bucket settings: '+id)
 console.log(id,isPublic?'public media':'private', 'OK')
}
if(action==='backup'){
 if(!folder)throw Error('Supply a new directory outside the repository.')
 const dest=resolve(folder)
 if(dest.startsWith(process.cwd()+'/')||dest===process.cwd()) throw Error('Store backups outside this repository.')
 await mkdir(dest,{mode:0o700})
 const manifest={ref,created:new Date().toISOString(),files:[],tables:{}}
 async function save(name,bytes){
   await writeFile(resolve(dest,name),bytes,{mode:0o600,flag:'wx'})
   return createHash('sha256').update(bytes).digest('hex')
 }
 for(const t of Object.keys(fields)){
   let offset=0, total
   do{
     const result=await db.from(t).select('*',{count:'exact'}).order('id').range(offset,offset+499)
     const rows=checked(result)
     if(total===undefined)total=result.count
     if(!Number.isInteger(total)||result.count!==total||(!rows.length&&offset<total))throw Error('Inconsistent export: '+t)
     const file=t+'-'+offset+'.json'
     ;(manifest.tables[t]??=[]).push({file,rows:rows.length,sha256:await save(file,JSON.stringify(rows))})
     offset+=rows.length
   }while(offset<total)
 }
 async function copy(id,prefix=''){
   const bucket=db.storage.from(id)
   for(let offset=0;;){
     const list=checked(await bucket.list(prefix,{limit:100,offset,sortBy:{column:'name',order:'asc'}}))
     if(!list.length)break
     for(const obj of list){
       const path=prefix?prefix+'/'+obj.name:obj.name
       if(obj.id==null){await copy(id,path);continue}
       const blob=checked(await bucket.download(path))
       const file='object-'+manifest.files.length
       manifest.files.push({id,path,file,type:blob.type,size:blob.size,sha256:await save(file,Buffer.from(await blob.arrayBuffer()))})
     }
     offset+=list.length
   }
 }
 for(const [id] of expected)await copy(id)
 await save('manifest.tmp',JSON.stringify(manifest,null,2))
 await rename(resolve(dest,'manifest.tmp'),resolve(dest,'manifest.json'))
 console.log('Export complete. Keep this directory private.')
}
