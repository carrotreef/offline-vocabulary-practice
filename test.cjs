'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),{webcrypto}=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const C=require('./core.js');
const rows=C.parseTSV('word\t词\twɜːd\tA word.\nother\t其他\t\t');
test('TSV validation and duplicate/control rejection',()=>{assert.equal(rows.length,2);assert.throws(()=>C.parseTSV('word\t词\nWORD\t另一个'));assert.throws(()=>C.parseTSV('bad'));assert.throws(()=>C.validate([['x','bad\u0000']]));});
test('intervals reset and due order',()=>{const t=1_000_000,p=C.newProgress(2);let x=p[0];for(const days of [3,7,15,30,30]){x=C.rate(x,3,t);assert.equal(x.due-t,days*C.DAY);}x=C.rate(x,1,t);assert.equal(x.streak,0);assert.equal(x.due-t,600000);p[0]=x;p[1]=C.rate(p[1],2,t);assert.deepEqual(C.queue(p,'due',t+C.DAY),[0,1]);assert.deepEqual(C.queue(p,'weak',t,()=>.99),[0,1]);});
test('fingerprints and validated backups',async()=>{const a=await C.fingerprint(rows,webcrypto.subtle),b=await C.fingerprint(rows.slice().reverse(),webcrypto.subtle);assert.notEqual(a,b);const p=C.newProgress(rows.length);assert.deepEqual(C.importProgress(C.exportProgress(a,p),a,2),p);assert.throws(()=>C.importProgress(C.exportProgress(a,p),b,2));const bad=JSON.parse(C.exportProgress(a,p));bad.progress[0].due=1;assert.throws(()=>C.importProgress(JSON.stringify(bad),a,2));});
test('CSV formula protection',()=>{const p=C.newProgress(1);p[0]=C.rate(p[0],1,1);assert.match(C.weakCSV([['=x','meaning','','']],p),/"'=x"/);});
test('actual UI script boots, rates, undoes, switches books, rejects remote TTS',async()=>{
 const els={},storage=new Map(),make=()=>({textContent:'',value:'',hidden:false,disabled:false,options:[{},{},{}],replaceChildren(){},addEventListener(){},focus(){},click(){return this.onclick?.();}});
 let speakCount=0;const voices=[{lang:'en-US',localService:false}];const ctx=vm.createContext({StudyCore:C,crypto:webcrypto,TextEncoder,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},document:{getElementById:id=>els[id]??=make(),createElement:()=>make()},setInterval(){},setTimeout(){},confirm:()=>true,fetch(){throw Error('network attempted')},speechSynthesis:{getVoices:()=>voices,speak(){speakCount++;},cancel(){}},SpeechSynthesisUtterance:class{},console});
 for(const f of ['samples.js','app.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
 await vm.runInContext('ready',ctx);
 assert.match(els.counts.textContent,/词库 48/);assert.equal(els.again.disabled,true);
 els.flip.onclick();els.again.onclick();assert.match(els.counts.textContent,/生词 1/);
 els.undo.onclick();assert.match(els.counts.textContent,/生词 0/);
 assert.equal(speakCount,0);els.speak.onclick();assert.equal(speakCount,0);voices.push({lang:'en-US',localService:true});els.speak.onclick();assert.equal(speakCount,1);
 els.books.value='1';await els.books.onchange();assert.match(els.counts.textContent,/词库 48/);
 els.flip.onclick();els.known.onclick();assert.match(els.counts.textContent,/已认识 1/);
 els.books.value='0';await els.books.onchange();assert.match(els.counts.textContent,/已认识 0/);
 assert.equal(storage.size,2);const fixture={size:20,text:async()=> 'custom\t自定义'};await els.deckFile.onchange({target:{files:[fixture],value:'fake-file'}});assert.match(els.counts.textContent,/词库 1/);
});

test('loopback server returns static page and rejects non-allowlisted paths',async()=>{
 const {makeServer}=require('./serve.cjs'),srv=makeServer();
 await new Promise((resolve,reject)=>{srv.once('error',reject);srv.listen(0,'127.0.0.1',resolve);});
 try{
   const addr='http://127.0.0.1:'+srv.address().port;
   const request=(route,method='GET')=>new Promise((resolve,reject)=>{const req=require('node:http').request(addr+route,{method},res=>{let body='';res.setEncoding('utf8');res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve({status:res.statusCode,body}));});req.on('error',reject);req.end();}); const page=await request('/');
   assert.equal(page.status,200);
   assert.match(page.body,/离线词汇练习/);
   assert.equal((await request('/LICENSE')).status,404);
   assert.equal((await request('/app.js','POST')).status,405);
 }finally{await new Promise(resolve=>srv.close(resolve));}
});


const cacheSlot='offline-vocab-custom-deck-v1';
async function bootWithStorage(storage,options={}){
 const els={},make=()=>({textContent:'',value:'',hidden:false,disabled:false,options:[{},{},{}],replaceChildren(){},addEventListener(){},focus(){},click(){return this.onclick?.();}});
 const ctx=vm.createContext({StudyCore:C,crypto:webcrypto,TextEncoder,
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{if(options.rejectCache&&k===cacheSlot)throw Error('quota');storage.set(k,v);},removeItem:k=>storage.delete(k)},
  document:{getElementById:id=>els[id]??=make(),createElement:()=>make()},setInterval(){},setTimeout(){},confirm:()=>options.confirm!==false,console});
 for(const f of ['samples.js','app.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
 await vm.runInContext('ready',ctx);
 return {els,receive:tsv=>ctx.StudyFiles.receive('deck',tsv)};
}
test('custom deck is opt-in, persists with progress, and can be forgotten',async()=>{
 const storage=new Map();let {els,receive}=await bootWithStorage(storage);
 assert.equal(els.rememberDeck.disabled,true);
 await receive('kiwi\tfruit\nrose\tflower');
 assert.equal(storage.has(cacheSlot),false);
 assert.equal(els.rememberDeck.disabled,false);
 els.rememberDeck.onclick();assert.ok(storage.has(cacheSlot));
 els.flip.onclick();els.known.onclick();
 ({els,receive}=await bootWithStorage(storage));
 assert.equal(els.books.value,'2');assert.match(els.counts.textContent,/\u8bcd\u5e93 2/);
 assert.match(els.counts.textContent,/\u5df2\u8ba4\u8bc6 1/);
 assert.equal(els.rememberDeck.disabled,true);
 els.forgetDeck.onclick();assert.equal(storage.has(cacheSlot),false);
 assert.equal(els.books.value,'2');
 ({els,receive}=await bootWithStorage(storage));assert.equal(els.books.value,'0');
 await receive('kiwi\tfruit\nrose\tflower');assert.match(els.counts.textContent,/\u5df2\u8ba4\u8bc6 1/);
});
test('tampered cache fails closed without deleting progress',async()=>{
 const storage=new Map([[cacheSlot,JSON.stringify({version:1,book:'0'.repeat(64),rows:[['x','meaning']]})]]);
 const {els}=await bootWithStorage(storage);
 assert.equal(els.books.value,'0');assert.equal(els.forgetDeck.disabled,false);assert.match(els.counts.textContent,/\u8bcd\u5e93 48/);
 assert.ok(storage.has(cacheSlot));
});
test('cache quota failure and replacement cancellation preserve prior cache',async()=>{
 const storage=new Map();let {els,receive}=await bootWithStorage(storage);
 await receive('old\tmeaning');els.rememberDeck.onclick();
 const prior=storage.get(cacheSlot);
 ({els,receive}=await bootWithStorage(storage,{confirm:false}));
 await receive('new\tmeaning');els.rememberDeck.onclick();assert.equal(storage.get(cacheSlot),prior);
 ({els,receive}=await bootWithStorage(storage,{rejectCache:true}));
 await receive('new\tmeaning');els.rememberDeck.onclick();assert.equal(storage.get(cacheSlot),prior);assert.equal(els.rememberDeck.disabled,false);
});
