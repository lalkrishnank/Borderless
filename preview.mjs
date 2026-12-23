import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
await import('./build.mjs');
const {default:worker}=await import('./dist/server/index.js');
const db=new DatabaseSync(':memory:');
db.exec(await readFile('drizzle/0000_ledger.sql','utf8'));
const env={DB:{prepare(sql){
  return {bind(...values){
    const statement=db.prepare(sql);
    return {first:()=>statement.get(...values),run:()=>({meta:{changes:statement.run(...values).changes}})};
  }};
}}};
const port=Number(process.argv[process.argv.indexOf('--port')+1])||4173;
createServer(async (req,res)=>{
  const chunks=[];
  for await(const chunk of req) chunks.push(chunk);
  const headers=new Headers(req.headers);
  headers.set('oai-authenticated-user-id','preview');
  const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});
  const result=await worker.fetch(request,env);
  res.writeHead(result.status,{...Object.fromEntries(result.headers),'X-Borderless-Preview':'1'});
  res.end(Buffer.from(await result.arrayBuffer()));
}).listen(port,'0.0.0.0');
