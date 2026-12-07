const fs=require('fs');let s=fs.readFileSync('server.js','utf8');
s+=`

// ===== ХРАНИЛИЩЕ (Upstash Redis): постоянный список ников, привязка ника к устройству, подарки офлайн =====
const R_URL=(process.env.UPSTASH_REDIS_REST_URL||'').replace(/\\/+$/,''),R_TOK=process.env.UPSTASH_REDIS_REST_TOKEN||'';
const RON=!!(R_URL&&R_TOK);
async function rcmd(...a){
  if(!RON)return null;
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),5000);
  try{
    const r=await fetch(R_URL,{method:'POST',headers:{Authorization:'Bearer '+R_TOK,'Content-Type':'application/json'},body:JSON.stringify(a),signal:ctl.signal});
    const j=await r.json();
    if(j.error){console.log('Redis ошибка:',j.error);return null;}
    return j.result===undefined?null:j.result;
  }catch(e){console.log('Redis недоступен:',e.message);return null;}
  finally{clearTimeout(tm);}
}
const GR=new Map(),dirty=new Set(),gdirty=new Set();
const isDef=n=>/^(игрок|player)\\s*\\d*$/i.test(n);
async function loadStore(){
  if(!RON){console.log('Хранилище: не подключено (данные только в памяти, пропадают при перезапуске)');return;}
  const a=await rcmd('HGETALL','players');
  if(Array.isArray(a)){
    for(let i=0;i+1<a.length;i+=2){
      try{
        const e=JSON.parse(a[i+1]),cur=SEEN.get(a[i]);
        if(cur){cur.first=Math.min(cur.first||e.first,e.first||cur.first);cur.cnt=(cur.cnt||0)+(e.cnt||0);cur.did=cur.did||e.did||'';}
        else SEEN.set(a[i],e);
      }catch(x){}
    }
  }
  const g=await rcmd('HGETALL','grants');
  if(Array.isArray(g)){
    for(let i=0;i+1<g.length;i+=2){try{const arr=JSON.parse(g[i+1]);if(Array.isArray(arr)){const cur=GR.get(g[i])||[];arr.forEach(x=>{if(!cur.includes(x))cur.push(x);});GR.set(g[i],cur);}}catch(x){}}
  }
  console.log('Хранилище: подключено | ников в базе: '+SEEN.size+' | подарков в ожидании: '+[...GR.values()].reduce((n,a)=>n+a.length,0));
}
async function flush(){
  if(!RON)return;
  if(dirty.size){
    const keys=[...dirty];dirty.clear();
    const args=['HSET','players'];
    for(const k of keys){const e=SEEN.get(k);if(e)args.push(k,JSON.stringify(e));}
    if(args.length>2){const r=await rcmd(...args);if(r===null)keys.forEach(k=>dirty.add(k));}
  }
  if(gdirty.size){
    const keys=[...gdirty];gdirty.clear();
    for(const k of keys){
      const g=GR.get(k);
      const r=(g&&g.length)?await rcmd('HSET','grants',k,JSON.stringify(g)):await rcmd('HDEL','grants',k);
      if(r===null)gdirty.add(k);
    }
  }
}
setInterval(flush,+process.env.STORE_FLUSH_MS||10000);
process.on('SIGTERM',()=>{flush().finally(()=>process.exit(0));});

seen=function(ws){
  const k=ws.name.toLowerCase(),e=SEEN.get(k)||{n:ws.name,first:Date.now(),cnt:0};
  e.n=ws.name;e.last=Date.now();e.cnt++;
  if(RON&&ws.did&&!e.did&&!isDef(ws.name)&&!ws.admin)e.did=ws.did;
  SEEN.set(k,e);dirty.add(k);
  if(SEEN.size>20000){const old=[...SEEN.entries()].sort((a,b)=>a[1].last-b[1].last)[0];SEEN.delete(old[0]);dirty.delete(old[0]);}
  const g=GR.get(k);
  if(g&&g.length&&(!e.did||e.did===ws.did)){
    g.forEach(skin=>ws.send(JSON.stringify({t:'grant',skin})));
    GR.delete(k);gdirty.add(k);
  }
};
const nameCheck0=nameCheck;
nameCheck=function(ws){
  const r=nameCheck0(ws);if(r)return r;
  if(!RON||ws.admin||isDef(ws.name))return r;
  const e=SEEN.get(ws.name.toLowerCase());
  if(e&&e.did&&e.did!==ws.did)return 'nametaken';
  return r;
};
wss.on('connection',ws=>{
  if(ws.prependListener)ws.prependListener('message',raw=>{
    try{const m=JSON.parse(raw);if(m&&(m.t==='create'||m.t==='join'))ws.did=String(m.did||'').replace(/[^\\w-]/g,'').slice(0,40);}catch{}
  });
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw);}catch{return;}
    if(!m||m.t!=='adm'||!ws.admin)return;
    if(m.a==='all'){
      const list=[...SEEN.entries()].sort((a,b)=>b[1].last-a[1].last).slice(0,150).map(([k,e])=>({n:e.n,first:e.first,last:e.last,cnt:e.cnt,lock:!!e.did,pend:(GR.get(k)||[]).length}));
      ws.send(JSON.stringify({t:'adm_all',store:RON,total:SEEN.size,locked:[...SEEN.values()].filter(e=>e.did).length,pending:[...GR.values()].reduce((n,a)=>n+a.length,0),list}));return;}
    if(m.a==='release'){
      const nick=String(m.nick||'').trim(),k=nick.toLowerCase(),e=SEEN.get(k);
      if(e){e.did='';dirty.add(k);}
      ws.send(JSON.stringify({t:'adm_release',ok:!!e,nick}));return;}
    if(m.a==='grant'){
      const nick=String(m.nick||'').trim(),skin=Number.isInteger(m.skin)?m.skin:-1;
      if(!RON||!nick||skin<0||skin>=100||DEVSK.includes(skin))return;
      const online=allWs().some(c=>c.name&&c.name.toLowerCase()===nick.toLowerCase()&&(c.readyState===undefined||c.readyState===1));
      if(!online){const k=nick.toLowerCase(),g=GR.get(k)||[];if(!g.includes(skin))g.push(skin);GR.set(k,g);gdirty.add(k);ws.send(JSON.stringify({t:'adm_queued',nick,skin}));}
    }
  });
});
const STORE_READY=loadStore().catch(e=>console.log('Хранилище: ошибка загрузки',e.message));
`;
fs.writeFileSync('server.js',s);console.log('готово');
