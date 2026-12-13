import {setTimeout as wait} from 'node:timers/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {report,editions} from './report.mjs'
const number=x=>(typeof x==='number'||(typeof x==='string'&&x.trim()))&&Number.isFinite(+x)?+x:null
export function normalize(pages) {
  const pools=new Map()
  for(const page of pages) {
    if(!page?.data?.length||!Array.isArray(page.included)) throw Error('Empty or invalid pool response')
    const tokens=new Map(page.included.filter(t=>t.type==='token').map(t=>[t.id,t.attributes]))
    for(const row of page.data) {
      const {attributes:a,relationships:r}=row
      if(row.id!=='solana_'+a.address) throw Error('Network mismatch')
      const id=r.base_token.data.id, token=tokens.get(id)
      if(!token||id!=='solana_'+token.address) throw Error('Unresolved base mint')
      const p={address:a.address,mint:token.address,id:token.coingecko_coin_id||null,
        pair:a.name,dex:r.dex.data.id,volume:number(a.volume_usd?.h24)}
      if(!(p.volume>=0)||p.volume===null) throw Error('Missing or negative volume')
      if(pools.has(p.address)) {
        const first=pools.get(p.address)
        if(first.mint!==p.mint||first.id!==p.id) throw Error('Conflicting duplicate')
        continue
      }
      pools.set(p.address,p)
    }
  }
  return [...pools.values()]
}
export function frame(pages,markets,start,end) {
  const pools=normalize(pages)
  const coins=markets.map(c=>({id:c.id,name:c.name,symbol:c.id==='coinbase-wrapped-btc'?'cbBTC':c.symbol.toUpperCase(),
    h1:number(c.price_change_percentage_1h_in_currency),h24:number(c.price_change_percentage_24h_in_currency),updated:c.last_updated}))
  const result={start,end,received:pages.reduce((n,p)=>n+p.data.length,0),pools,coins}
  if(coins.some(c=>!Number.isFinite(Date.parse(c.updated)))) throw Error('Invalid market update')
  report(result)
  return result
}
export function sameCohort(a,b) {
  const old=new Map(a.pools.map(p=>[p.address,p]))
  if(old.size!==b.pools.length||b.pools.some(p=>old.get(p.address)?.mint!==p.mint||old.get(p.address)?.id!==p.id))
    throw Error('Fixed pool set or mapping changed. Run a new comparison.')
}
export async function collect(opening,get=readJSON,pause=wait) {
  const start=new Date().toISOString(),pages=[]
  const api='https://api.geckoterminal.com/api/v2/networks/solana/pools'
  const n=opening?Math.ceil(opening.pools.length/25):5
  for(let i=0;i<n;i++) {
    if(i) await pause(30000)
    const url=opening?api+'/multi/'+opening.pools.slice(25*i,25*i+25).map(p=>p.address).join(',')+'?include=base_token,quote_token,dex':
      api+'?include=base_token,dex&page='+(i+1)
    const page=await get(url)
    normalize([page])
    pages.push(page)
    console.log('Pool batch',i+1,'of',n)
  }
  const pools=normalize(pages)
  if(opening) sameCohort(opening,{pools})
  const ids=[...new Set([...['solana','bitcoin','ethereum'],...pools.map(p=>p.id).filter(Boolean)])]
  const markets=[]
  for(let i=0;i<ids.length;i+=40) {
    if(i) await pause(30000)
    const chunk=ids.slice(i,i+40)
    const data=await get('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids='+encodeURIComponent(chunk.join(','))+'&per_page=100&price_change_percentage=1h%2C24h')
    if(!Array.isArray(data)||data.some(c=>!chunk.includes(c.id))) throw Error('Unexpected market response')
    markets.push(...data)
  }
  const next=frame(pages,markets,start,new Date().toISOString())
  if(next.coins.some(c=>Math.abs(Date.parse(next.end)-Date.parse(c.updated))>900000)) throw Error('Market record over 15 minutes from capture')
  return next
}
export async function readJSON(url,request=fetch) {
  const response=await request(url,{headers:{Accept:url.includes('geckoterminal.com')?'application/json;version=20230203':'application/json'},signal:AbortSignal.timeout(25000),redirect:'error'})
  if(!response.ok) throw Error('HTTP '+response.status+'. Check public access or retry later. Retry-After: '+(response.headers.get('retry-after')||'unspecified'))
  return response.json()
}
// Loopback only. No raw-data endpoint, file writing, keys or background refresh.
export function preview(stories){
  const article=Buffer.from('window.CURRENTLINE='+JSON.stringify(stories).replaceAll('<','\\u003c')+';')
  const root=new URL('../',import.meta.url)
  const allow=['index.html','study.js','article.js','style.css','compare.js','graph.js','desk.js','share.js','privacy.html',
    'fonts/manrope-latin-wght-normal.woff2','fonts/ibm-plex-mono-latin-400-normal.woff2','fonts/instrument-serif-latin-400-italic.woff2']
  const types={html:'text/html',css:'text/css',js:'text/javascript',woff2:'font/woff2'}
  const server=createServer(async (req,res)=>{
    const file=req.url==='/'?'index.html':req.url.slice(1)
    if(req.headers.host!=='127.0.0.1:'+server.address().port||req.method!=='GET'||!allow.includes(file))return res.writeHead(404).end()
    try{
      const data=file==='article.js'?article:await readFile(new URL(file,root))
      res.writeHead(200,{'Cache-Control':'no-store','Content-Type':types[file.split('.').pop()],'Referrer-Policy':'no-referrer'})
      res.end(data)
    }catch{res.writeHead(404).end()}
  })
  return server.listen(0,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+server.address().port+'/ locally. Stop with Ctrl+C.'))
}
export async function run(options,fetcher=readJSON,pause=wait){
  if(options.some(k=>!['--check','--recheck'].includes(k)))throw Error('Use --check or --recheck, or no flags')
  console.log('Powered by Coingecko API https://www.coingecko.com/en/api')
  console.log('On-chain data provided by GeckoTerminal https://www.geckoterminal.com/')
  const opening=await collect(null,fetcher,pause)
  const frames=[opening]
  if(options.includes('--recheck')){
    await pause(30000)
    frames.push(await collect(opening,fetcher,pause))
  }
  const stories=editions(frames)
  for(const f of stories)console.log(f.end,f.count,'pools,',f.rows.length,'matched assets,',f.coverage.eligible.percent.toFixed(1)+'% coverage')
  if(!options.includes('--check'))preview(stories)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  run(process.argv.slice(2)).catch(e=>{
    console.error('Collection stopped. The published article is unchanged.',e.message)
    process.exitCode=1
  })
}

