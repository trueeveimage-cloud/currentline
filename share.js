// Hosted readers get a reproducible link. Local readers get a portable code.
function portable(){
  const hosted=['https:','http:'].includes(location.protocol)&&!/^localhost$|^127\.|^\[::1\]$|^0\.0\.0\.0$/i.test(location.hostname)
  return hosted?location.origin+location.pathname+code():code()
}
function copyText() {
  const full=tests.full
  const body=[
    'Currentline · Solana pool sample · '+stamp,
    (v.out.length?'Scenario excluding '+names(v.out)+'. ':'')+title().join(' ').trim()+' '+roster(),
    'Matched base assets · '+v.n+' · Same matched 24h Solana pool turnover in both windows.',
    '24h vs '+base+' · '+v.day.count+' ahead · '+pct(v.day.share)+' of turnover.\n1h vs '+base+' · '+v.hour.count+' ahead · '+pct(v.hour.share)+' of turnover.',
    ['day','both','hour','neither'].map(g=>groupName[g]+' · '+(names(v.groups[g])||'None')+' · '+weight(D.sum(v.groups[g]))+' of matched turnover').join('\n'),
    limit()+'. Ranked sample only. Global USD returns over overlapping periods, weighted by the same 24h volume. No chain-wide inference.'
  ]
  if(v.out.length){
    const who=v.gap>0?'1h':'24h'
    const order=v.gap===0?'The shares are tied.':'The '+who+' group '+(full.gap*v.gap>0?'still leads.':full.gap===0?'leads.':'now leads, reversing the full-set order.')
    body.splice(4,0,'The 24h share is '+(v.day.share>50?'above half.':v.day.share<50?'below half.':'exactly half.')+' '+order)
    body.push(shortBase()+' · '+full.pools+' pools · '+full.day.count+' and '+full.hour.count+' ahead.')
  }
  if(repeated)body.push(repeated)
  return [...body,sources,portable()===code()?'In the same edition, choose “Open a view code” and paste this code.\n'+code():portable()].join('\n\n')
}
function download(blob,ext) {
  if(!blob)throw Error('Export failed')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='Currentline-'+s.frame.end.slice(0,16).replace(':','')+'-'+base+(v.out.length?'-scenario':'')+'.'+ext
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  $('#feedback').textContent='Download requested. Check your downloads.'
}
async function copyFrom(el,what) {
  try {
    await navigator.clipboard.writeText(el.value)
    $('#feedback').textContent=what+' copied.'
  } catch {
    el.focus();el.select()
    $('#feedback').textContent=what+' selected. Use your device’s Copy command.'
  }
}
function share(){
  const hosted=portable()!==code(),kind=hosted?'link':'view code'
  show('Share this comparison','<p class="small">'+(hosted?'The link opens this exact capture, benchmark and set of exclusions.':'Open the same edition and choose “Open a view code” at the foot of the page. Local file paths stay private.')+'</p>'+
    '<input type="text" id="link" aria-label="Exact '+kind+'" readonly><div class="actions"><button id="copyLink" class="primary">Copy '+kind+'</button><button id="copy" class="outline">Copy brief</button><button id="png" class="outline">Save PNG</button><button id="save" class="outline">Save text</button></div>'+
    '<p role="status" id="feedback"></p><textarea id="briefText" aria-label="Sourced comparison" readonly></textarea>')
  $('#link').value=portable()
  $('#briefText').value=copyText()
  $('#copy').onclick=()=>copyFrom($('#briefText'),'Brief')
  $('#copyLink').onclick=()=>copyFrom($('#link'),hosted?'Link':'View code')
  $('#save').onclick=()=>download(new Blob([$('#briefText').value],{type:'text/plain;charset=utf-8'}),'txt')
  $('#png').onclick=async()=>{
    try{await document.fonts.ready;await card()}catch{$('#feedback').textContent='Chart export unavailable. You can still save the text.'}
  }
}
function loadCode(){
  show('Open a view code','<p>Paste a Currentline link or code from a saved comparison. The same edition must be available in this copy.</p><form><input type="text" id="code" aria-label="Currentline link or code" required autocomplete="off"><div class="actions"><button class="primary">Check and open</button></div></form><p role="status" id="feedback"></p>')
  $('#code').focus()
  $('dialog form').onsubmit=e=>{
    e.preventDefault()
    const value=$('#code').value.trim(),hash=value.slice(value.indexOf('#'))
    try{
      const next=P.parse(hash,data)
      modal.close()
      change(next,null,true)
    }catch(error){$('#feedback').textContent=error.message+' No changes made.'}
  }
}
async function card(){
  const c=document.createElement('canvas'),g=c.getContext('2d')
  const ink='#f3f3f0',grey='#b4bcc8',paper='#0e1014',rule='#30343c'
  const W=1440,L=68,R=W-L
  const lines=[]
  g.font='600 28px Manrope'
  if(v.out.length){
    let label='Without'
    for(const word of names(v.out).split(' ')){
      if(g.measureText(label+' '+word).width>R-L){lines.push(label);label=word}
      else label+=' '+word
    }
    lines.push(label)
  }
  const header=420+lines.length*40,rowH=50
  const bottom=header+(v.n+1)*rowH
  const height=bottom+440+(v.out.length?51:0)+(repeated?42:0)
  c.width=W;c.height=height
  function write(txt,x,y,size,weight=550,color=ink,align='left',limit=1304,font='Manrope'){
    g.font=(font==='Instrument'?'italic ':'')+weight+' '+size+'px '+font+', Arial'
    g.fillStyle=color;g.textAlign=align;g.fillText(txt,x,y,limit)
  }
  const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)}
  const line=y=>rect(L,y,R-L,2,rule)
  const dot=(x,y,color,r=6)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  rect(0,0,W,height,paper)
  g.save();g.translate(L,45);g.scale(1.35,1.35);g.lineWidth=2.6;g.strokeStyle=hues.both
  g.stroke(new Path2D($('.brand path').getAttribute('d')));g.restore()
  write('Currentline',L+75,79,43,760)
  write('Solana     /     '+stamp,R,76,28,550,grey,'right')
  line(115)
  lines.forEach((l,i)=>write(l,L,162+i*40,28,600,hues.both))
  let y=lines.length*40
  const [head,tail]=title()
  g.letterSpacing='-2.2px'
  write(head,L,y+210,77,520)
  write(tail||'No assets ahead.',L,y+304,98,400,hues.both,'left',1304,'Instrument')
  g.letterSpacing='0px'
  write('24h rank',L,y+390,28,680)
  write('1h rank',R,y+390,28,680,ink,'right')
  for(const [x,key,label] of [[342,'both','Beat '+base+' in both'],[620,'day','24h only'],[811,'hour','1h only'],[976,'neither','Neither']]){
    dot(x,y+382,hues[key],7);write(label,x+20,y+390,23,550,grey)
  }
  line(header-7)
  const coords=['rank24','rank1'].map(period=>{
    const col=rankData(period),order=col.values.slice()
    order.splice(col.win,0,null)
    return new Map(order.map((r,i)=>[r,header+rowH*(i+.58)]))
  })
  const tracks=v.rows.map(r=>({id:s.rows.indexOf(r),r,a:coords[0].get(r),b:coords[1].get(r)}))
    .sort((a,b)=>Number(a.r.group==='both')-Number(b.r.group==='both'))
  const from=390,to=W-from
  g.save();g.translate(from,0);drawTracks(g,to-from,tracks,coords[0].get(null),coords[1].get(null));g.restore()
  coords.forEach((map,i)=>{
    const period=i?'rank1':'rank24'
    for(const [r,Y] of map){
      const value=(r||s.base)[period],color=r?hues[r.group]:grey
      const left=!i,ahead=value<s.base[period]
      write(r?r.label:base,left?L:R,Y+9,24,700,r?.group==='both'?color:ahead?ink:grey,left?'left':'right',150)
      write(signCompact(value,period),left?from-18:to+18,Y+8,22,400,ahead?color:grey,left?'right':'left',142,'Plex')
      if(r)dot(left?from:to,Y,color,5)
    }
  })
  line(bottom+20)
  y=bottom+75
  write('Share of matched 24h turnover',L,y,32,650)
  write('Shared in lime   /   Tick at 50%',R,y,23,500,grey,'right')
  for(const k of ['day','hour']){
    y+=66
    write((k==='day'?'24h':'1h')+' · '+v[k].count+' ahead',L,y,28,650)
    write(pct(v[k].share),R,y,35,670,ink,'right')
    const width=865,common=width*D.sum(v.groups.both)/v.total
    rect(335,y-24,width,26,'#282c32');rect(335,y-24,common,26,hues.both)
    rect(335+common,y-24,width*v[k].share/100-common,26,hues[k])
    rect(335+width/2,y-31,3,40,ink)
  }
  if(v.out.length){y+=53;write(shortBase(),L,y,25,550,hues.both)}
  line(y+34)
  write(v.n+' matched '+(v.n===1?'asset':'assets')+' · '+limit(),L,y+87,29,640)
  write('Global USD return ranks in overlapping windows. Ranked sample only.',L,y+130,25,500,grey)
  if(repeated)write('Both captures report identical one-hour returns.',L,y+171,25,500,grey)
  write('Powered by Coingecko API · On-chain data provided by GeckoTerminal',L,c.height-44,24,580)
  download(await new Promise(resolve=>c.toBlob(resolve)),'png')
}

