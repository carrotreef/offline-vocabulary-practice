'use strict';
// Exercise the exact inline script packaged into the APK with a simulated DOM and bridge.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),{webcrypto,createHash}=require('node:crypto');
const html=fs.readFileSync(process.argv[2],'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1],css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
const hash=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'";
assert.ok(html.includes(hash(script)));
assert.ok(html.includes(hash(css)));
assert.ok(html.includes("connect-src 'none'"));
assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href=|https?:\/\//);
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
const elements={},store=new Map(),calls=[];
const make=()=>({textContent:'',value:'',hidden:false,disabled:false,checked:false,options:[{},{},{}],replaceChildren(...children){this.children=children;},addEventListener(){},focus(){},click(){return this.onclick?.();}});
const ctx=vm.createContext({
 crypto:webcrypto,TextEncoder,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
 document:{getElementById:id=>{assert.ok(ids.includes(id),'missing DOM id '+id);return elements[id]??=make();},createElement:()=>make()},
 setInterval(){},setTimeout(){},confirm(){calls.push(['confirm']);return true;},
 NativeStudy:{pick:kind=>calls.push(['pick',kind]),export:(kind,text)=>calls.push(['export',kind,text]),speak:(...args)=>calls.push(['speak',...args])},
 fetch(){throw Error('external request attempted')},console
});
(async()=>{
 vm.runInContext(script,ctx);
 await vm.runInContext('ready',ctx);
 assert.match(elements.counts.textContent,/词库 48/);
 assert.equal(calls.length,0);
 elements.favorite.onclick();elements.stars.onclick();assert.match(elements.round.textContent,/1 \/ 1/);
 elements.flip.onclick();elements.again.onclick();assert.match(elements.daily.textContent,/今日 1/);
 elements.undo.onclick();assert.match(elements.daily.textContent,/今日 0/);
 ctx.document.getElementById('dialect').value='UK';ctx.document.getElementById('slowVoice').checked=true;elements.speak.onclick();
 assert.equal(calls.at(-1)[0],'speak');assert.equal(calls.at(-1)[2],'UK');assert.equal(calls.at(-1)[3],true);
 elements.listen.onclick();
 const word=calls.at(-1)[1];elements.answer.value=word;elements.check.onclick();
 assert.match(elements.daily.textContent,/听写 1/);
 elements.goal.value='30';elements.goal.onchange();assert.match(elements.daily.textContent,/\/ 30/);
 elements.backup.onclick();
 const e=calls.at(-1);assert.equal(e[0],'export');assert.equal(e[1],'backup');
 const doc=JSON.parse(e[2]);assert.equal(doc.version,2);assert.equal(doc.meta.goal,30);assert.equal(doc.meta.stars.length,1);
 elements.books.value='1';await elements.books.onchange();assert.match(elements.daily.textContent,/今日 0/);assert.match(elements.counts.textContent,/词库 48/);
 await ctx.StudyFiles.receive('backup',e[2]);assert.match(elements.status.textContent,/不匹配/);
 elements.importDeck.onclick();assert.deepEqual(calls.at(-1),['pick','deck']);
 await ctx.StudyFiles.receive('deck','demo\t自编示例');assert.match(elements.counts.textContent,/词库 1/);
 elements.flip.onclick();elements.hard.onclick();elements.exportWeak.onclick();assert.equal(calls.at(-1)[1],'csv');
 assert.equal(store.size,2);
 console.log('PASS: exact inline Android bundle, CSP, 48+48 deck separation, favorite, daily/undo, local native voice dispatch, listening, goal/backup, cross-deck rejection, custom import, native CSV export');
})().catch(e=>{console.error(e);process.exitCode=1;});
