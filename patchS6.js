const fs=require('fs');let s=fs.readFileSync('server.js','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("const nt=nameCheck(ws);if(nt)return ws.send(JSON.stringify({t:'error',code:nt}));","const nt=nameCheck(ws);if(nt)return ws.send(JSON.stringify({t:'error',code:nt}));seen(ws);");
s+=`
const SEEN=new Map(),START=Date.now();
function seen(ws){const k=ws.name.toLowerCase(),e=SEEN.get(k)||{n:ws.name,first:Date.now(),cnt:0};e.n=ws.name;e.last=Date.now();e.cnt++;SEEN.set(k,e);
  if(SEEN.size>5000){const old=[...SEEN.entries()].sort((a,b)=>a[1].last-b[1].last)[0];SEEN.delete(old[0]);}}
const gcode=(nick,skin)=>crypto.createHmac('sha256',ADM).update('grant|'+nick.toLowerCase()+'|'+skin).digest('hex').slice(0,10).toUpperCase();
const allWs=()=>wss.clients?[...wss.clients]:Object.values(rooms).flatMap(r=>[...r.clients]);
wss.on('connection',ws=>{
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw);}catch{return;}
    if(!m||typeof m!=='object')return;
    if(m.t==='redeem'){
      const now=Date.now();ws.rd=(ws.rd||[]).filter(t=>now-t<60000);if(ws.rd.length>=10)return;ws.rd.push(now);
      const mt=/^(\\d{1,2})-([0-9A-Fa-f]{10})$/.exec(String(m.code||'').trim()),nm=String(m.name||'').trim().slice(0,12);
      if(!ADM||!mt||!nm||DEVSK.includes(+mt[1])||+mt[1]>=100)return ws.send(JSON.stringify({t:'error',code:'badcode'}));
      const a=Buffer.from(mt[2].toUpperCase()),b=Buffer.from(gcode(nm,+mt[1]));
      if(a.length===b.length&&crypto.timingSafeEqual(a,b))ws.send(JSON.stringify({t:'grant',skin:+mt[1]}));else ws.send(JSON.stringify({t:'error',code:'badcode'}));
      return;}
    if(m.t!=='adm'||!ws.admin)return;
    if(m.a==='players'){
      const now=[];for(const r of Object.values(rooms))for(const c of r.clients)now.push({n:c.name,room:r.code,mode:r.mode,spec:!!c.spec,off:!!c.ghost,dev:!!c.dev});
      ws.send(JSON.stringify({t:'adm_players',now,seen:SEEN.size,up:Date.now()-START,rooms:Object.keys(rooms).length,conns:allWs().length,
        list:[...SEEN.values()].sort((a,b)=>b.last-a.last).slice(0,100).map(e=>({n:e.n,first:e.first,last:e.last,cnt:e.cnt}))}));return;}
    if(m.a==='grant'){
      const nick=String(m.nick||'').trim(),skin=Number.isInteger(m.skin)?m.skin:-1;
      if(!nick||skin<0||skin>=100||DEVSK.includes(skin))return ws.send(JSON.stringify({t:'adm_grant',ok:false}));
      let n=0;for(const c of allWs())if(c.name&&c.name.toLowerCase()===nick.toLowerCase()&&(c.readyState===undefined||c.readyState===1)){c.send(JSON.stringify({t:'grant',skin}));n++;}
      ws.send(JSON.stringify({t:'adm_grant',ok:true,delivered:n,code:skin+'-'+gcode(nick,skin),nick,skin}));}
  });
});
`;
fs.writeFileSync('server.js',s);console.log('готово');
