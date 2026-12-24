const topics = [
 {name:'Dispatch', examples:['When will my order ship','How long does shipping take','delivery time','dispatch orders'], reply:'We dispatch in-stock orders within two working days. Delivery time depends on the destination.'},
 {name:'Returns',examples:['Can I return an unused item','what is your return policy','returns window','exchange a product'],reply:'You can request a return within 14 days of delivery for unused items. A team member reviews exchanges.'},
 {name:'Opening hours',examples:['when are you open','opening hours','do you work on weekends','support hours'],reply:'Our team is available Monday to Friday, 9 am to 5 pm UK time. You can leave a message outside those hours.'},
 {name:'Bulk orders',examples:['bulk order','wholesale prices','need a quote','quantity discount'],reply:'For a bulk quote, please tell us the product, quantity and destination country. Our team confirms pricing before you order.'}
]
function words(s:string){
 return new Set(s.toLowerCase().replace(/\breturns?\b/g,'return').replace(/\b(shipping|shipped|ship)\b/g,'dispatch').match(/[a-z]+/g)?.filter(w=>!['i','a','an','can','is','are','the','my','you','your','when','what','how','on','do','will','does','order','orders','to','for','need','me','it','we','please','item','product','of','with','and','in','take','long','time'].includes(w))||[])
}
export function needsReview(input:string){
 return /@|\d{6}|\b(card|bank|email|phone|credit|billing|fraud|human|agent|person|manager|refund|cancel\w*|damaged|broken|late|lost|missing|track\w*|address|payment|charged|password|complaint|urgent|where|ignore|guarantee\w*|today|tomorrow|wrong|faulty|status|overdue|change)\b/i.test(input)
}
export function approvedTopic(name:string){
 const topic=topics.find(t=>t.name===name)
 return topic?{name:topic.name,reply:topic.reply,handoff:false}:answer('human')
}
export function answer(input:string){
 const review={name:'Human review',reply:'I can’t confirm that from the shop guide. I’ve prepared a note for a team member to review.',handoff:true}
 if(needsReview(input))return review
 const query=words(input)
 const scores=topics.map(topic=>Math.max(...topic.examples.map(example=>{
  const sample=words(example)
  const hits=[...query].filter(w=>sample.has(w)).length
  return hits/Math.sqrt(Math.max(1,query.size*sample.size))
 })))
 const best=Math.max(...scores)
 if(best<0.48||scores.filter(s=>s>0).length!==1)return review
 const {name,reply}=topics[scores.indexOf(best)]
 return {name,reply,handoff:false}
}
