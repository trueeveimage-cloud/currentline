// One common cohort. Neither window can admit a row without the other.
(function(root) {
  'use strict'
  const D=typeof module==='object'?require('./study.js'):root.Desk
  const {sum}=D
  const matched=D.study
  function result(sample,ids=[]) {
    const remove=new Set(ids)
    const rows=sample.rows.filter(r=>!remove.has(r.id))
    const out=sample.rows.filter(r=>remove.has(r.id))
    if(remove.size!==ids.length||out.length!==remove.size) throw Error('Unknown or repeated exclusion')
    const total=sum(rows)
    if(!total)return null
    const groups={day:[],hour:[],both:[],neither:[]}
    for(const r of rows) groups[r.group].push(r)
    function side(key) {
      const winners=[...groups.both,...groups[key]]
      return {count:winners.length,amount:sum(winners),share:sum(winners)*100/total}
    }
    const day=side('day'),hour=side('hour')
    const diff=sum(groups.hour)-sum(groups.day)
    return {rows,out,groups,total,day,hour,gap:100*diff/total,n:rows.length,
      pools:rows.reduce((n,r)=>n+r.citations.length,0),coverage:total*100/sample.all}
  }
  function challenges(sample) {
    const full=result(sample)
    const change=full.gap>0?'hour':'day'
    const single=sample.rows.map(r=>({row:r,view:result(sample,[r.id])}))
    // An ID in both (or neither) leaves the numerator difference unchanged.
    // The k heaviest exclusive rows on the leading side give the greatest
    // possible reduction in that difference for any k omissions.
    const path=[], remove=[]
    if(full.gap!==0 && full.groups[change==='hour'?'day':'hour'].some(r=>r.volume>0)) {
      for(const row of full.groups[change]) {
        remove.push(row.id)
        const view=result(sample,remove)
        if(!view)break
        path.push({row,view})
        if(view.gap*full.gap<0)break
      }
    }
    const reverse=path.length&&path.at(-1).view.gap*full.gap<0?remove:[]
    return {full,single,path,reverse}
  }
  // Edition check for accidental replacement. This is not a digital signature.
  function edition(frame) {
    const s=JSON.stringify(frame)
    let a=2166136261,b=1
    for(let i=0;i<s.length;i++){
      a=Math.imul(a^s.charCodeAt(i),16777619)
      b=Math.imul(b,33)^s.charCodeAt(i)
    }
    return Date.parse(frame.end).toString(36)+'-'+(a>>>0).toString(36)+'-'+(b>>>0).toString(36)
  }
  function code(frame,bench,ids) {
    return '#article1/'+edition(frame)+'/'+bench+'/24h+1h/'+(ids.length?ids.map(encodeURIComponent).join(','):'-')
  }
  function parse(hash,frames) {
    const [version,stamp,bench,windows,list,...extra]=hash.split('/')
    if(version!=='#article1'||windows!=='24h+1h'||!list||extra.length||!D.benchmarks.includes(bench))throw Error('Invalid comparison code')
    const index=frames.findIndex(f=>edition(f)===stamp)
    if(index<0)throw Error('The saved snapshot is missing or has changed.')
    const ids=list==='-'?[]:list.split(',').map(decodeURIComponent)
    if(!result(matched(frames[index],bench),ids))throw Error('No eligible turnover in this view')
    return {index,bench,ids}
  }
  const api={matched,result,challenges,edition,code,parse}
  if(typeof module==='object')module.exports=api
  else root.Pair=api
})(globalThis)
