export type ScheduledPost={runId:string;due:number;name:string;status:string;checked?:number}

export function readPosts(raw:string|null):ScheduledPost[]{
 const list=JSON.parse(raw||'[]')
 if(!Array.isArray(list))throw Error('Invalid history')
 return list.filter(j=>j&&typeof j.runId==='string'&&j.runId&&Number.isFinite(j.due)&&typeof j.name==='string'&&typeof j.status==='string')
}
export function canCancel(job:ScheduledPost,now:number){
 return job.due>now && /^(submitted|pending|running|queued|waiting|paused)\b/i.test(job.status)
}
export function receipt(job:{status:string;result?:{success?:boolean;fbStatus?:string;igStatus?:string;error?:string}}){
 const r=job.result
 if(!job.status||typeof job.status!=='string')throw Error('Missing status')
 if(job.status==='completed'){
  const confirmed=r?.success===true&&r.fbStatus&&r.igStatus&&!r.error
  return [confirmed?'Meta confirmed':'Check both profiles before retrying',r?.fbStatus,r?.igStatus,r?.error].filter(Boolean).join(' · ')
 }
 if(job.status==='cancelled'||job.status==='canceled')return 'Cancelled'
 if(job.status==='failed')return 'Failed · Check both profiles before retrying'
 return job.status
}

export function mergeSchedules(local:ScheduledPost[],remote:ScheduledPost[]){
 const ids=new Set(local.map(row=>row.runId))
 return [...local,...remote.filter(row=>!ids.has(row.runId))].sort((a,b)=>b.due-a.due)
}
