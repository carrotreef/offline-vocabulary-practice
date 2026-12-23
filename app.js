'use strict';
const C=StudyCore, $=id=>document.getElementById(id);
let book=null,rows=[],state=[],q=[],cursor=0,history=[],revealed=false,spelling=false,mode='new',generation=0,customRows=null;
const message=s=>{$('status').textContent=s;};
const current=()=>q[cursor];
const storeKey=()=> 'offline-vocab-v1:'+book;
function save(){
  if(!book)return;
  try {localStorage.setItem(storeKey(),C.exportProgress(book,state));}
  catch {message('浏览器未允许本地保存，请及时手动备份。');}
}
function loadQueue(m) {mode=m;q=C.queue(state,m,Date.now());cursor=0;history=[];revealed=false;spelling=false;$('feedback').textContent='';draw();}
async function loadBook(input){
  const stamp=++generation;
  try {
    const deck=C.validate(input);
    if(!globalThis.crypto?.subtle)throw Error('请从本机 HTTP 服务打开，以使用词表校验。');
    const key=await C.fingerprint(deck,crypto.subtle);
    if(stamp!==generation)return;
    rows=deck;book=key;state=C.newProgress(rows.length);
    try{const raw=localStorage.getItem(storeKey());if(raw)state=C.importProgress(raw,key,rows.length);}
    catch{message('已有进度无法验证，未覆盖原备份。');}
    loadQueue(C.counts(state,Date.now()).due?'due':'new');
  }catch(e){message(e.message);}
}
function drawNotebook(){
  const pattern=$('query').value.trim().toLowerCase();
  const items=rows.flatMap((a,i)=>[1,2].includes(state[i].status)&&a.slice(0,2).join(' ').toLowerCase().includes(pattern)?[a]:[]);
  $('weakList').replaceChildren(...items.slice(0,200).map(a=>{const n=document.createElement('li');n.textContent=a[0]+' — '+a[1];return n;}));
}
function draw(){
  const ct=C.counts(state,Date.now()),i=current(),row=rows[i];
  $('counts').textContent='词库 '+rows.length+' · 未测 '+ct.fresh+' · 生词 '+ct.weak+' · 已认识 '+ct.known+' · 到期 '+ct.due;
  $('round').textContent=row?mode+' · '+(cursor+1)+' / '+q.length:'本组已完成或为空';
  $('progress').max=q.length||1;$('progress').value=cursor;
  $('word').textContent=row?(spelling&&!revealed?'拼写练习':row[0]):'准备下一组';
  $('pronunciation').textContent=row&&revealed?row[2]:'';
  $('meaning').textContent=row?(revealed||spelling?row[1]:'先回忆释义，再查看答案。'):'请选择练习模式。';
  $('example').textContent=row&&revealed?row[3]:'';
  $('spellBox').hidden=!spelling||revealed||!row;
  for(const id of ['again','hard','known'])$(id).disabled=!row||!revealed;
  for(const id of ['flip','spell'])$(id).disabled=!row;
  $('speak').disabled=!row||spelling&&!revealed;
  $('undo').disabled=!history.length;
  $('flip').textContent=revealed?'隐藏释义':'查看释义';
  drawNotebook();
}
function mark(score){
  const i=current();if(i===undefined)return;
  history.push({i,previous:{...state[i]},cursor});
  state[i]=C.rate(state[i],score,Date.now());cursor++;revealed=false;spelling=false;save();draw();
}
$('flip').onclick=()=>{revealed=!revealed;spelling=false;draw();};
$('spell').onclick=()=>{spelling=true;revealed=false;$('answer').value='';$('feedback').textContent='';draw();$('answer').focus();};
$('check').onclick=()=>{
  const i=current();if(!spelling||revealed||i===undefined)return;
  const input=$('answer').value;
  if(!input.trim()){message('请输入单词。');return;}
  const correct=C.norm(rows[i][0])===C.norm(input);
  $('feedback').textContent=correct?'拼写正确！':'正确答案：'+rows[i][0];
  mark(correct?3:1);
};
$('answer').addEventListener('keydown',e=>{if(e.key==='Enter')$('check').click();});
for(const [id,score] of [['again',1],['hard',2],['known',3]])$(id).onclick=()=>{if(revealed)mark(score);};
for(const id of ['new','due','weak','all'])$(id).onclick=()=>loadQueue(id);
$('undo').onclick=()=>{const last=history.pop();if(!last)return;state[last.i]=last.previous;cursor=last.cursor;revealed=true;spelling=false;save();draw();};
$('query').oninput=drawNotebook;
$('speak').onclick=()=>{
  const row=rows[current()];if(!row||spelling&&!revealed)return;
  const synth=globalThis.speechSynthesis;
  const local=synth?.getVoices().find(v=>v.localService===true&&/^en(?:-|$)/i.test(v.lang));
  if(!local||typeof SpeechSynthesisUtterance!=='function'){message('未找到浏览器报告的本地英语语音；不会调用网络语音。');return;}
  const utterance=new SpeechSynthesisUtterance(row[0]);utterance.voice=local;utterance.lang=local.lang;
  synth.cancel();synth.speak(utterance);
};
function download(name,text,type){
  const href=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement('a');a.download=name;a.href=href;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
$('backup').onclick=()=>{if(book)download('vocabulary-progress.json',C.exportProgress(book,state),'application/json');};
$('exportWeak').onclick=()=>download('weak-words.csv','\uFEFF'+C.weakCSV(rows,state),'text/csv');
$('restore').onclick=()=>$('backupFile').click();
$('backupFile').onchange=async e=>{
  const f=e.target.files?.[0];if(!f||!book)return;
  const old=book;
  try {if(f.size>10*1024*1024)throw Error('备份过大');
    const p=C.importProgress(await f.text(),old,rows.length);
    if(old!==book)throw Error('词书已切换，请重试。');
    if(confirm('用该备份替换当前词书进度？')){state=p;save();loadQueue('due');}
  }catch(err){message(err.message);}finally{e.target.value='';}
};
$('importDeck').onclick=()=>$('deckFile').click();
$('deckFile').onchange=async e=>{
  const f=e.target.files?.[0];if(!f)return;
  try {if(f.size>10*1024*1024)throw Error('词表过大');
    customRows=C.parseTSV(await f.text());$('books').options[2].disabled=false;$('books').value='2';await loadBook(customRows);
  }catch(err){message(err.message);}finally{e.target.value='';}
};
$('books').onchange=()=>loadBook($('books').value==='2'?customRows:SAMPLE_BOOKS[Number($('books').value)].rows);
setInterval(()=>{if(book)draw();},60000);
const ready=loadBook(SAMPLE_BOOKS[0].rows);
