'use strict';
const C=StudyCore, $=id=>document.getElementById(id);
let book=null,rows=[],state=[],q=[],cursor=0,history=[],revealed=false,practice='',mode='new',generation=0,customRows=null;
let meta=defaults(), cachePresent=false, cacheKey=null, activeCustom=false;
const DECK_CACHE="offline-vocab-custom-deck-v1", CACHE_LIMIT=1024*1024;
const message=s=>{$('status').textContent=s;};
const current=()=>q[cursor];
const storeKey=()=> 'offline-vocab-v2:'+book;
const native=()=>globalThis.NativeStudy;
const modeNames={new:'新词',due:'到期复习',weak:'错词巩固',all:'全部随机',stars:'收藏练习'};
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function defaults(){return {stars:[],daily:{},goal:20,adaptive:false};}
function cleanMeta(raw,n){
  const m=defaults();
  if(!raw||typeof raw!=='object')return m;
  if(Number.isInteger(raw.goal)&&raw.goal>=5&&raw.goal<=500)m.goal=raw.goal;
  m.adaptive=raw.adaptive===true;
  if(Array.isArray(raw.stars))m.stars=[...new Set(raw.stars.filter(i=>Number.isInteger(i)&&i>=0&&i<n))].slice(0,n);
  if(raw.daily&&typeof raw.daily==='object'){
    for(const day of Object.keys(raw.daily).sort().slice(-366)){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(day))continue;
      const d=raw.daily[day],a={flash:0,spell:0,listen:0,correct:0};
      if(d&&typeof d==='object')for(const k of Object.keys(a))if(Number.isSafeInteger(d[k])&&d[k]>=0&&d[k]<=1000000)a[k]=d[k];
      a.correct=Math.min(a.correct,a.spell+a.listen);m.daily[day]=a;
    }
  }
  return m;
}
function backupText(){
  const p=JSON.parse(C.exportProgress(book,state));
  return JSON.stringify({...p,version:2,meta:cleanMeta(meta,rows.length)});
}
function decodeBackup(text,key,n){
  if(String(text).length>10*1024*1024)throw Error('备份过大');
  const p=JSON.parse(text);
  if(!p||![1,2].includes(p.version))throw Error('不支持的备份版本');
  return {progress:C.importProgress(JSON.stringify({...p,version:1}),key,n),meta:cleanMeta(p.meta,n)};
}
function save(){
  if(!book)return;
  try {localStorage.setItem(storeKey(),backupText());}
  catch {message('浏览器未允许本地保存，请及时备份。');}
}
function loadQueue(m) {
  mode=m;
  if(m==='stars'){
    const indices=meta.stars.slice();
    for(let i=indices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]];}
    q=indices.slice(0,20);
  }else q=C.queue(state,m,Date.now());
  cursor=0;history=[];revealed=false;practice='';$('feedback').textContent='';draw();
}
async function loadBook(input,isCustom=false){
  const stamp=++generation;
  activeCustom=false;updateCacheControls();
  try {
    const deck=C.validate(input);
    if(!globalThis.crypto?.subtle)throw Error('当前浏览环境不支持安全词表校验。');
    const key=await C.fingerprint(deck,crypto.subtle);
    if(stamp!==generation)return false;
    rows=deck;book=key;activeCustom=isCustom;state=C.newProgress(rows.length);meta=defaults();
    try{
      const old=localStorage.getItem('offline-vocab-v1:'+book);
      const raw=localStorage.getItem(storeKey())||old;
      if(raw){const p=decodeBackup(raw,key,rows.length);state=p.progress;meta=p.meta;}
    }catch{message('已有进度无法验证，未读取旧记录。');}
    loadQueue(C.counts(state,Date.now()).due?'due':'new');
    return true;
  }catch(e){message(e.message);return false;}
}
function updateCacheControls(){
  $('rememberDeck').disabled=!activeCustom||cacheKey===book;
  $('forgetDeck').disabled=!cachePresent;
  $('deckCacheStatus').textContent=cacheKey===book&&activeCustom?'词书已保存在本机，下次自动恢复。':
    cachePresent?'本机有已保存的自定义词书。':'自定义词书默认不保存；可选择记住。';
}
$('rememberDeck').onclick=()=>{
  if(!activeCustom||!book)return;
  try{
    const value=JSON.stringify({version:1,book,rows});
    if(value.length>CACHE_LIMIT)throw Error('Deck cache limit');
    if(cachePresent&&cacheKey!==book&&!confirm('替换已保存的词书？学习进度不受影响。'))return;
    localStorage.setItem(DECK_CACHE,value);
    cachePresent=true;cacheKey=book;updateCacheControls();
    message('已保存词书。');
  }catch{message('词书未保存：存储空间不足或词书过大，可以下次重新导入。');}
};
$('forgetDeck').onclick=()=>{
  if(!cachePresent||!confirm('清除本机保存的词书？学习进度和原始文件不会删除。'))return;
  try{localStorage.removeItem(DECK_CACHE);cachePresent=false;cacheKey=null;updateCacheControls();message('已忘记词书。');}
  catch{message('清除失败。');}
};
function drawNotebook(){
  const pattern=$('query').value.trim().toLowerCase(),filter=$('notebookFilter').value||'weak';
  const items=rows.flatMap((a,i)=>(filter==='stars'?meta.stars.includes(i):filter==='all'||[1,2].includes(state[i].status))&&a.slice(0,2).join(' ').toLowerCase().includes(pattern)?[a]:[]);
  $('weakList').replaceChildren(...items.slice(0,200).map(a=>{const n=document.createElement('li');n.textContent=a[0]+' — '+a[1];return n;}));
}
function draw(){
  const ct=C.counts(state,Date.now()),i=current(),row=rows[i];
  $('counts').textContent='词库 '+rows.length+' · 未测 '+ct.fresh+' · 生词 '+ct.weak+' · 已认识 '+ct.known+' · 到期 '+ct.due;
  $('round').textContent=row?modeNames[mode]+' · '+(cursor+1)+' / '+q.length:'本组已完成或为空';
  $('progress').max=q.length||1;$('progress').value=cursor;
  $('word').textContent=row?(practice&&!revealed?practice==='listen'?'听写练习':'拼写练习':row[0]):'准备下一组';
  $('pronunciation').textContent=row&&revealed?row[2]:'';
  $('meaning').textContent=row?(revealed||practice==='spell'?row[1]:practice==='listen'?'听发音，输入英文词。':'先回忆释义，再查看答案。'):'请选择练习模式。';
  $('example').textContent=row&&revealed?row[3]:'';
  $('spellBox').hidden=!practice||revealed||!row;
  $('answerLabel').textContent=practice==='listen'?'按本地发音输入英文单词':'按中文释义输入英文单词';
  for(const id of ['again','hard','known'])$(id).disabled=!row||!revealed;
  for(const id of ['flip','spell','listen','favorite'])$(id).disabled=!row;
  $('speak').disabled=!row||practice==='spell'&&!revealed;
  $('undo').disabled=!history.length;
  $('flip').textContent=revealed?'隐藏释义':'查看释义';
  $('favorite').textContent=row&&meta.stars.includes(i)?'★ 已收藏':'☆ 收藏';
  $('stars').disabled=!meta.stars.length;
  $('goal').value=String(meta.goal);$('adaptive').checked=meta.adaptive;
  const d=meta.daily[today()]||{flash:0,spell:0,listen:0,correct:0};
  const total=d.flash+d.spell+d.listen;
  $('daily').textContent='今日 '+total+' / '+meta.goal+' · 闪卡 '+d.flash+' · 默写 '+d.spell+' · 听写 '+d.listen+' · 拼/听写正确 '+d.correct;
  $('dailyBar').max=meta.goal;$('dailyBar').value=Math.min(total,meta.goal);
  $('advice').textContent=total>=meta.goal?'今日目标已完成，可以轻量复习。':ct.due?'建议先完成到期复习，再学新词。':ct.weak?'建议先巩固薄弱词，再推进新词。':'按计划进行新词练习。';
  $('lastSeven').textContent=Object.keys(meta.daily).sort().slice(-7).map(day=>{const x=meta.daily[day];return day.slice(5)+'：'+(x.flash+x.spell+x.listen)+' 题';}).join(' · ')||'还没有本周学习记录。';
  drawNotebook();updateCacheControls();
}
function mark(score,kind='flash',correct=false){
  const i=current();if(i===undefined)return;
  const day=today(),now=Date.now();
  const previous={...state[i]},oldDaily=meta.daily[day]?{...meta.daily[day]}:null;
  history.push({i,previous,cursor,day,oldDaily,practice});
  const next=C.rate(previous,score,now);
  if(meta.adaptive&&score===3&&[1,2].includes(previous.status))next.due=now+Math.floor((next.due-now)*0.75);
  state[i]=next;
  const d=meta.daily[day]||{flash:0,spell:0,listen:0,correct:0};
  d[kind]++;if(correct&&kind!=='flash')d.correct++;meta.daily[day]=d;
  cursor++;revealed=false;practice='';save();draw();
}
$('flip').onclick=()=>{revealed=!revealed;practice='';draw();};
function beginPractice(kind){
  if(current()===undefined)return;
  practice=kind;revealed=false;$('answer').value='';$('feedback').textContent='';draw();$('answer').focus();
  if(kind==='listen')playVoice();
}
$('spell').onclick=()=>beginPractice('spell');
$('listen').onclick=()=>beginPractice('listen');
$('check').onclick=()=>{
  const i=current();if(!practice||revealed||i===undefined)return;
  const input=$('answer').value;
  if(!input.trim()){message('请输入单词。');return;}
  const correct=C.norm(rows[i][0])===C.norm(input),kind=practice;
  $('feedback').textContent=correct?'拼写正确！':'正确答案：'+rows[i][0];
  mark(correct?3:1,kind,correct);
};
$('answer').addEventListener('keydown',e=>{if(e.key==='Enter')$('check').click();});
for(const [id,score] of [['again',1],['hard',2],['known',3]])$(id).onclick=()=>{if(revealed)mark(score);};
for(const id of ['new','due','weak','all','stars'])$(id).onclick=()=>loadQueue(id);
$('undo').onclick=()=>{
  const last=history.pop();if(!last)return;
  state[last.i]=last.previous;if(last.oldDaily)meta.daily[last.day]=last.oldDaily;else delete meta.daily[last.day];
  cursor=last.cursor;revealed=true;practice='';save();draw();
};
$('favorite').onclick=()=>{const i=current();if(i===undefined)return;meta.stars=meta.stars.includes(i)?meta.stars.filter(x=>x!==i):[...meta.stars,i];save();draw();};
$('goal').onchange=()=>{const val=Number($('goal').value);if(Number.isInteger(val)&&val>=5&&val<=500){meta.goal=val;save();}draw();};
$('adaptive').onchange=()=>{meta.adaptive=$('adaptive').checked===true;save();};
$('query').oninput=$('notebookFilter').onchange=drawNotebook;
function playVoice(){
  const row=rows[current()];if(!row||practice==='spell'&&!revealed)return;
  const dialect=$('dialect').value==='UK'?'UK':'US',slow=$('slowVoice').checked===true;
  if(native()?.speak){native().speak(row[0],dialect,slow);return;}
  const synth=globalThis.speechSynthesis;
  const local=synth?.getVoices().find(v=>v.localService===true&&
    new RegExp('^en-'+(dialect==='UK'?'GB':'US')+'$','i').test(v.lang));
  if(!local||typeof SpeechSynthesisUtterance!=='function'){message('未找到对应本地英语语音；不会调用网络语音。');return;}
  const utterance=new SpeechSynthesisUtterance(row[0]);utterance.voice=local;utterance.lang=local.lang;utterance.rate=slow?0.67:0.92;
  synth.cancel();synth.speak(utterance);
}
$('speak').onclick=playVoice;
function download(kind,name,text,type){
  if(native()?.export){native().export(kind,text);return;}
  const href=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement('a');a.download=name;a.href=href;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
$('backup').onclick=()=>{if(book)download('backup','vocabulary-progress.json',backupText(),'application/json');};
$('exportWeak').onclick=()=>download('csv','weak-words.csv','\uFEFF'+C.weakCSV(rows,state),'text/csv');
async function receive(kind,text){
  try{
    if(kind==='backup'){
      if(!book)return;
      const p=decodeBackup(text,book,rows.length);
      if(confirm('用该备份替换当前词书进度？')){state=p.progress;meta=p.meta;save();loadQueue('due');}
    }else if(kind==='deck'){
      customRows=C.parseTSV(text);$('books').options[2].disabled=false;$('books').value='2';await loadBook(customRows,true);
    }
  }catch(err){message(err.message);}
}
globalThis.StudyFiles={receive};
$('restore').onclick=()=>{if(native()?.pick)native().pick('backup');else $('backupFile').click();};
$('backupFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>10*1024*1024)throw Error('备份过大');await receive('backup',await f.text());}catch(err){message(err.message);}finally{e.target.value='';}};
$('importDeck').onclick=()=>{if(native()?.pick)native().pick('deck');else $('deckFile').click();};
$('deckFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>10*1024*1024)throw Error('词表过大');await receive('deck',await f.text());}catch(err){message(err.message);}finally{e.target.value='';}};
$('books').onchange=()=>{const custom=$('books').value==='2';return loadBook(custom?customRows:SAMPLE_BOOKS[Number($('books').value)].rows,custom);};
const passages=[
 {title:'A small library experiment',text:'The neighborhood library used to arrange all new books by arrival date. After a month, the librarians noticed that regular visitors often missed books related to their interests. They tested a small display organized around changing themes. Each theme combined fiction, short articles and practical guides. The staff tracked only the number of borrowed books, not the identities of visitors. Borrowing increased for the displayed titles, although the team could not tell whether the display itself or the recent holiday caused the change. They decided to repeat the experiment during an ordinary month.',question:'Why will the staff repeat the experiment?',options:['To collect visitors’ identities.','To check whether the result survives a different period.','To remove fiction from the display.'],correct:1,why:'原文说节日可能影响结果，因此需要在平常月份重复实验。'},
 {title:'Measuring a rooftop garden',text:'A student group planted a rooftop garden to study urban temperature. They placed two thermometers in similar positions, one beside the plants and one beside a bare surface. Every afternoon they recorded both readings and the weather. The planted area was sometimes cooler, but the difference nearly disappeared on cloudy days. Rather than claiming that gardens always reduce temperatures, the group reported the average difference for each weather condition. They also noted that a single roof could not represent an entire city.',question:'What makes the conclusion careful?',options:['It compares conditions and acknowledges limited coverage.','It assumes all roofs have the same temperature.','It ignores measurements on cloudy days.'],correct:0,why:'分天气条件报告，并说明一个屋顶不足以代表整座城市。'}
];
let readingIndex=0;
function readPassage(){const x=passages[readingIndex];$('readingTitle').textContent=x.title;$('readingText').textContent=x.text;$('readingQuestion').textContent=x.question;$('readingAnswer').textContent='';$('readingOptions').replaceChildren(...x.options.map((opt,i)=>{const b=document.createElement('button');b.textContent=opt;b.onclick=()=>{$('readingAnswer').textContent=(i===x.correct?'正确。':'再读一遍。')+x.why;};return b;}));}
$('nextReading').onclick=()=>{readingIndex=(readingIndex+1)%passages.length;readPassage();};
readPassage();
setInterval(()=>{if(book)draw();},60000);
async function start(){
  try{
    const saved=localStorage.getItem(DECK_CACHE);
    if(saved!==null&&saved!==undefined){
      cachePresent=true;
      if(saved.length>CACHE_LIMIT)throw Error('Deck cache limit');
      const item=JSON.parse(saved);
      if(item.version!==1)throw Error('Deck cache version');
      const deck=C.validate(item.rows),key=await C.fingerprint(deck,crypto.subtle);
      if(key!==item.book)throw Error('Deck cache fingerprint');
      cacheKey=key;customRows=deck;$('books').options[2].disabled=false;$('books').value='2';
      return loadBook(deck,true);
    }
  }catch{message('本地词书无法校验，已加载示例词书。');}
  $('books').value='0';return loadBook(SAMPLE_BOOKS[0].rows);
}
const ready=start();
