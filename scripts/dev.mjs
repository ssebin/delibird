import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
import {createTrialHandler,createTrialStore} from './trials.mjs';
const trials=createTrialStore();
const hosted=process.argv.includes('--hosted');
const handleTrial=createTrialHandler(trials,{hosted});
let publicOrigin;
if(hosted){
  const url=process.env.DELIBIRD_PUBLIC_ORIGIN||process.env.RENDER_EXTERNAL_URL;
  const origin=URL.canParse(url)?new URL(url):null;
  if(origin?.protocol!=='https:'||origin.href!==origin.origin+'/'){
    throw new Error('Set DELIBIRD_PUBLIC_ORIGIN to the hosted HTTPS origin.');
  }
  publicOrigin=origin.origin;
}
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
const port=Number(process.env.PORT||5173);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  try{
    res.setHeader('Referrer-Policy','no-referrer');
    const url=new URL(req.url,'http://localhost');
    if(await handleTrial(req,res,url))return;
    const pathname=decodeURIComponent(url.pathname);
    const target=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(target!==root&&!target.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
    if(!(await stat(target)).isFile())throw new Error('Not a file');
    const body=await readFile(target);
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
});
server.listen(port,hosted?'0.0.0.0':'localhost');
await once(server,'listening');
const mapOrigin=publicOrigin||`http://localhost:${server.address().port}`;
console.log(`Delibird is ready at ${mapOrigin}`);
if(hosted||process.argv.includes('--slack')){
  try{
    const {connectSlack}=await import('./slack/index.mjs');
    await connectSlack({store:trials,mapOrigin});
    console.log('Slack Socket Mode started. Test trials are armed.');
  }catch(error){
    console.error(error.message);
    server.close();
    process.exitCode=1;
  }
}
