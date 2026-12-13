// Pure editorial projection. Input exists only in the local collector process.
const bases=['solana','bitcoin','ethereum']
const excluded=new Set([...bases,'wrapped-solana'])
const validAddress=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const round=n=>Math.round(n*1000000)/1000000

export function report(frame){
  const {start,end,pools,coins}=frame
  if(!pools?.length||!coins?.length||!(Date.parse(start)<=Date.parse(end)))throw Error('Missing or invalid observation')
  const ids=new Map(coins.map(c=>[c.id,c]))
  if(ids.size!==coins.length)throw Error('Repeated market ID')
  const numeric=n=>Number.isFinite(n)&&n>=-100
  const usable=c=>c&&numeric(c.h1)&&numeric(c.h24)
  for(const key of bases)if(!usable(ids.get(key)))throw Error('Benchmark unavailable')
  const seen=new Set(),assets=new Map()
  const buckets={unmapped:[],benchmark:[],missing:[],eligible:[]}
  let total=0
  for(const p of pools){
    if(!validAddress.test(p.address)||!validAddress.test(p.mint)||seen.has(p.address))throw Error('Invalid pool identity')
    seen.add(p.address)
    if(!Number.isFinite(p.volume)||p.volume<0)throw Error('Invalid volume')
    total+=p.volume
    const c=ids.get(p.id)
    const group=!p.id?'unmapped':excluded.has(p.id)?'benchmark':!usable(c)?'missing':'eligible'
    buckets[group].push(p.volume)
    if(group!=='eligible')continue
    if(!assets.has(p.id))assets.set(p.id,{value:0,links:[],mints:new Set()})
    const r=assets.get(p.id)
    r.value+=p.volume
    r.links.push('https://www.geckoterminal.com/solana/pools/'+p.address)
    r.mints.add('https://explorer.solana.com/address/'+p.mint)
  }
  const sum=items=>items.reduce((a,b)=>a+b,0)
  const matched=sum(buckets.eligible)
  if(!Number.isFinite(total)||!(matched>0))throw Error('No matched turnover')
  const ranking=[...assets.keys(),...bases].map(id=>ids.get(id))
  // Ordinal position, shared by ties, in a field that includes all three benchmarks.
  const places=c=>['h24','h1'].map(k=>ranking.filter(x=>x[k]>c[k]).length+1)
  const rows=[...assets].map(([id,a])=>{
    const c=ids.get(id)
    if(!/^[a-z0-9._-]+$/i.test(id)||!c.symbol)throw Error('Unsupported asset label')
    const share=round(100*a.value/matched)
    if(a.value>0&&!share)throw Error('One weight is below report precision')
    return {id,label:c.symbol,places:places(c),share,citations:a.links,mints:[...a.mints]}
  })
  return {end:new Date(end).toISOString().slice(0,16)+':00Z',count:pools.length,
    coverage:Object.fromEntries(Object.entries(buckets).map(([k,a])=>[k,{count:a.length,percent:round(100*sum(a)/total)}])),
    hurdles:Object.fromEntries(bases.map(b=>[b,places(ids.get(b))])),rows}
}
export function editions(frames){
  const stories=frames.map(report)
  if(frames.length===2){
    const first=new Map(frames[0].coins.map(c=>[c.id,c.h1]))
    const same=frames[1].coins.filter(c=>Number.isFinite(c.h1)&&first.get(c.id)===c.h1).length
    if(same&&same===first.size&&same===frames[1].coins.length)for(const item of stories)item.repeated=same
  }
  return stories
}
