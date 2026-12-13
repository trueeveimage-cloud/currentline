'use strict'
const $=q=>document.querySelector(q)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const credit='Powered by <a target="_blank" rel="noopener" href="https://www.coingecko.com/en/api">Coingecko API</a> · On-chain data provided by <a target="_blank" rel="noopener" href="https://www.geckoterminal.com/">GeckoTerminal</a>'
const sources='Powered by Coingecko API (https://www.coingecko.com/en/api) · On-chain data provided by GeckoTerminal (https://www.geckoterminal.com/)'
document.querySelectorAll('.credits').forEach(el=>el.innerHTML=credit)
const data=window.CURRENTLINE, D=window.Desk, P=window.Pair, modal=$('dialog')
const sym={solana:'SOL',bitcoin:'BTC',ethereum:'ETH'}
let state={index:0,bench:'solana',ids:[]},s,v,tests,stamp,base,shared,repeated
const weight=(x,den=v.total)=>pct(100*x/den)
const pct=x=>x>0&&x<.05?'<0.1%':x<100&&x>99.95?'>99.9%':x.toFixed(1)+'%'
const points=x=>Math.abs(x)>0&&Math.abs(x)<.05?'<0.1':Math.abs(x).toFixed(1)
const weight4=x=>(100*x/v.total).toFixed(4)+'%'
const names=rows=>rows.map(r=>r.label).join(', ')
const ids=rows=>rows.map(r=>r.id)
const time=f=>new Date(f.end).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})+' · '+new Date(f.end).toISOString().slice(11,16)+' UTC'
const external=(url,txt)=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(txt)+' ↗</a>'
const groupName={both:'Both',day:'24h only',hour:'1h only',neither:'Neither'}
const token=(r,inside=false)=>'<button data-asset="'+s.rows.indexOf(r)+'" '+(inside?'class="link"':'')+' aria-label="'+esc(r.label+' · '+groupName[r.group]+' · Inspect pools')+'">'+esc(r.label)+'</button>'
const word=x=>['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'][x]||String(x)
const code=()=>P.code(s.frame,state.bench,state.ids)
function title(view=v) {
  const d=view.day.count,h=view.hour.count,b=view.groups.both.length
  const head=d===h?d===0?'None beat '+base+' in either window.':word(d)+' beat '+base+' in each window.':word(d)+' beat '+base+' over 24h. '+word(h)+' over 1h.'
  const tail=!d&&!h?'':!b?'No names in common.':b===h&&b===d?'The same '+word(b).toLowerCase()+' did both.':b===1?'One did both.':(b<Math.min(d,h)?'Only ':'')+(b<Math.min(d,h)?word(b).toLowerCase():word(b))+' did both.'
  return [head,tail]
}
function roster(view=v) {
  const g=view.groups
  if(g.both.length===2&&D.wrappers.every(id=>g.both.some(r=>r.id===id)))
    return 'The overlap consists of two bitcoin wrappers, WBTC and cbBTC.'
  if(!g.both.length) return 'No eligible asset beat '+base+' over both periods.'
  return g.both.length<=4?'Ahead over both periods — '+names(g.both)+'.':g.both.length+' assets appear on both lists.'
}

function limit(view=v) {
  return view.pools+' of '+s.frame.count+' pools · '+pct(view.coverage)+' of sampled turnover'
}
function comparison(view=v) {
  return '24h winners account for '+pct(view.day.share)+' of eligible turnover. The 1h group accounts for '+pct(view.hour.share)+'.'
}
function shortBase() {
  const f=tests.full
  return 'Full set · '+f.n+' assets · 24h '+pct(f.day.share)+' vs 1h '+pct(f.hour.share)+' · '+pct(f.coverage)+' coverage'
}
function volumes(){
  const bar=key=>'<div class="measure"><div><b>'+(key==='day'?'24h':'1h')+' ahead</b><span>'+v[key].count+' of '+v.n+'</span></div>'+
    '<div class="track" aria-hidden="true"><div style="width:'+100*D.sum(v.groups.both)/v.total+'%"></div><div class="'+key+'" style="width:'+100*D.sum(v.groups[key])/v.total+'%"></div></div><strong>'+esc(pct(v[key].share))+'</strong></div>'
  return '<section class="band"><div><h2>'+(v.gap?'A '+esc(points(v.gap))+'-point gap':'An even split in shares')+'</h2><p>Both lists use the same <b>24h pool turnover</b> for the remaining assets. Only the return window changes.</p></div><div>'+bar('day')+bar('hour')+
    '<div class="legend"><span><i></i>Both</span><span><i class="day"></i>24h only</span><span><i class="hour"></i>1h only</span><span>Tick at 50%</span></div></div></section>'
}
function challenge(){
  const {full:f,reverse,path}=tests
  const title=f.gap?'How fragile is the lead?':'What separates the two groups?'
  const lead=f.gap>0?'1h':'24h'
  const active=state.ids.join()===reverse.join()
  const step=(label,x)=>'<tr><td>'+esc(label)+'</td><td>'+esc(pct(x.day.share))+'</td><td>'+esc(pct(x.hour.share))+'</td></tr>'
  const how=reverse.length?'The '+lead+' group has more turnover in the full set. Reversing that order takes at least <strong>'+reverse.length+' '+(reverse.length===1?'removal':'removals')+'</strong>. Here is one way to do it.':
    f.gap?'No exclusion can put the smaller group strictly ahead. It has no exclusive turnover.':'The groups have identical turnover. There is no ordering to reverse.'
  return '<section class="proof"><div><div class="kicker">Sensitivity test</div><h2>'+title+'</h2><p>'+how+'</p><div class="actions">'+
    (reverse.length?'<button class="primary" id="reverse">'+(active?'Restore full set':'Try this exclusion')+'</button>':'')+
    '<button class="outline" id="alltests">Check each asset</button></div></div><div>'+
    (path.length?'<table><thead><tr><th>Remove in order</th><th>24h share</th><th>1h share</th></tr></thead><tbody>'+step('Full set',f)+path.map(({row,view},i)=>step((i?'Then ':'')+row.label,view)).join('')+'</tbody></table>':'')+
    '<p class="small">Only assets ahead in one window can change the order. '+(path.length?'We remove the heaviest '+lead+'-only names first. ':'')+'This is a hypothetical exclusion from the full set. <button id="math" class="link">See the arithmetic</button></p></div></section>'
}
function ledger(){
  const ret=(r,k)=>'<td class="'+(r[k]<s.base[k]?'beat':'')+'">'+signCompact(r[k],k,s.rows)+'</td>'
  const text=s.rows.map((r,i)=>{
    const off=state.ids.includes(r.id),can=Dout(r)
    return '<tr class="'+(off?'off':'')+'"><td>'+token(r,true)+'<small>'+(off?'Excluded':groupName[r.group])+'</small></td>'+ret(r,'rank24')+ret(r,'rank1')+'<td>'+esc(weight(r.volume,tests.full.total))+'</td><td class="extra">'+r.citations.length+'</td><td class="wide">'+(can?'<button class="outline" data-toggle="'+i+'" aria-label="'+(off?'Restore ':'Exclude ')+esc(r.label)+'">'+(off?'Restore':'Exclude')+'</button>':'—')+'</td></tr>'
  }).join('')
  return '<section id="ledger"><div class="sectionHead"><h2>Before exclusions</h2><button class="outline" id="brief">Save comparison ↗</button></div><p class="small">Rank by global USD return, including '+base+'. A check means strictly ahead. Weight is the share of matched 24h Solana turnover in the full set.</p>'+
    '<table><thead><tr><th>Asset</th><th>24h rank</th><th>1h rank</th><th>Weight</th><th class="extra">Pools</th><th class="wide">Scenario</th></tr></thead><tbody>'+
    '<tr class="benchmark"><td>'+base+'</td><td>'+signCompact(s.base.rank24,'rank24',s.rows)+'</td><td>'+signCompact(s.base.rank1,'rank1',s.rows)+'</td><td>—</td><td class="extra">—</td><td class="wide">Benchmark</td></tr>'+text+'</tbody></table></section>'
}

function Dout(r){
  const next=state.ids.includes(r.id)?state.ids.filter(id=>id!==r.id):[...state.ids,r.id]
  return P.result(s,next)?next:null
}
function show(title,html) {
  $('#modalTitle').textContent=title
  $('#content').innerHTML=html
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  $('#close').focus()
}
function detail(i) {
  const r=s.rows[i],off=state.ids.includes(r.id),scope=off?s.rows:v.rows
  const test=k=>'<tr><td>'+(k==='rank24'?'24h':'1h')+'</td><td>'+signCompact(r[k],k,scope)+'</td><td>'+signCompact(s.base[k],k,scope)+'</td><td>'+(r[k]<s.base[k]?'Ahead':r[k]===s.base[k]?'Tied':'Behind')+'</td></tr>'
  const source=(url,i)=>external(url,'Pool '+(i+1)+' · '+url.split('/').pop().slice(0,6)+'…'+url.slice(-5))
  const cb=r.id==='coinbase-wrapped-btc'&&r.citations.some(u=>u.endsWith('CTHZ4wM72'))
  const note=cb?'In the cbBTC / WBTC pool on Orca, cbBTC is the base. We count that pool once under cbBTC.':'We count the turnover of each pool once under the base token.'
  show(r.label+' · '+groupName[r.group],'<p class="small">'+stamp+' · '+(off?'Ranks before exclusions':'Rank among '+scope.length+' matched assets and '+base)+'</p>'+
    '<table><thead><tr><th>Window</th><th>'+esc(r.label)+'</th><th>'+base+'</th><th>Result</th></tr></thead><tbody>'+test('rank24')+test('rank1')+'</tbody></table>'+
    '<h3>'+(off?'Excluded from this view':weight4(r.volume)+' of matched 24h turnover')+'</h3>'+
    '<p>'+(off?'':r.group==='both'?'This weight counts on both sides. ':r.group==='neither'?'This weight counts in neither winning group. ':'This weight counts for '+groupName[r.group]+'. ')+note+'</p>'+
    '<h3>Check the sources</h3><p>'+external('https://www.coingecko.com/en/coins/'+encodeURIComponent(r.id),'CoinGecko market')+' · '+r.mints.map((u,j)=>external(u,'Base mint'+(r.mints.length>1?' '+(j+1):''))).join(' · ')+'</p>'+
    '<p>'+r.citations.map(source).join(' &nbsp; ')+'</p>'+
    '<p class="small">These source pages show current markets. This article uses dated ranks and relative weights.</p>'+
    (Dout(r)?'<div class="actions"><button class="primary" data-toggle="'+i+'">'+(off?'Restore ':'Exclude ')+esc(r.label)+'</button></div>':''))
}
function coverage() {
  const labels={unmapped:'No market ID',benchmark:'Benchmark bases',missing:'Missing return',eligible:'Matched before tests'}
  show('Where the volume went','<p>'+stamp+' · '+s.frame.count+' distinct Solana pools. Shares below use all sampled 24h turnover.</p>'+
    '<table><thead><tr><th>Base</th><th>Pools</th><th>Share</th></tr></thead><tbody>'+Object.entries(s.buckets).map(([k,a])=>'<tr><td>'+labels[k]+'</td><td>'+a.count+'</td><td>'+esc(pct(a.percent))+'</td></tr>').join('')+'</tbody></table>'+
    '<p><b>Current view</b> · '+esc(limit())+'. '+(v.out.length?'Excluded '+esc(names(v.out))+'. ':'')+'Pools without IDs may behave differently. This ranked sample cannot stand for all of Solana.</p>'+
    '<p class="small">Select any name in the chart for links to its Solana pools and base mint. '+external('https://www.geckoterminal.com/solana/pools','Explore current Solana pools')+'</p>')
}

function allTests(){
  const items=tests.single.map(({row,view},i)=>'<tr><td>'+(view?'<button class="link" data-only="'+i+'">'+esc(row.label)+'</button>':esc(row.label))+'</td>'+(view?'<td>'+esc(pct(view.day.share))+'</td><td>'+esc(pct(view.hour.share))+'</td><td>'+(view.gap===0?'Tie':tests.full.gap===0?'Split':view.gap*tests.full.gap<0?'Reversed':'Same')+'</td>':'<td colspan="3">No volume</td>')+'</tr>').join('')
  show('Remove one at a time','<p>'+esc(shortBase())+'. Each row omits one asset from the full set. Select it to see the revised coverage.</p><table><thead><tr><th>Without</th><th>24h</th><th>1h</th><th>Order</th></tr></thead><tbody>'+items+'</tbody></table>')
}
function method(){
  show('How to read this','<p><b>'+stamp+'</b> · Dated comparison of '+s.frame.count+' Solana pools. The lines show rank by global USD return. A rising line means a better rank in the shorter window, not a price rise.</p>'+
    (repeated?'<p class="notice">'+esc(repeated)+'</p>':'')+
    '<h3>One weight per pool</h3><p>We took five ranked pages of Solana pools from GeckoTerminal, kept the first reading per address and assigned its 24h USD turnover once to the base mint. We grouped by CoinGecko ID and excluded SOL, wrapped SOL, BTC and ETH as bases. Stablecoins and wrappers with distinct IDs can count.</p>'+
    '<h3>Two overlapping windows</h3><p>'+external('https://docs.coingecko.com/reference/coins-markets','CoinGecko markets')+' supplies the two global USD changes. Each asset must have both. The windows end at the same market observation. Only a strictly better return beats the benchmark. A tie stays in the denominator.</p>'+
    '<h3>Read the bars</h3><p>Both groups use the same 24h turnover. Divide the weights ahead in each window by the matched weight left after exclusions. This article uses ranks and weights rounded to six decimal places of a percentage point. Pages and markets update asynchronously.</p>'+
    '<p class="small">To repeat the method on a fresh sample, run <code>node scripts/refresh.mjs</code> locally from the source distribution. New observations can differ. This is a reporting study only.</p>')
}
function math(){
  const f=tests.full,g=f.groups
  const share=rows=>esc(weight(D.sum(rows),f.total))
  show('Why the order changes','<p>Start from all '+f.n+' matched assets. Both groups use the same 24h turnover.</p><h3>Shared weight cancels</h3><p>'+share(g.both)+' counts for both. Compare the exclusive groups instead.</p>'+
    '<p><b>1h only</b> · '+share(g.hour)+'<br><b>24h only</b> · '+share(g.day)+'</p>'+
    '<p>The difference is '+(f.gap>0?'+':f.gap<0?'−':'')+esc(points(f.gap))+' percentage points (1h minus 24h). Calculations use the article weights before display rounding.</p>'+
    '<h3>Fewest removals</h3><p>Dropping a shared name or a name in neither group changes no exclusive total. Removing a name on the smaller side increases the lead. The greatest reduction comes from taking the largest exclusive weights on the leading side first. Stop when the order strictly reverses. A tie does not count.</p>'+
    extraProof()+'<p>This tests sensitivity to omissions. It gives no probability or causal explanation.</p>')
}

function extraProof(){
  const k=tests.reverse.length
  if(k===0||k>3||s.rows.length>25)return ''
  let count=0
  const hits=[]
  function enumerate(start,chosen){
    if(chosen.length===k) {
      count++
      const test=P.result(s,ids(chosen))
      if(test&&test.gap*tests.full.gap<0)hits.push(names(chosen))
      return
    }
    for(let i=start;i<s.rows.length;i++)enumerate(i+1,[...chosen,s.rows[i]])
  }
  enumerate(0,[])
  return '<h3>All sets of size '+k+'</h3><p>'+hits.length+' of '+count+' reverse the full-set order.'+(hits.length<=5?'<br>'+hits.map(esc).join('<br>'):'')+'</p>'
}
function draw(focus) {
  const {index,bench,ids:omit}=state
  s=P.matched(data[index],bench);tests=P.challenges(s);v=P.result(s,omit)
  if(!v)throw Error('No eligible turnover for these settings')
  stamp=time(s.frame);base=sym[bench];shared=ids(tests.full.groups.both)
  repeated=s.frame.repeated?'All '+s.frame.repeated+' one-hour returns repeat across the two observations. The later reading cannot independently confirm them.':''
  $('#method').disabled=$('#share').disabled=false
$('#controls').innerHTML='<div class="tools"><span class="network"><i></i>Solana</span><span class="slash">/</span><label class="sr" for="snapshot">Snapshot</label><select id="snapshot">'+data.map((f,i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>'+time(f)+'</option>').join('')+'</select></div>'+
   '<div class="setting"><span class="stamp">Compare with</span><div class="seg" role="group" aria-label="Benchmark">'+Object.entries(sym).map(([id,t])=>'<button data-bench="'+id+'" aria-pressed="'+(id===bench)+'">'+t+'</button>').join('')+'</div></div>'
  $('#snapshot').onchange=e=>change({index:+e.target.value},'#snapshot')
  const [head,tail]=title()
  const canDrop=shared.length>0&&P.result(s,shared)
  const filtered=omit.length>0
  const wrapper=shared.length===2&&D.wrappers.every(id=>shared.includes(id))
  const both=v.groups.both
  const intro=wrapper&&both.length===2?'<strong>WBTC and cbBTC</strong> are both bitcoin wrappers. ':both.length&&both.length<=3?esc(names(both).replace(/, ([^,]+)$/, ' and $1'))+' made both lists. ':''
  const lead=intro+'The 24h list represents <strong>'+esc(pct(v.day.share))+'</strong> of matched daily volume and the 1h list <strong>'+esc(pct(v.hour.share))+'</strong>.'
  const drop=filtered?'<button class="swap checked" id="reset" role="switch" aria-checked="true"><i></i>Restore all '+tests.full.n+' assets</button>':canDrop?'<button class="swap" role="switch" aria-checked="false" id="dropBoth"><i></i>'+(wrapper?'Exclude BTC wrappers':'Exclude shared names')+'</button>':''
  $('#story').innerHTML='<section class="hero"><button class="scope" id="coverage" title="Check coverage"><span class="phoneOnly">Solana · </span>'+v.pools+' of '+s.frame.count+' pools · '+esc(pct(v.coverage))+' of sampled volume ↗</button><article>'+
    (filtered?'<div class="chosen">Without '+esc(names(v.out))+'</div>':'')+
    '<h1>'+esc(head)+' <em>'+esc(tail)+'</em></h1></article>'+
    '<div class="side"><p class="dek">'+lead+'</p>'+drop+'</div></section>'+
    (filtered?'<p class="mini">'+esc(shortBase())+'</p>':'')+
    chartMarkup()+
    '<div class="context"><p class="limits"><b>'+v.n+' matched '+(v.n===1?'asset':'assets')+'</b> · This ranked pool sample covers only part of Solana.</p><div class="credits">'+credit+'</div></div>'+
    volumes()+'<div class="creditline"><span class="small">'+stamp+' · Global USD return ranks</span><button id="test" class="link">Test the full set ↓</button></div>'+
    challenge()+ledger()+(repeated?'<p class="notice">'+esc(repeated)+'</p>':'')
  bindGraph()

  $('#status').textContent=[head,tail,comparison(),limit()].join(' ')
  if(focus)$(focus)?.focus({preventScroll:true})
}
function problem(message,stale) {
  $('#controls').innerHTML=''
  $('#share').disabled=$('#method').disabled=true
  $('#story').innerHTML='<section class="problem" role="alert"><h1>'+(stale?'This view can’t be reproduced.':'Sample unavailable.')+'</h1><p>'+esc(message)+'</p><p>'+(stale?'This link needs the original article edition and settings. No substitute figures are shown.':'Restore article.js from the same edition and reload.')+'</p>'+
    (stale?'<button class="primary" id="openDefault">Open the bundled view instead</button>':'<button class="primary" id="reload">Reload sample</button>')+'</section>'
}
function openView(hash) {
  try {
    if(!Array.isArray(data)||!data.length||!P||!D)throw Error('Missing local study')
    state=hash?P.parse(hash,data):{index:0,bench:'solana',ids:[]}
    draw()
  } catch(e){problem(e.message,!!hash)}
}
function change(patch,focus,top=false) {
  state={...state,...patch}
  try{
    let warning=''
    if(!('ids' in patch)&&state.ids.length){
      const sample=P.matched(data[state.index],state.bench)
      if(!state.ids.every(id=>sample.rows.some(r=>r.id===id))||!P.result(sample,state.ids)){
        state.ids=[]
        warning='The previous exclusions cannot be applied to this sample. Showing all matched assets.'
      }
    }
    draw(focus)
    if(warning){
      const alert=document.createElement('p')
      alert.className='notice';alert.setAttribute('role','alert');alert.textContent=warning
      $('#story').prepend(alert)
    }
    try{history.replaceState(null,'',code())}catch{}
    if(top){$('#main').focus({preventScroll:true});window.scrollTo(0,0)}
  }catch(e){problem(e.message,false)}
}
function take(ids,focus,top) {
  if(modal.open)modal.close()
  change({ids},focus,top)
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el)return
  const a=el.dataset
  if('asset' in a)return detail(+a.asset)
  if('toggle' in a)return take(Dout(s.rows[+a.toggle]),null,true)
  if('only' in a)return take([s.rows[+a.only].id],null,true)
  if(a.bench)return change({bench:a.bench},'[data-bench="'+a.bench+'"]')
  switch(el.id){
    case 'close':modal.close();break
    case 'method':method();break
    case 'coverage':coverage();break
    case 'alltests':allTests();break
    case 'math':math();break
    case 'dropBoth':take(shared,'#reset');break
    case 'reset':take([],'#dropBoth');break
    case 'reverse':take(state.ids.join()===tests.reverse.join()?[]:tests.reverse,null,true);break
    case 'test':$('.proof h2').setAttribute('tabindex','-1');$('.proof h2').focus();$('.proof').scrollIntoView();break
    case 'share':case 'brief':share();break
    case 'load':loadCode();break
    case 'openDefault':try{history.replaceState(null,'',location.href.split('#')[0])}catch{location.hash=''}openView('');break
    case 'reload':location.reload();break
  }
})
window.addEventListener('hashchange',()=>{if(modal.open)modal.close();openView(location.hash)})
$('.skip').addEventListener('click',e=>{e.preventDefault();$('#main').focus()})
openView(location.hash)
