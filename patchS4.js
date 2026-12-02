const fs=require('fs');let s=fs.readFileSync('server.js','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.replace(a,()=>b);};
R("if(ws.god){r.open[k]=0;r.owner[k]=0;","if(ws.god||(r.mode==='lives'&&--r.lives>0)){r.open[k]=0;r.owner[k]=0;");
R("winner:-1,layout:null,day:''});}","winner:-1,layout:null,day:'',lives:3,limit:mode==='lives'?lifeMs(N):0,timeout:false});}");
R("['ng','race','daily'].includes(m.mode)","['ng','race','daily','lives'].includes(m.mode)");
R("function full(r){return {t:'full',","function full(r){return {t:'full',lv:r.lives,tl:r.limit,to:!!r.timeout,");
R("if(!r.mines){place(r,i);r.t0=Date.now();}","if(!r.mines){place(r,i);r.t0=Date.now();armTimer(r);}");
R("    else bcast(r,{t:'diff',ch:ch.map(k=>[k,val(r,k),r.owner[k],r.fs[k]]),fl:r.flags,","    else bcast(r,{t:'diff',lv:r.lives,ch:ch.map(k=>[k,val(r,k),r.owner[k],r.fs[k]]),fl:r.flags,");
R("sp:!!c.spec,sl:c.slot,","sp:!!c.spec,dv:!!c.dev,sl:c.slot,");
R("const o={t:'chat',n:ws.name,c:ws.ci,x};","const o={t:'chat',n:ws.name,c:ws.ci,x,dv:!!ws.dev};");
R("ws.name=String(m.name||'Игрок').replace(/[\\u0000-\\u001f]/g,'').slice(0,12);ws.pid=String(m.pid||'').slice(0,40);","ws.name=String(m.name||'Игрок').replace(/[\\u0000-\\u001f]/g,'').slice(0,12);ws.pid=String(m.pid||'').slice(0,40);\n      const nt=nameCheck(ws);if(nt)return ws.send(JSON.stringify({t:'error',code:nt}));");
R("ws.skin=Number.isInteger(m.skin)&&m.skin>=0&&m.skin<100?m.skin:0;","ws.skin=Number.isInteger(m.skin)&&m.skin>=0&&m.skin<100?m.skin:0;if(DEVSK.includes(ws.skin)&&!ws.admin)ws.skin=0;ws.dev=!!ws.admin;");
R("ws.admin=isKey(ws,m.ak);","{ws.admin=isKey(ws,m.ak);ws.dev=ws.admin;}");
R("ws.admin=isKey(ws,m.key);ws.send(","ws.admin=isKey(ws,m.key);ws.dev=ws.admin;ws.send(");
s+=`
function lifeMs(N){const P=[[15,60],[35,120],[80,240],[120,660]];if(N<=15)return Math.max(30,Math.round(60*N/15))*1000;for(let i=1;i<P.length;i++)if(N<=P[i][0]){const[a,x]=P[i-1],[b,y]=P[i];return Math.round(x+(y-x)*(N-a)/(b-a))*1000;}return 660000;}
function armTimer(r){if(!r.limit)return;r.tm=setTimeout(()=>{if(rooms[r.code]===r&&r.status==='play'){r.status='lost';r.timeout=true;r.end=Date.now();endRound(r);sendAll(r);}},r.limit);}
const DEVSK=[75,76,77,78,79];
const DEVN=(process.env.DEV_NAMES||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
function nameCheck(ws){
  const nm=ws.name.toLowerCase(),def=nm==='игрок'||nm==='player';
  if(!ws.admin&&DEVN.includes(nm))return 'reserved';
  const used=new Set();
  for(const r of Object.values(rooms))for(const c of r.clients){
    if(c===ws||!c.name)continue;
    if(c.name.toLowerCase()===nm&&!(c.pid&&c.pid===ws.pid)&&!(c.dev&&ws.admin)){if(!def)return 'nametaken';}
    used.add(c.name.toLowerCase());
  }
  if(def){let n=1,cand=ws.name;while(used.has(cand.toLowerCase())){n++;cand=(ws.name+n).slice(0,12);}ws.name=cand;}
  return '';
}
wss.on('connection',ws=>{
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw);}catch{return;}
    if(m&&m.t==='skin'){let id=Number.isInteger(m.id)&&m.id>=0&&m.id<100?m.id:0;if(DEVSK.includes(id)&&!ws.admin)id=0;ws.skin=id;}
  });
});
`;
fs.writeFileSync('server.js',s);console.log('готово');
