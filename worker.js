const json = (value,status=200) => Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}});
const contentTypes = {html:'text/html;charset=utf-8',css:'text/css;charset=utf-8',js:'text/javascript;charset=utf-8',svg:'image/svg+xml'};
const alertTool = {
  name:'check_expiry_alerts',
  description:'Read the private signed-in owner’s due expiry alerts for today. Returns counts by category and expiry date. Returns no names, reference numbers, or notes.',
  inputSchema:{type:'object',properties:{},additionalProperties:false},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}
};
const toolText = (value,isError=false)=>({content:[{type:'text',text:JSON.stringify(value)}],...(isError?{isError:true}:{})});
async function mcp(request,env) {
  if(request.method!=='POST') return new Response('Method not allowed',{status:405});
  let message;
  try {message=await request.json();} catch {return json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON'}});}
  if(!message||message.jsonrpc!=='2.0'||typeof message.method!=='string') return json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Invalid request'}});
  const reply=result=>json({jsonrpc:'2.0',id:message.id??null,result});
  if(message.method==='server/discover') return reply({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
  if(message.method==='initialize') return reply({protocolVersion:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'Borderless',version:'1.0.0'}});
  if(message.method==='ping') return reply({});
  if(message.method.startsWith('notifications/')) return new Response(null,{status:202});
  if(message.method==='tools/list') return reply({tools:[alertTool]});
  if(message.method==='tools/call'&&message.params?.name===alertTool.name) {
    const user=request.headers.get('oai-authenticated-user-id');
    if(!user) return reply(toolText({error:'A signed-in Borderless owner is required.'},true));
    if(!env.DB) return reply(toolText({error:'Reminder storage is unavailable.'},true));
    try {
      const row=await env.DB.prepare('SELECT data FROM ledger WHERE user_id = ?').bind(user).first();
      const date = new Date().toISOString().slice(0,10);
      return reply(toolText({date,alerts:reminderDigest(row?JSON.parse(row.data).reminders:[],date)}));
    } catch {
      return reply(toolText({error:'Reminder storage is unavailable.'},true));
    }
  }
  return json({jsonrpc:'2.0',id:message.id??null,error:{code:-32601,message:'Method not found'}});
}

async function api(request,env,url) {
  const user = request.headers.get('oai-authenticated-user-id');
  if(!user) return json({error:'Sign in to access this ledger.'},401);
  if(request.method==='PUT' && request.headers.get('X-Borderless-User')!==user) return json({error:'Your signed-in account changed. Reload before saving.'},412);
  if(!env.DB) return json({error:'Ledger storage is unavailable.'},503);
  if(request.method==='GET') {
    const row=await env.DB.prepare('SELECT revision, data FROM ledger WHERE user_id = ?').bind(user).first();
    return json(row?{userId:user,revision:row.revision,ledger:JSON.parse(row.data)}:{userId:user,revision:0,ledger:null});
  }
  if(request.method!=='PUT') return json({error:'Method not allowed.'},405);
  const origin=request.headers.get('Origin');
  if((origin&&origin!==url.origin&&request.headers.get('Sec-Fetch-Site')!=='same-origin')||request.headers.get('Sec-Fetch-Site')==='cross-site'||
      !request.headers.get('Content-Type')?.startsWith('application/json')) return json({error:'Request rejected.'},403);
  const body=await request.text();
  if(body.length>1500000) return json({error:'Ledger exceeds the storage limit.'},413);
  let patch;
  try {patch=JSON.parse(body);} catch {return json({error:'Invalid data.'},400);}
  if(!patch || !Number.isSafeInteger(patch.revision)||patch.revision<0||!validLedger(patch.ledger)) return json({error:'Invalid ledger.'},400);
  const {revision,ledger}=patch;
  const data=JSON.stringify(ledger);
  const result=revision===0
    ? await env.DB.prepare('INSERT INTO ledger (user_id,revision,data) VALUES (?,1,?) ON CONFLICT(user_id) DO NOTHING').bind(user,data).run()
    : await env.DB.prepare('UPDATE ledger SET revision = revision + 1, data = ? WHERE user_id = ? AND revision = ?').bind(data,user,revision).run();
  return result.meta.changes===1?json({revision:revision+1}):json({error:'Ledger changed elsewhere.'},409);
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname==='/api/profile') {
      if(request.method!=='GET') return json({error:'Method not allowed.'},405);
      const id=request.headers.get('oai-authenticated-user-id');
      if(!id) return json({error:'Sign in to access your profile.'},401);
      const email=request.headers.get('oai-authenticated-user-email')||'';
      let name=request.headers.get('oai-authenticated-user-full-name')||'';
      if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8') {try {name=decodeURIComponent(name);} catch {name='';}}
      return json({id,email,name:name||email||'Your profile'});
    }
    if(url.pathname==='/mcp') return mcp(request,env);
    if(url.pathname==='/api/ledger') {
      try {return await api(request,env,url);}
      catch(error) {console.error('Ledger storage request failed:',error.message); return json({error:'Ledger storage is unavailable.'},503);}
    }
    const filename=url.pathname==='/'?'index.html':url.pathname.slice(1);
    if(!Object.hasOwn(assets,filename)) return new Response('Not found',{status:404});
    if(!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405});
    return new Response(request.method==='HEAD'?null:assets[filename],{headers:{
      'Content-Type':contentTypes[filename.split('.').at(-1)],
      'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'self'; style-src 'self' https://fonts.googleapis.com; style-src-attr 'unsafe-inline'; font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; form-action 'self'; object-src 'none'",
      'Cache-Control':'no-cache'
    }});
  }
};
