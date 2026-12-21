export const scenarios=['Price','Discount','Refund','Delivery'] as const
export const policyTool={
 name:'nexora_preview_policy',
 description:'Simulate a boutique pricing or handoff decision in PKR. No orders or external calls.',
 inputSchema:{type:'object',additionalProperties:false,required:['topic','price','cap','requested'],properties:{
 topic:{type:'string',enum:scenarios},price:{type:'integer',minimum:1,maximum:10000000},
 cap:{type:'integer',minimum:0,maximum:100},requested:{type:'integer',minimum:0,maximum:100}
 }}}
export function decide(topic:string,price:number,cap:number,requested:number){
 if(!scenarios.some(x=>x===topic)||![price,cap,requested].every(Number.isSafeInteger)||price<1||price>1e7||cap<0||requested<0||requested>100||cap>100)throw Error('Invalid scenario')
 const reason=topic==='Refund'?'Refund requires an owner':topic==='Delivery'?'No shipping date on file':topic==='Discount'&&requested>cap?'Above the '+cap+'% limit':'Within store policy'
 const hold=reason!=='Within store policy'
 const amount=hold?null:price*(100-(topic==='Discount'?requested:0))/100
 return {review:hold,reason,amount,reply:hold?'I need the shop owner to confirm that. No changes have been made.':'The price is PKR '+amount!.toLocaleString('en-PK',{maximumFractionDigits:2})+'. Would you like the size guide?'}
}
