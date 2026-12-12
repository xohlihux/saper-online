const fs=require('fs');let s=fs.readFileSync('server.js','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("if(!PUB.includes(f)){res.writeHead(404);return res.end('not found');}","if(f==='/api/cloud')return apiCloud(req,res);\n  if(!PUB.includes(f)){res.writeHead(404);return res.end('not found');}");
s+=`

// ===== ОБЛАЧНЫЙ ПРОФИЛЬ: прогресс игрока хранится в Upstash под секретным кодом =====
const cloudRate=new Map(),cloudLast=new Map();
function jres(res,code,o){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(o));}
async function rraw(...a){
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),5000);
  try{
    const r=await fetch(R_URL,{method:'POST',headers:{Authorization:'Bearer '+R_TOK,'Content-Type':'application/json'},body:JSON.stringify(a),signal:ctl.signal});
    const j=await r.json();if(j.error)throw new Error(j.error);
    return j.result===undefined?null:j.result;
  }finally{clearTimeout(tm);}
}
function apiCloud(req,res){
  if(req.method!=='POST')return jres(res,405,{ok:false});
  const ip=String(((req.headers['x-forwarded-for']||'').split(',')[0].trim())||(req.socket&&req.socket.remoteAddress)||'?');
  const now=Date.now(),rl=(cloudRate.get(ip)||[]).filter(t=>now-t<60000);
  if(rl.length>=60)return jres(res,429,{ok:false,e:'rate'});
  rl.push(now);cloudRate.set(ip,rl);
  if(cloudRate.size>5000)cloudRate.clear();
  let size=0,dead=false;const chunks=[];
  req.on('data',c=>{if(dead)return;size+=c.length;if(size>60000){dead=true;jres(res,413,{ok:false,e:'big'});}else chunks.push(c);});
  req.on('end',async()=>{
    if(dead)return;
    let m;try{m=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch(e){return jres(res,400,{ok:false});}
    if(!m||typeof m!=='object')return jres(res,400,{ok:false});
    if(!RON)return jres(res,200,{ok:false,e:'nostore'});
    const k=String(m.k||'');
    if(!/^[A-HJ-NP-Z2-9]{16}$/.test(k))return jres(res,400,{ok:false,e:'key'});
    const h=hsh(k).toString('hex');
    try{
      if(m.a==='load'){
        const v=await rraw('HGET','profiles',h);
        return jres(res,200,{ok:true,d:v?JSON.parse(v):null});
      }
      if(m.a==='save'){
        if(!m.d||typeof m.d!=='object'||Array.isArray(m.d))return jres(res,400,{ok:false,e:'data'});
        const body=JSON.stringify({v:1,ts:now,d:m.d});
        if(body.length>55000)return jres(res,413,{ok:false,e:'big'});
        if(now-(cloudLast.get(h)||0)<4000)return jres(res,200,{ok:false,e:'wait'});
        cloudLast.set(h,now);if(cloudLast.size>20000)cloudLast.clear();
        await rraw('HSET','profiles',h,body);
        return jres(res,200,{ok:true,ts:now});
      }
      return jres(res,400,{ok:false});
    }catch(e){console.log('Облако: ошибка хранилища',e.message);return jres(res,200,{ok:false,e:'store'});}
  });
}
`;
fs.writeFileSync('server.js',s);console.log('готово');
