'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const files=new Map([['/','index.html'],['/index.html','index.html'],['/style.css','style.css'],['/core.js','core.js'],['/samples.js','samples.js'],['/app.js','app.js']]);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
function makeServer(){return http.createServer((req,res)=>{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
  const file=files.get(req.url);
  if(!file){res.writeHead(404);res.end();return;}
  try{const data=fs.readFileSync(path.join(__dirname,file));res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data);}
  catch{res.writeHead(500);res.end();}
});}
module.exports={makeServer};
if(require.main===module){const port=Number(process.argv[2]||8080);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Port must be 1024-65535');
makeServer().listen(port,'127.0.0.1',()=>console.log('Local study: http://127.0.0.1:'+port));}
