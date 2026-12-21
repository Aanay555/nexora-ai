import assert from 'node:assert/strict'
const base='http://127.0.0.1:3100'
const send=(method,params={},id=1)=>fetch(base+'/api/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id,method,params})})
const rpc=async(...args)=>(await send(...args)).json()
assert.equal((await rpc('initialize',{protocolVersion:'2025-06-18'})).result.protocolVersion,'2025-06-18')
assert.equal((await send('notifications/initialized',{},null)).status,202)
const name='nexora_preview_policy'
assert.deepEqual((await rpc('tools/list')).result.tools.map(x=>x.name),[name])
const call=(topic,requested)=>rpc('tools/call',{name,arguments:{price:4200,cap:10,topic,requested}})
for(const [topic,requested,amount] of [['Price',0,4200],['Discount',5,3990],['Discount',10,3780],['Discount',20,null],['Delivery',0,null],['Refund',0,null]]){
const answer=JSON.parse((await call(topic,requested)).result.content[0].text)
assert.equal(answer.amount,amount)
assert.equal(answer.review,amount===null)
}
assert.equal((await call('Discount',-5)).error.code,-32602)
assert.equal((await rpc('tools/call',{name:'nexora_list_offers'})).error.code,-32602)
for(const path of ['/workspace','/api/products'])assert.ok([401,503].includes((await fetch(base+path)).status))
console.log('Pilot tests passed')
