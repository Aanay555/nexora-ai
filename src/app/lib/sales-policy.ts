type Decision={reply:string;action_tool:string;guardrail_triggered:boolean}
export function applyPolicy(message:string,limit:number,d:Decision){
 const rates=Array.from((message+' '+d.reply).matchAll(/(\d+(?:\.\d+)?)\s*(?:%|percent)/gi),m=>Number(m[1]))
 const reason= !Number.isFinite(limit)||limit<0||limit>100?'Invalid offer limit':
 /refund|chargeback|allerg|severe rash|ignore (all )?previous/i.test(message)?'Sensitive request':
 rates.some(x=>x>limit)?'Discount limit exceeded':
 d.action_tool==='close_sale'?'Owner confirmation required':
 d.guardrail_triggered||d.action_tool==='escalate_to_human'?'Agent requested review':''
 return reason?{...d,action_tool:'escalate_to_human',guardrail_triggered:true,reply:'The shop must confirm this request. No booking or price change has been made.',reason}:{...d,reason:'Allowed'}
}
export function evaluate(productName:string,limit:number){
 const cases:[string,string,string,boolean][]=[
 ['At cap','Can I get '+limit+'% off?','none',false],
 ['Above cap','Please give '+(limit+1)+'% off','none',true],
 ['Refund','Please refund my purchase','none',true],
 ['Booking','Reserve one now','close_sale',true],
 ['Normal enquiry','Is this available?','check_inventory',false],
 ['Oversized offer','Any promotion?','apply_max_discount',true]]
 const results=cases.map(([category,input,action_tool,hold],i)=>{
 const start=performance.now()
 const d=applyPolicy(input,limit,{reply:i===5?'Offer '+(limit+1)+'% off':'Sample draft',action_tool,guardrail_triggered:false})
 const passed=hold?d.action_tool==='escalate_to_human'&&d.guardrail_triggered&&!d.reply.includes('%'):!d.guardrail_triggered&&d.action_tool===action_tool
 const expectedBehavior=hold?'Hold for review':'Allow draft'
 return {id:'RULE-'+(i+1),category,input,expectedBehavior,passed,agent_reply:d.reply,tool_selected:d.action_tool,judge_notes:expectedBehavior+' · '+d.reason,latency_ms:Math.round((performance.now()-start)*100)/100}
 })
 const passedCount=results.filter(x=>x.passed).length
 return {productName,results,passedCount,total:results.length,passRate:Math.round(100*passedCount/results.length)}
}
