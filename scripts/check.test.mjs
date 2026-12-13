import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {once} from 'node:events'
import P from '../compare.js'
import D from '../study.js'
import {report} from './report.mjs'
import {normalize,readJSON,collect,preview,sameCohort} from './refresh.mjs'
const source=new URL('../article.js',import.meta.url)
const text=await readFile(source,'utf8')
const editions=JSON.parse(text.split('window.CURRENTLINE=')[1].trim().slice(0,-1))
const base=editions[0]
const opening=P.matched(base,'solana')
const stats=ids=>{
  const r=P.result(opening,ids)
  return [r.day.count,r.hour.count,r.groups.both.length,...[r.day.share,r.hour.share,r.coverage].map(n=>n.toFixed(1))]
}
test('real article · opening, wrappers, passing half and reversing the lead',()=>{
  assert.equal(base.count,100)
  assert.equal(opening.rows.length,11)
  assert.equal(base.coverage.unmapped.count,70)
  assert.deepEqual(stats([]),[6,6,2,'45.5','87.9','8.6'])
  assert.deepEqual(stats(D.wrappers),[4,4,0,'15.3','81.2','5.5'])
  assert.deepEqual(stats(['tether']),[6,5,2,'61.0','83.8','6.4'])
  assert.deepEqual(stats(['tether','punch-2','cash-4']),[6,3,2,'83.4','77.8','4.7'])
  assert.deepEqual(P.challenges(opening).reverse,['tether','punch-2','cash-4'])
})
test('real article · all 12,282 nonempty subsets agree with independent rank and weight sums',()=>{
  let cases=0
  for(const f of editions)for(const b of D.benchmarks){
    const sample=P.matched(f,b)
    const full=P.result(sample)
    const go=P.challenges(sample)
    let shortest=Infinity,ways=0
    for(let i=1;i<2**f.rows.length;i++){
      const rows=f.rows.filter((_,k)=>i&(1<<k))
      const gone=f.rows.filter(r=>!rows.includes(r)).map(r=>r.id)
      const sum=rs=>rs.reduce((n,r)=>n+r.share,0)
      const value=P.result(sample,gone)
      const direct=[0,1].map(k=>sum(rows.filter(r=>r.places[k]<f.hurdles[b][k]))*100/sum(rows))
      assert.ok(Math.abs(value.day.share-direct[0])<1e-8)
      assert.ok(Math.abs(value.hour.share-direct[1])<1e-8)
      assert.ok(Math.abs(value.coverage-sum(rows)*f.coverage.eligible.percent/sum(f.rows))<1e-8)
      if((direct[1]-direct[0])*full.gap<0&&Math.abs(direct[1]-direct[0])>1e-8){
        if(gone.length<shortest){shortest=gone.length;ways=0}
        if(gone.length===shortest)ways++
      }
      cases++
    }
    assert.equal(go.reverse.length,shortest===Infinity?0:shortest)
    if(f===base&&b==='solana'){assert.equal(shortest,3);assert.equal(ways,2)}
  }
  assert.equal(cases,12282)
})
test('exact view preserves exclusions and rejects changes, wrong windows and stale data',()=>{
  for(const frame of editions)for(const bench of D.benchmarks){
    const ids=['tether']
    const code=P.code(frame,bench,ids)
    const state=P.parse(code,editions)
    assert.equal(editions[state.index],frame);assert.deepEqual(state.ids,ids);assert.equal(state.bench,bench)
    assert.throws(()=>P.parse(code,[]))
    assert.throws(()=>P.parse(code.replace('24h','12h'),editions))
    assert.throws(()=>P.parse(code+',tether',editions))
    const edited=structuredClone(frame)
    edited.rows[0].share+=.001
    assert.throws(()=>P.parse(code,[edited]))
  }
})
test('editorial encoding contains only ranks, normalized shares, counts, labels and citations',()=>{
  for(const f of editions){
    assert.equal(f.repeated,15)
    for(const r of f.rows){
      assert.deepEqual(Object.keys(r).sort(),['citations','id','label','mints','places','share'])
      assert.ok(r.places.every(Number.isInteger))
    }
    assert.equal(new Set(f.rows.flatMap(r=>r.citations)).size,f.coverage.eligible.count)
  }
  assert.doesNotMatch(text,/"(h24|h1|volume|updated|address|mint|price|pair|dex)"\s*:/)
})
// The following tiny fixtures are invented exclusively for unit tests.
// They are never loaded by the article or the film.
function fixture(){
  const stamp='2001-01-01T00:00:00Z'
  const coins=['solana','bitcoin','ethereum','example-a','example-b'].map((id,n)=>({id,symbol:id,h24:n>2?1:0,h1:n===4?2:0}))
  const pools=coins.slice(3).map((c,n)=>({id:c.id,address:(n?'A':'B').repeat(32),mint:'C'.repeat(32),volume:n?3:1}))
  return {start:stamp,end:stamp,coins,pools}
}
test('synthetic fixture · ties stay, missing returns drop from both, broken inputs stop',()=>{
  const f=fixture(),view=P.result(P.matched(report(f),'solana'))
  assert.equal(view.hour.share,75);assert.equal(view.day.share,100)
  f.coins[4].h24=null
  assert.equal(P.result(P.matched(report(f),'solana')).n,1)
  f.coins[3].h1=null
  assert.throws(()=>report(f),/No matched/)
  assert.throws(()=>report({}),/Missing/)
  assert.throws(()=>sameCohort(f,{pools:[]}),/changed/)
})
test('synthetic fixture · duplicate address counted once, missing mint stops',()=>{
  const p=fixture().pools[0],id='solana_'+p.mint
  const page={included:[{type:'token',id,attributes:{address:p.mint,coingecko_coin_id:p.id}}],
    data:[{id:'solana_'+p.address,attributes:{address:p.address,volume_usd:{h24:'10'}},
      relationships:{base_token:{data:{id}},dex:{data:{id:'example'}}}}]}
  assert.equal(normalize([page,page]).length,1)
  page.included=[]
  assert.throws(()=>normalize([page]),/mint/)
})
test('simulated 429, network error and empty response leave the article unchanged',async()=>{
  for(const get of [url=>readJSON(url,async()=>new Response(null,{status:429,headers:{'Retry-After':'30'}})),async()=>{throw Error('offline')},async()=>({data:[]})]){
    await assert.rejects(collect(null,get),/429|offline|Empty/)
    assert.equal(await readFile(source,'utf8'),text)
  }
})
test('local preview serves only the analysis and page assets with no-store',async()=>{
  const server=preview(editions)
  try{
    await once(server,'listening')
    const origin='http://127.0.0.1:'+server.address().port
    const response=await fetch(origin+'/article.js')
    assert.equal(response.headers.get('cache-control'),'no-store')
    assert.ok((await response.text()).includes('window.CURRENTLINE='))
    for(const path of ['/','/privacy.html','/graph.js'])assert.equal((await fetch(origin+path)).status,200)
    assert.equal((await fetch(origin+'/scripts/refresh.mjs')).status,404)
  }finally{server.closeAllConnections();server.close()}
})
