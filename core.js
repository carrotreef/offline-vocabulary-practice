'use strict';
(function(root,make){
  const api=make();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.StudyCore=api;
})(globalThis, function(){
  const DAY=24*60*60*1000, DELAYS=[3,7,15,30];
  const norm=s=>String(s).trim().toLowerCase().replace(/\u2019/g,"'").replace(/\s+/g,' ');
  function validate(rows){
    if(!Array.isArray(rows)||!rows.length||rows.length>30000) throw Error('词表必须有 1–30000 个词。');
    const seen=new Set();
    return rows.map(row=>{
      if(!Array.isArray(row)||row.length<2||row.length>4||row.some(x=>typeof x!=='string'||x.length>2000)) throw Error('每行必须为 2–4 列文本。');
      const a=[row[0].trim(),row[1].trim(),(row[2]||'').trim(),(row[3]||'').trim()];
      const word=norm(a[0]);if(!word||!a[1]||seen.has(word))throw Error('单词和释义不能为空，且不得重复。');
      if(/[\u0000-\u001f\u007f]/.test(a.join('')))throw Error('不允许控制字符。');
      seen.add(word);return a;
    });
  }
  const parseTSV=s=>validate(String(s).replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split('\t')));
  const newProgress=n=>Array.from({length:n},()=>({status:0,streak:0,due:0}));
  function validProgress(p,n){
    if(!Array.isArray(p)||p.length!==n)return false;
    return p.every(x=>x && typeof x==='object' && !Array.isArray(x) && Object.keys(x).sort().join(',')==='due,status,streak' &&
      [0,1,2,3].includes(x.status)&&Number.isSafeInteger(x.due)&&x.due>=0&&x.due<=8640000000000000&&
      Number.isInteger(x.streak)&& (x.status===3?x.streak>=1&&x.streak<=4:x.streak===0)&&
      (x.status===0?x.due===0:x.due>0));
  }
  function rate(previous,score,now){
    if(![1,2,3].includes(score)||!Number.isSafeInteger(now)||now<=0||now>8640000000000000-30*DAY)throw Error('评级或时间无效');
    const streak=score===3?Math.min(4,(previous.status===3?previous.streak:0)+1):0;
    const delay=score===1?10*60*1000:score===2?DAY:DELAYS[streak-1]*DAY;
    return {status:score,streak,due:now+delay};
  }
  function queue(p,mode,now,random=Math.random){
    const ids=p.map((_,i)=>i).filter(i=>mode==='due'?p[i].due>0&&p[i].due<=now:mode==='new'?p[i].status===0:mode==='weak'?[1,2].includes(p[i].status):true);
    if(mode==='due')ids.sort((i,j)=>p[i].due-p[j].due||i-j);
    else for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
    return ids.slice(0,20);
  }
  async function fingerprint(rows,subtle){
    const hash=await subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(validate(rows))));
    return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  }
  function exportProgress(book,data){
    if(!/^[a-f0-9]{64}$/.test(book)||!validProgress(data,data.length))throw Error('进度无效');
    return JSON.stringify({version:1,book,progress:data});
  }
  function importProgress(text,book,n){
    if(String(text).length>10*1024*1024)throw Error('备份过大');
    const obj=JSON.parse(text);
    if(!obj||obj.version!==1||obj.book!==book||!validProgress(obj.progress,n)) throw Error('备份与当前词表不匹配');
    return obj.progress.map(x=>({...x}));
  }
  function counts(p,now){return {fresh:p.filter(x=>x.status===0).length,weak:p.filter(x=>x.status===1||x.status===2).length,known:p.filter(x=>x.status===3).length,due:p.filter(x=>x.due>0&&x.due<=now).length};}
  function weakCSV(rows,p){
    const esc=v=>'"'+String(v).replace(/^\s*[=+\-@]/,m=>"'"+m).replace(/"/g,'""')+'"';
    return ['word,meaning,pronunciation,example',...rows.filter((_,i)=>[1,2].includes(p[i].status)).map(r=>r.map(esc).join(','))].join('\r\n');
  }
  return {DAY,norm,validate,parseTSV,newProgress,validProgress,rate,queue,fingerprint,exportProgress,importProgress,counts,weakCSV};
});
