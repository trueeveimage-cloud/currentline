'use strict'
// A return rank on each edge. Links carry identity, never trading flows.
function rankData(period) {
  const values=v.rows.slice().sort((a,b)=>a[period]-b[period]||a.id.localeCompare(b.id))
  const win=values.filter(r=>r[period]<s.base[period]).length
  return {values,win}
}
function chartMarkup(){
  const columns=['rank24','rank1'].map((period,index)=>{
    const {values,win}=rankData(period)
    const format=n=>signCompact(n,period)
    const row=(r,i)=>{
      const j=s.rows.indexOf(r)
      const desc=r.label+' '+format(r[period])+' · '+(index?'1h':'24h')+' return rank · '+groupName[r.group]+' · Show evidence'
      return '<button class="node '+r.group+(i<win?' ahead':' behind')+'" data-asset="'+j+'" aria-label="'+esc(desc)+'"><span class="ticker">'+esc(r.label)+'</span><span class="ret">'+format(r[period])+'</span><i></i></button>'
    }
    const cut='<div class="cut"><span>'+base+'</span><span class="ret">'+format(s.base[period])+'</span><i></i></div>'
    return '<div class="ladder '+(index?'end':'start')+'">'+values.slice(0,win).map(row).join('')+cut+values.slice(win).map((r,i)=>row(r,win+i)).join('')+'</div>'
  })
  return '<figure id="chart" aria-label="Ranked by USD return. Lines join the same asset across 24h and 1h.">'+
    '<div class="chartHead"><h2>24h <span>rank</span></h2><div class="key"><span class="both">Beat '+base+' in both</span><span class="day">24h only</span><span class="hour">1h only</span><span class="neither">Neither</span></div><h2>1h <span>rank</span></h2></div>'+
    '<div class="plot">'+columns[0]+'<div class="drawing"><canvas id="canvas" aria-hidden="true"></canvas></div>'+columns[1]+'</div>'+
    '<figcaption><span>Global USD return ranks · Each line connects one asset</span><span class="mouseHint">Choose an asset for pool details ↗</span><span class="touchHint">Tap a line to trace it or a name for pool details.</span></figcaption></figure>'
}
function signCompact(value,period,rows=v.rows) {
  // Ties have the same competition rank. Include the selected benchmark.
  const rank=1+rows.filter(r=>r[period]<value).length+Number(s.base[period]<value)
  return '#'+String(rank).padStart(2,'0')
}
const hues={both:'#D6FA82',hour:'#54DBC4',day:'#B59AFF',neither:'#969EA9'}
function curvature(t){
  const mid=t.r.group==='both'?.52:.47,skew=.04*Math.sin(t.id*12.7)
  return [mid+skew,1-mid+skew]
}
function drawTracks(ctx,W,tracks,y0,y1,focus=null){
  const narrow=W<320
  const path=(a,b,l=.45,h=.55)=>{
    ctx.beginPath();ctx.moveTo(0,a)
    ctx.bezierCurveTo(W*l,a,W*h,b,W,b)
  }
  ctx.save()
  ctx.setLineDash([3,5]);ctx.strokeStyle='#94a6b55e';ctx.lineWidth=1;path(y0,y1);ctx.stroke();ctx.setLineDash([])
  for(const t of tracks){
    const {id,r,a,b}=t
    const [l,h]=curvature(t)
    const active=focus===id,dim=focus!==null&&!active,both=r.group==='both'
    const color=hues[r.group]
    const g=ctx.createLinearGradient(0,0,W,0)
    const tint=both?'#eeffb0':r.group==='day'?'#9476ee':r.group==='hour'?'#26b9ad':color
    const first=r.group==='day'||both,last=r.group==='hour'||both
    g.addColorStop(0,first?color:color+'88')
    g.addColorStop(.5,tint+(both?'ff':'be'))
    g.addColorStop(1,last?color:color+'88')
    const width=(narrow?.79:1)*(active?4.5:both?3.6:2.35)
    ctx.save()
    ctx.globalAlpha=dim?.12:active?1:r.group==='neither'?.55:1
    path(a,b,l,h)
    ctx.strokeStyle='#0e1014'
    ctx.lineWidth=width+(narrow?2:4)
    ctx.stroke()
    ctx.strokeStyle=active?color:g
    ctx.lineWidth=width
    if(active||both){
      ctx.shadowColor=color+'4d'
      ctx.shadowBlur=narrow?6:15
    }
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}
let monitor
function bindGraph(){
  if(monitor)monitor.disconnect()
  const canvas=$('#canvas'),ctx=canvas.getContext('2d'),plot=$('.plot')
  const rows=[...plot.querySelectorAll('.node')]
  let focus=null,tracks=[]

  function render(){
    const rect=canvas.getBoundingClientRect()
    const W=rect.width,H=rect.height
    if(!W||!H)return
    const scale=Math.min(3,Math.max(2,devicePixelRatio))
    canvas.width=W*scale;canvas.height=H*scale;ctx.scale(scale,scale)
    const center=el=>el.getBoundingClientRect().top-rect.top+el.getBoundingClientRect().height/2
    const y0=center($('.start .cut')),y1=center($('.end .cut'))
    tracks=v.rows.map(r=>{
      const id=s.rows.indexOf(r)
      const [left,right]=rows.filter(el=>+el.dataset.asset===id)
      return {id,r,left,right,a:center(left),b:center(right)}
    }).sort((a,b)=>(a.id===focus?10:a.r.group==='both'?1:0)-(b.id===focus?10:b.r.group==='both'?1:0))
    drawTracks(ctx,W,tracks,y0,y1,focus)
  }
  function mark(id){
    if(focus===id)return
    focus=id
    plot.classList.toggle('inspect',id!==null)
    rows.forEach(el=>el.classList.toggle('on',+el.dataset.asset===id))
    const r=s.rows[id],caption=$('figcaption span')
    caption.textContent=r?r.label+' · '+groupName[r.group]+' · '+(100*r.volume/v.total).toFixed(4)+'% of matched 24h turnover':'Global USD return ranks · Each line connects one asset'
    render()
  }
  rows.forEach(el=>{
    el.addEventListener('mouseenter',()=>mark(+el.dataset.asset))
    el.addEventListener('focus',()=>mark(+el.dataset.asset))
    el.addEventListener('blur',()=>mark(null))
    el.addEventListener('mouseleave',()=>mark(null))
  })
  function find(ev){
    const f=ev.offsetX/canvas.clientWidth
    let best=ev.pointerType==='touch'?20:12,id=null
    for(const t of tracks){
      const [l,h]=curvature(t)
      let low=0,high=1
      for(let i=0;i<12;i++){
        const z=(low+high)/2,k=1-z
        if(3*k*k*z*l+3*k*z*z*h+z*z*z<f) low=z
        else high=z
      }
      const d=Math.abs(ev.offsetY-(t.a+(t.b-t.a)*low*low*(3-2*low)))
      if(d<best){best=d;id=t.id}
    }
    return id
  }
  canvas.addEventListener('pointermove',ev=>{
    if(ev.pointerType==='touch')return
    const id=find(ev)
    mark(id)
    canvas.style.cursor=id!==null?'pointer':'default'
  })
  canvas.addEventListener('pointerleave',ev=>{if(ev.pointerType!=='touch')mark(null)})
  canvas.addEventListener('click',ev=>{
    const id=find(ev)
    if(ev.pointerType==='touch'&&focus!==id){mark(id);return}
    if(id!==null)detail(id)
    else mark(null)
  })

  monitor=new ResizeObserver(render)
  monitor.observe(canvas)
  render()
}
