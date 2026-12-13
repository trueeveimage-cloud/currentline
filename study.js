// Read the chart's editorial encodings. Positions are ordinal, smaller is higher.
(function(root){
  'use strict'
  const benchmarks=['solana','bitcoin','ethereum']
  const wrappers=['coinbase-wrapped-btc','wrapped-btc-wormhole']
  const sum=rows=>rows.reduce((n,r)=>n+r.volume,0)
  function study(frame,benchmark){
    const bad=()=>{throw Error('Invalid article edition')}
    const pos=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isInteger(x)&&x>0&&x<=frame.rows.length+3)
    const share=x=>Number.isFinite(x)&&x>=0&&x<=100
    if(!frame?.rows?.length||!Number.isFinite(Date.parse(frame.end))||!benchmarks.includes(benchmark)||!benchmarks.every(b=>pos(frame.hurdles[b])))bad()
    const ids=new Set(),labels=new Set()
    const rows=frame.rows.map(row=>{
      const {id,label,places,citations,mints}=row
      if(!id||ids.has(id)||!label||!pos(places)||!share(row.share)||!citations.length||!mints.length)bad()
      if(!citations.every(u=>/^https:\/\/www\.geckoterminal\.com\/solana\/pools\/[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(u))||
         !mints.every(u=>/^https:\/\/explorer\.solana\.com\/address\/[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(u)))bad()
      ids.add(id)
      const unique=labels.has(label)?label+' #'+ids.size:label
      labels.add(label)
      return {id,label:unique,name:id,rank24:places[0],rank1:places[1],citations,mints,volume:Math.round(row.share*1000000)}
    }).sort((a,b)=>b.volume-a.volume||a.id.localeCompare(b.id))
    const [rank24,rank1]=frame.hurdles[benchmark],base={rank24,rank1}
    for(const r of rows){
      const day=r.rank24<rank24,hour=r.rank1<rank1
      r.group=day?(hour?'both':'day'):(hour?'hour':'neither')
    }
    const buckets=frame.coverage
    const keys=['unmapped','benchmark','missing','eligible']
    if(keys.some(k=>!Number.isInteger(buckets[k].count)||buckets[k].count<0||!share(buckets[k].percent))||
       keys.reduce((n,k)=>n+buckets[k].count,0)!==frame.count||!buckets.eligible.percent||
       Math.abs(keys.reduce((n,k)=>n+buckets[k].percent,0)-100)>.001||
       rows.reduce((n,r)=>n+r.citations.length,0)!==buckets.eligible.count||
       Math.abs(sum(rows)-100000000)>rows.length)bad()
    return {bench:benchmark,frame,rows,base,buckets,all:100*sum(rows)/buckets.eligible.percent}
  }
  const api={study,sum,benchmarks,wrappers}
  if(typeof module==='object')module.exports=api
  else root.Desk=api
})(globalThis)
