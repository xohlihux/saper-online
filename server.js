const http=require('http'),fs=require('fs'),path=require('path');
const {WebSocketServer}=require('ws');
const SIZES={s:15,m:35,l:80,x:120},DENS=0.155;
const COLORS=['#ef4444','#f97316','#eab308','#84cc16','#22c55e','#06b6d4','#3b82f6','#a855f7','#ec4899','#f8fafc'];
const server=http.createServer((req,res)=>{
  fs.readFile(path.join(__dirname,'index.html'),(e,d)=>{
    if(e){res.writeHead(500);return res.end('no index.html');}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(d);
  });
});
const wss=new WebSocketServer({server,maxPayload:4096});
const rooms={};
const NBC={};
function nbs(N){if(NBC[N])return NBC[N];const a=[];for(let i=0;i<N*N;i++){const x=i%N,y=(i-x)/N,l=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx>=0&&nx<N&&ny>=0&&ny<N)l.push(ny*N+nx);}a.push(l);}return NBC[N]=a;}
function neigh(r,i){return nbs(r.N)[i];}
function count(r,i){let c=0;for(const j of neigh(r,i))c+=r.mines[j];return c;}
function randMines(r,safe){const m=new Uint8Array(r.N*r.N);let n=0;while(n<r.M){const k=Math.floor(Math.random()*m.length);if(!m[k]&&!safe.has(k)){m[k]=1;n++;}}return m;}
function numbers(N,m){const nb=nbs(N),n=new Uint8Array(N*N);for(let i=0;i<N*N;i++){let c=0;for(const j of nb[i])c+=m[j];n[i]=c;}return n;}
function solve(N,num,start,M){
  const nb=nbs(N),T=N*N,st=new Uint8Array(T),q=[],inq=new Uint8Array(T);let opened=0,mf=0;
  const push=c=>{if(!inq[c]){inq[c]=1;q.push(c);}};
  function openCell(i0){const s=[i0];while(s.length){const i=s.pop();if(st[i])continue;st[i]=1;opened++;push(i);for(const j of nb[i])if(st[j]===1)push(j);if(num[i]===0)for(const j of nb[i])if(!st[j])s.push(j);}}
  function setMine(j){if(st[j])return;st[j]=2;mf++;for(const k of nb[j])if(st[k]===1)push(k);}
  function info(c){let f=0;const u=[];for(const j of nb[c]){if(st[j]===2)f++;else if(st[j]===0)u.push(j);}return {u,r:num[c]-f};}
  openCell(start);
  for(;;){
    while(q.length){
      const c=q.pop();inq[c]=0;if(st[c]!==1)continue;
      const a=info(c);if(!a.u.length)continue;
      if(a.r===0)a.u.forEach(x=>openCell(x));else if(a.r===a.u.length)a.u.forEach(x=>setMine(x));
    }
    let acted=false;const cons=new Map();
    for(let c=0;c<T;c++)if(st[c]===1){const a=info(c);if(a.u.length)cons.set(c,a);}
    for(const [c,A] of cons){
      const seen=new Set();
      for(const j of A.u)for(const d of nb[j]){
        if(d===c||seen.has(d))continue;seen.add(d);
        const B=cons.get(d);if(!B||B.u.length<=A.u.length)continue;
        if(!A.u.every(x=>B.u.includes(x)))continue;
        const diff=B.u.filter(x=>!A.u.includes(x)),r=B.r-A.r;
        if(r===0)diff.forEach(x=>{if(!st[x]){openCell(x);acted=true;}});
        else if(r===diff.length)diff.forEach(x=>{if(!st[x]){setMine(x);acted=true;}});
      }
    }
    if(acted)continue;
    const rem=M-mf,unk=T-opened-mf;
    if(unk>0&&rem===0){for(let i=0;i<T;i++)if(!st[i])openCell(i);continue;}
    if(unk>0&&rem===unk){for(let i=0;i<T;i++)if(!st[i])setMine(i);continue;}
    break;
  }
  return {st,solved:opened===T-M};
}
function genNG(r,start){
  const N=r.N,T=N*N,nb=nbs(N),safe=new Set([start,...nb[start]]),t0=Date.now();
  let best=null;
  while(Date.now()-t0<6000){
    const m=randMines(r,safe);best=m;
    for(let it=0;it<3000;it++){
      const res=solve(N,numbers(N,m),start,r.M);
      if(res.solved)return m;
      const F=[],I=[];
      for(let i=0;i<T;i++){
        if(res.st[i]||safe.has(i))continue;
        let adj=false;for(const j of nb[i])if(res.st[j]===1){adj=true;break;}
        if(adj){if(m[i])F.push(i);}else if(!m[i])I.push(i);
      }
      if(!F.length||!I.length)break;
      const k=Math.max(1,Math.ceil(F.length*0.3));
      for(let a=0;a<k&&F.length&&I.length;a++){
        const fi=Math.floor(Math.random()*F.length),ii=Math.floor(Math.random()*I.length);
        m[F[fi]]=0;m[I[ii]]=1;F[fi]=F[F.length-1];F.pop();I[ii]=I[I.length-1];I.pop();
      }
    }
  }
  return best;
}
function place(r,i){r.mines=r.mode==='ng'?genNG(r,i):randMines(r,new Set([i,...neigh(r,i)]));}
function reveal(r,i,ws,ch){const st=[i];while(st.length){const k=st.pop();if(r.open[k]||r.flag[k])continue;r.open[k]=1;r.owner[k]=ws.ci+1;ch.push(k);
  if(r.mines[k]){if(ws.god||(r.mode==='lives'&&--r.lives>0)){r.open[k]=0;r.owner[k]=0;if(!r.flag[k]){r.flag[k]=1;r.flags++;r.fs[k]=ws.skin;}continue;}r.status='lost';r.boom=k;continue;}
  r.safeOpen++;ws.score++;if(count(r,k)===0)for(const j of neigh(r,k))st.push(j);}}
function val(r,i){if(r.open[i])return r.mines[i]?(i===r.boom?10:9):count(r,i);if(r.status==='lost'&&r.mines&&r.mines[i]&&!r.flag[i])return 9;if(r.flag[i])return -2;return -1;}
function chord(r,i,ws,ch){if(!r.open[i]||r.mines[i])return;const nb=neigh(r,i);if(nb.filter(j=>r.flag[j]).length!==count(r,i))return;nb.forEach(j=>{if(!r.flag[j]&&!r.open[j])reveal(r,j,ws,ch);});}
const MSK=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
function seeded(seed,fn){const o=Math.random;let a=seed|0;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};try{return fn();}finally{Math.random=o;}}
function dseed(day){let h=2166136261;for(const c of 'saper-daily-'+day){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Math.floor(+v)||a));
function mkBoard(N,M){return {N,M,mines:null,open:new Uint8Array(N*N),flag:new Uint8Array(N*N),owner:new Uint8Array(N*N),fs:new Uint8Array(N*N),status:'play',boom:-1,flags:0,safeOpen:0};}
function newRoom(code,size,mode,vis,custom,title){
  const dl=mode==='daily',cu=!dl&&size==='c';
  const N=dl?35:cu?clamp(custom&&custom.n,5,120):(SIZES[size]||15);
  const M=cu?clamp(custom&&custom.m,1,Math.min(N*N-10,Math.floor(N*N*0.4))):Math.round(N*N*DENS);
  return Object.assign(mkBoard(N,M),{code,size:dl?'m':size,custom:cu?{n:N,m:M}:null,title:dl?'📅 '+MSK():String(title||'').slice(0,24),mode,vis:vis!==false&&!dl,race:mode==='race'||dl,daily:dl,clients:new Set(),chat:[],t0:0,end:0,vote:null,slots:0,winner:-1,layout:null,day:'',lives:3,limit:mode==='lives'?lifeMs(N):0,timeout:false});}
const ok=c=>!c.ghost&&(c.readyState===undefined||c.readyState===1);
const play=c=>ok(c)&&!c.spec;
function el(r){return r.t0?(r.end||Date.now())-r.t0:0;}
function run(r){return !!r.t0&&r.status==='play';}
function plist(r){const tot=r.N*r.N-r.M;return [...r.clients].map(c=>({n:c.name,c:c.ci,s:c.spec?0:(r.race&&c.board?Math.round(100*c.board.safeOpen/tot):c.score),off:!!c.ghost,sp:!!c.spec,dv:!!c.dev,sl:c.slot,bm:c.booms||0,dn:c.doneMs||0}));}
function bcast(r,o){const s=JSON.stringify(o);r.clients.forEach(c=>{if(ok(c))c.send(s);});}
function rle(s){let o='',i=0;while(i<s.length){let j=i;while(j<s.length&&s[j]===s[i])j++;const n=j-i;o+=n>=4?'~'+s[i]+n.toString(36)+'.':s.slice(i,j);i=j;}return o;}
function zcells(b){let s='';for(let i=0;i<b.N*b.N;i++)s+=String.fromCharCode(67+val(b,i));return rle(s);}
function zown(b){let s='';for(let i=0;i<b.N*b.N;i++)s+=String.fromCharCode(65+b.owner[i]);return rle(s);}
function sklist(b){const a=[];for(let i=0;i<b.N*b.N;i++)if(b.fs[i])a.push([i,b.fs[i]]);return a;}
function full(r){return {t:'full',lv:r.lives,tl:r.limit,to:!!r.timeout,code:r.code,title:r.title,N:r.N,M:r.M,md:r.mode,cols:COLORS,cells:zcells(r),own:zown(r),sk:sklist(r),status:r.status,fl:r.flags,el:el(r),run:run(r),pl:plist(r),chat:r.chat};}
function rfull(r){return {t:'rfull',code:r.code,title:r.title,N:r.N,M:r.M,md:r.mode,cols:COLORS,status:r.status,st:!!r.t0,el:el(r),run:run(r),winner:r.winner,day:r.day,pl:plist(r),chat:r.chat,
  boards:[...r.clients].filter(c=>c.board).map(c=>({s:c.slot,n:c.name,c:c.ci,cells:zcells(c.board),own:zown(c.board),sk:sklist(c.board),fl:c.board.flags,bm:c.booms||0}))};}
const msgFor=(r,o,c)=>JSON.stringify(r.race?{...o,me:c.board?c.slot:-1,sp:!!c.spec}:{...o,sp:!!c.spec});
function sendFull(r,ws){ws.send(msgFor(r,r.race?rfull(r):full(r),ws));}
function sendAll(r){const o=r.race?rfull(r):full(r);r.clients.forEach(c=>{if(ok(c))c.send(msgFor(r,o,c));});}
function endRound(r){r.clients.forEach(c=>{c.spec=false;});}
function doRestart(r){const n=newRoom(r.code,r.size,r.mode,r.vis,r.custom,r.title);n.clients=r.clients;n.chat=r.chat;rooms[r.code]=n;
  n.clients.forEach(c=>{c.room=n;c.spec=false;c.score=0;c.booms=0;c.doneMs=0;c.slot=n.slots++;c.board=n.race?mkBoard(n.N,n.M):null;});sendAll(n);}
function checkVote(r){const v=r.vote;if(!v)return;
  const live=[...r.clients].filter(play);
  for(const c of [...v.set])if(!live.includes(c))v.set.delete(c);
  if(live.length&&live.every(c=>v.set.has(c))){clearTimeout(v.timer);doRestart(r);}
  else bcast(r,{t:'vote',n:v.set.size,of:live.length,ms:Math.max(0,v.end-Date.now())});}
function startVote(r,ws){
  if(ws.spec)return;
  if(!r.vote){const v={set:new Set(),end:Date.now()+5000};v.timer=setTimeout(()=>{if(rooms[r.code]===r&&r.vote===v)doRestart(r);},5000);r.vote=v;}
  r.vote.set.add(ws);checkVote(r);}
function leave(ws){const r=ws.room;clearTimeout(ws.gts);if(!r)return;r.clients.delete(ws);ws.room=null;ws.ghost=false;
  if(r.clients.size===0){if(r.vote)clearTimeout(r.vote.timer);delete rooms[r.code];}
  else{bcast(r,{t:'pl',pl:plist(r)});checkVote(r);}}
function ghostify(ws){const r=ws.room;if(!r||ws.ghost)return;ws.ghost=true;ws.gts=setTimeout(()=>{if(ws.ghost)leave(ws);},90000);bcast(r,{t:'pl',pl:plist(r)});checkVote(r);}
function enter(ws,r,want){leave(ws);const used=[...r.clients].map(c=>c.ci);
  const fr=COLORS.map((_,k)=>k).filter(k=>!used.includes(k));
  ws.ci=(Number.isInteger(want)&&want>=0&&want<COLORS.length&&!used.includes(want))?want:(fr.length?fr[Math.floor(Math.random()*fr.length)]:r.clients.size%COLORS.length);
  ws.spec=!!(r.t0&&r.status==='play');
  ws.score=0;ws.booms=0;ws.doneMs=0;ws.slot=r.slots++;ws.board=(r.race&&!ws.spec)?mkBoard(r.N,r.M):null;ws.ghost=false;
  r.clients.add(ws);ws.room=r;
  if(r.race&&!ws.spec)sendAll(r);else{sendFull(r,ws);bcast(r,{t:'pl',pl:plist(r)});}}
const L='ABCDEFGHJKLMNPQRSTUVWXYZ';
function genCode(){let c;do{c='';for(let i=0;i<4;i++)c+=L[Math.floor(Math.random()*L.length)];}while(rooms[c]);return c;}
const ipN=new Map(),created=new Map();
function canCreate(ip){const now=Date.now(),a=(created.get(ip)||[]).filter(t=>now-t<60000);if(a.length>=8||Object.keys(rooms).length>=400)return false;a.push(now);created.set(ip,a);return true;}
function allow(ws){const now=Date.now();ws.tok=Math.min(40,ws.tok+(now-ws.tt)*0.03);ws.tt=now;if(ws.tok<1){if(++ws.drops>300&&ws.terminate)ws.terminate();return false;}ws.tok--;return true;}
const cen=r=>Math.floor(r.N/2)*r.N+Math.floor(r.N/2);
const csafe=r=>new Set([cen(r),...neigh(r,cen(r))]);
function fresh(r,w,L){const b=mkBoard(r.N,r.M);b.mines=L;w.board=b;reveal(b,cen(r),w,[]);w.score=0;}
function startRace(r){r.day=MSK();r.t0=Date.now();r.layout=r.daily?seeded(dseed(r.day),()=>genNG(r,cen(r))):randMines(r,csafe(r));r.clients.forEach(w=>{if(!w.spec)fresh(r,w,r.layout);});sendAll(r);}
function regen(r,w){fresh(r,w,r.daily?r.layout:randMines(r,csafe(r)));}
function rboard(r,w){const b=w.board;return {t:'rboard',s:w.slot,cells:zcells(b),own:zown(b),sk:sklist(b),fl:b.flags,bm:w.booms,pl:plist(r)};}
function raceAction(r,ws,m){
  if(r.status!=='play'||ws.ghost||ws.spec||!ws.board)return;
  const i=m.i;if(!Number.isInteger(i)||i<0||i>=r.N*r.N)return;
  if(!r.t0){if(m.t==='open')startRace(r);return;}
  const b=ws.board,ch=[];
  if(m.t==='chord')chord(b,i,ws,ch);
  else if(b.open[i])return;
  else if(m.t==='flag'){b.flag[i]^=1;b.flags+=b.flag[i]?1:-1;b.fs[i]=b.flag[i]?ws.skin:0;ch.push(i);}
  else if(m.t==='open'){if(b.flag[i])return;reveal(b,i,ws,ch);}
  if(b.status==='lost'){ws.booms++;regen(r,ws);bcast(r,rboard(r,ws));bcast(r,{t:'rboom',s:ws.slot});return;}
  if(b.safeOpen===r.N*r.N-r.M){b.status='won';ws.doneMs=Date.now()-r.t0;r.status='won';r.winner=ws.slot;r.end=Date.now();endRound(r);sendAll(r);return;}
  bcast(r,{t:'rdiff',s:ws.slot,ch:ch.map(k=>[k,val(b,k),b.owner[k],b.fs[k]]),fl:b.flags,pl:plist(r)});
}
wss.on('connection',(ws,req)=>{
  const ip=String(((req&&req.headers&&req.headers['x-forwarded-for'])||'').split(',')[0].trim()||(req&&req.socket&&req.socket.remoteAddress)||'?');
  if((ipN.get(ip)||0)>=20){if(ws.close)ws.close();return;}
  ipN.set(ip,(ipN.get(ip)||0)+1);ws.ip=ip;ws.tok=40;ws.tt=Date.now();ws.drops=0;ws.alive=true;
  ws.on('pong',()=>{ws.alive=true;});
  ws.room=null;ws.skin=0;
  ws.on('message',raw=>{
    ws.alive=true;if(!allow(ws))return;
    let m;try{m=JSON.parse(raw);}catch{return;}
    if(!m||typeof m!=='object'||m.t==='ping')return;
    if(m.t==='list'){const now=Date.now();if(now-(ws.ll||0)<1000)return;ws.ll=now;
      ws.send(JSON.stringify({t:'rooms',list:Object.values(rooms).filter(r=>r.vis&&[...r.clients].some(ok)).slice(0,40).map(r=>({code:r.code,title:r.title,N:r.N,md:r.mode,live:!!(r.t0&&r.status==='play'),pl:[...r.clients].filter(c=>!c.spec).map(c=>c.name)}))}));return;}
    if(m.t==='resume'){
      const r=rooms[m.code],g=r&&[...r.clients].find(c=>c.ghost&&c.pid&&c.pid===m.pid);
      if(!g)return ws.send(JSON.stringify({t:'error',code:'gone'}));
      clearTimeout(g.gts);['name','ci','score','skin','pid','slot','board','booms','doneMs','spec'].forEach(k=>{ws[k]=g[k];});
      g.ghost=false;g.room=null;r.clients.delete(g);r.clients.add(ws);ws.room=r;ws.ghost=false;
      sendFull(r,ws);bcast(r,{t:'pl',pl:plist(r)});return;}
    if(m.t==='create'||m.t==='join'){
      ws.name=String(m.name||'Игрок').replace(/[\u0000-\u001f]/g,'').slice(0,12);ws.pid=String(m.pid||'').slice(0,40);
      const nt=nameCheck(ws);if(nt)return ws.send(JSON.stringify({t:'error',code:nt}));seen(ws);
      ws.skin=Number.isInteger(m.skin)&&m.skin>=0&&m.skin<100?m.skin:0;if(DEVSK.includes(ws.skin)&&!ws.admin)ws.skin=0;ws.dev=!!ws.admin;
      if(m.t==='create'){
        if(!canCreate(ws.ip))return ws.send(JSON.stringify({t:'error',code:'rate'}));
        const c=genCode(),md=['ng','race','daily','lives'].includes(m.mode)?m.mode:'n';
        const title=String(m.title||'').replace(/[\u0000-\u001f]/g,'').trim().slice(0,24)||(ws.name+"'s server");
        const r=newRoom(c,m.size==='c'?'c':m.size,md,m.vis!==false,m.size==='c'?{n:m.cn,m:m.cm}:null,title);
        if(r.mode==='ng'&&r.M>0.2*r.N*r.N)r.mode='n';
        rooms[c]=r;enter(ws,r,m.col);}
      else{const r=rooms[m.code];
        if(!r)return ws.send(JSON.stringify({t:'error',code:'nf'}));
        const prog=!!(r.t0&&r.status==='play'),pl=[...r.clients].filter(c=>!c.spec).length;
        if(prog?r.clients.size>=16:pl>=(r.race?6:COLORS.length))return ws.send(JSON.stringify({t:'error',code:'full'}));
        enter(ws,r,m.col);}
      return;}
    if(m.t==='leave'){leave(ws);return;}
    const r=ws.room;if(!r)return;
    if(m.t==='chat'){const now=Date.now();if(now-(ws.lc||0)<700)return;ws.lc=now;const x=String(m.text||'').slice(0,200);if(!x)return;const o={t:'chat',n:ws.name,c:ws.ci,x,dv:!!ws.dev};r.chat.push(o);if(r.chat.length>50)r.chat.shift();bcast(r,o);return;}
    if(m.t==='vote'){if(m.a==='restart')startVote(r,ws);return;}
    if(ws.spec)return;
    if(r.race){raceAction(r,ws,m);return;}
    if(r.status!=='play')return;
    const i=m.i;if(!Number.isInteger(i)||i<0||i>=r.N*r.N)return;
    const ch=[];
    if(m.t==='chord'&&r.mines)chord(r,i,ws,ch);
    else if(r.open[i])return;
    else if(m.t==='flag'){r.flag[i]^=1;r.flags+=r.flag[i]?1:-1;r.fs[i]=r.flag[i]?ws.skin:0;ch.push(i);}
    else if(m.t==='open'){if(r.flag[i])return;if(!r.mines){place(r,i);r.t0=Date.now();armTimer(r);}reveal(r,i,ws,ch);}
    if(r.status==='play'&&r.safeOpen===r.N*r.N-r.M)r.status='won';
    if(r.status!=='play'&&!r.end)r.end=Date.now();
    if(r.status!=='play'){endRound(r);sendAll(r);}
    else bcast(r,{t:'diff',lv:r.lives,ch:ch.map(k=>[k,val(r,k),r.owner[k],r.fs[k]]),fl:r.flags,el:el(r),run:run(r),pl:plist(r)});
  });
  ws.on('close',()=>{ipN.set(ip,Math.max(0,(ipN.get(ip)||1)-1));ghostify(ws);});
});
setInterval(()=>{if(!wss.clients)return;wss.clients.forEach(w=>{if(w.alive===false){if(w.terminate)w.terminate();return;}w.alive=false;try{w.ping();}catch(e){}});},30000);
server.listen(process.env.PORT||3000,()=>console.log('Сервер запущен: http://localhost:3000'));
const TYPES={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.png':'image/png'};
const PUB=['/offline-core.js','/index.html','/manifest.json','/sw.js','/icon-192.png','/icon-512.png','/.well-known/assetlinks.json','/music.mp3'];
server.removeAllListeners('request');
server.on('request',(req,res)=>{
  let f=req.url.split('?')[0];if(f==='/')f='/index.html';
  if(f==='/api/cloud')return apiCloud(req,res);
  if(!PUB.includes(f)){res.writeHead(404);return res.end('not found');}
  if(f==='/offline-core.js')return sendCore(res);
  if(f==='/music.mp3')return sendAudio(req,res);
  fs.readFile(path.join(__dirname,f),(e,d)=>{
    if(e){res.writeHead(404);return res.end('not found');}
    res.writeHead(200,{'Content-Type':TYPES[path.extname(f)]});res.end(d);
  });
});

function sendAudio(req,res){
  const p=path.join(__dirname,'music.mp3');
  fs.stat(p,(e,st)=>{
    if(e){res.writeHead(404);return res.end('no music');}
    const rg=/bytes=(\d*)-(\d*)/.exec(req.headers.range||'');let a=0,b=st.size-1;
    if(rg){a=rg[1]?+rg[1]:0;b=rg[2]?Math.min(+rg[2],b):b;}
    if(a>b||a>=st.size){res.writeHead(416,{'Content-Range':'bytes */'+st.size});return res.end();}
    const h={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':b-a+1,'Cache-Control':'public, max-age=86400'};
    if(rg){h['Content-Range']='bytes '+a+'-'+b+'/'+st.size;res.writeHead(206,h);}else res.writeHead(200,h);
    fs.createReadStream(p,{start:a,end:b}).pipe(res);
  });
}

const crypto=require('crypto');
const hsh=x=>crypto.createHash('sha256').update(String(x)).digest();
const ADM=process.env.ADMIN_KEY||'';
const badIp=new Map();
function isKey(ws,k){
  if(!ADM||!k)return false;
  const b=badIp.get(ws.ip)||{n:0,t:0};
  if(b.n>=10&&Date.now()-b.t<3600000)return false;
  const good=crypto.timingSafeEqual(hsh(k),hsh(ADM));
  if(good)badIp.delete(ws.ip);else badIp.set(ws.ip,{n:b.n+1,t:Date.now()});
  return good;
}
function finishAct(r,ws,b,ch){
  if(r.race){
    if(b.safeOpen===r.N*r.N-r.M){b.status='won';ws.doneMs=Date.now()-r.t0;r.status='won';r.winner=ws.slot;r.end=Date.now();endRound(r);sendAll(r);return;}
    bcast(r,{t:'rdiff',s:ws.slot,ch:ch.map(k=>[k,val(b,k),b.owner[k],b.fs[k]]),fl:b.flags,pl:plist(r)});
  }else{
    if(r.status==='play'&&r.safeOpen===r.N*r.N-r.M)r.status='won';
    if(r.status!=='play'&&!r.end)r.end=Date.now();
    if(r.status!=='play'){endRound(r);sendAll(r);}
    else bcast(r,{t:'diff',ch:ch.map(k=>[k,val(r,k),r.owner[k],r.fs[k]]),fl:r.flags,el:el(r),run:run(r),pl:plist(r)});
  }
}
function cheat(ws,m){
  const r=ws.room;if(!r||ws.spec||ws.ghost)return;
  const b=r.race?ws.board:r;if(!b||!b.mines)return;
  if(m.a==='god'){ws.god=!ws.god;ws.send(JSON.stringify({t:'god',on:ws.god}));return;}
  if(m.a==='xray'){const a=[];for(let i=0;i<b.N*b.N;i++)if(b.mines[i]&&!b.open[i])a.push(i);ws.send(JSON.stringify({t:'xray',mines:a}));return;}
  if(r.status!=='play')return;
  const ch=[],n=b.N*b.N;
  if(m.a==='safe'){const c=[];for(let i=0;i<n;i++)if(!b.mines[i]&&!b.open[i]&&!b.flag[i])c.push(i);if(!c.length)return;reveal(b,c[Math.floor(Math.random()*c.length)],ws,ch);}
  else if(m.a==='allsafe'){for(let i=0;i<n;i++)if(!b.mines[i]&&!b.open[i]){if(b.flag[i]){b.flag[i]=0;b.flags--;b.fs[i]=0;}reveal(b,i,ws,ch);}}
  else if(m.a==='flagall'){for(let i=0;i<n;i++)if(b.mines[i]&&!b.flag[i]&&!b.open[i]){b.flag[i]=1;b.flags++;b.fs[i]=ws.skin;ch.push(i);}}
  else return;
  finishAct(r,ws,b,ch);
}
wss.on('connection',ws=>{
  ws.prependListener('message',raw=>{
    let m;try{m=JSON.parse(raw);}catch{return;}
    if(m&&m.ak&&!ws.admin&&(m.t==='create'||m.t==='join'||m.t==='resume')){ws.admin=isKey(ws,m.ak);ws.dev=ws.admin;}
  });
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw);}catch{return;}
    if(!m||typeof m!=='object')return;
    if(m.t==='admin'){ws.admin=isKey(ws,m.key);ws.dev=ws.admin;ws.send(JSON.stringify({t:'admin',ok:!!ws.admin,nokey:!ADM}));return;}
    if(m.t==='cheat'&&ws.admin)cheat(ws,m);
  });
});

function lifeMs(N){const P=[[15,60],[35,120],[80,240],[120,660]];if(N<=15)return Math.max(30,Math.round(60*N/15))*1000;for(let i=1;i<P.length;i++)if(N<=P[i][0]){const[a,x]=P[i-1],[b,y]=P[i];return Math.round(x+(y-x)*(N-a)/(b-a))*1000;}return 660000;}
function armTimer(r){if(!r.limit)return;r.tm=setTimeout(()=>{if(rooms[r.code]===r&&r.status==='play'){r.status='lost';r.timeout=true;r.end=Date.now();endRound(r);sendAll(r);}},r.limit);}
const DEVSK=[75,76,77,78,79];
const DEVN=(process.env.DEV_NAMES||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
function nameCheck(ws){
  const nm=ws.name.toLowerCase(),def=nm==='игрок'||nm==='player';
  if(!ws.admin&&ADM&&DEVN.includes(nm))return 'reserved';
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

console.log('Режим создателя: ADMIN_KEY '+(ADM?'задан':'НЕ ЗАДАН')+' | защищённые ники (DEV_NAMES): '+(DEVN.join(', ')||'нет'));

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
      const mt=/^(\d{1,2})-([0-9A-Fa-f]{10})$/.exec(String(m.code||'').trim()),nm=String(m.name||'').trim().slice(0,12);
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


// ===== ХРАНИЛИЩЕ (Upstash Redis): постоянный список ников, привязка ника к устройству, подарки офлайн =====
const R_URL=(process.env.UPSTASH_REDIS_REST_URL||'').replace(/\/+$/,''),R_TOK=process.env.UPSTASH_REDIS_REST_TOKEN||'';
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
const isDef=n=>/^(игрок|player)\s*\d*$/i.test(n);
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
    try{const m=JSON.parse(raw);if(m&&(m.t==='create'||m.t==='join'))ws.did=String(m.did||'').replace(/[^\w-]/g,'').slice(0,40);}catch{}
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


// ===== КАМПАНИЯ: 30 готовых уровней (6 глав по 5) =====
const CAMPLV=[];
[[8,9,10,11,12],[12,13,14,16,18],[18,20,22,24,26],[26,28,30,32,34],[34,38,42,46,50],[50,54,58,62,66]].forEach((row,c)=>row.forEach((n,k)=>CAMPLV.push({n,m:Math.round(n*n*[0.12,0.13,0.14,0.15,0.16,0.17][c]),c,k})));
const CLAY=new Map();
function campLayout(lv){
  if(CLAY.has(lv))return CLAY.get(lv);
  const d=CAMPLV[lv],tmp={N:d.n,M:d.m},st=cen(tmp);let g=null,m=null;
  for(let v=0;v<12&&!m;v++){
    g=seeded(dseed('camp-'+lv+'-'+v),()=>genNG(tmp,st));
    if(solve(d.n,numbers(d.n,g),st,d.m).solved)m=g;
  }
  m=m||g;CLAY.set(lv,m);return m;
}
function setupCamp(r,lv){
  r.camp=lv;r.mines=Uint8Array.from(campLayout(lv));
  reveal(r,cen(r),{ci:-1,score:0,skin:0},[]);
}
const enter0=enter;
enter=function(ws,r,want){
  const lv=ws.wantCamp;ws.wantCamp=null;
  if(Number.isInteger(lv)&&CAMPLV[lv]&&r.clients.size===0&&!r.mines&&!r.t0){
    const d=CAMPLV[lv];
    Object.assign(r,newRoom(r.code,'c','ng',false,{n:d.n,m:d.m},'🗺 '+(d.c+1)+'-'+(d.k+1)));
    setupCamp(r,lv);
  }
  enter0(ws,r,want);
};
const full0=full;
full=function(r){const o=full0(r);if(r.camp!=null)o.camp=r.camp;return o;};
const doRestart0=doRestart;
doRestart=function(r){
  const lv=r.camp;
  if(lv==null)return doRestart0(r);
  const sa=sendAll;sendAll=()=>{};
  try{doRestart0(r);}finally{sendAll=sa;}
  const n=rooms[r.code];setupCamp(n,lv);sendAll(n);
};
wss.on('connection',ws=>{
  if(ws.prependListener)ws.prependListener('message',raw=>{
    try{const m=JSON.parse(raw);if(m&&(m.t==='create'||m.t==='join'))ws.wantCamp=(m.t==='create'&&Number.isInteger(m.camp))?m.camp:null;}catch{}
  });
});
setTimeout(()=>{CAMPLV.forEach((_,i)=>setTimeout(()=>{try{campLayout(i);}catch(e){}},i*500));},5000);


// ===== ОФФЛАЙН: этот же код сервера, обёрнутый для запуска прямо в браузере =====
let CORE_SRC=null;
function sendCore(res){
  try{
    if(!CORE_SRC){
      const src=fs.readFileSync(__filename,'utf8').replace('a.length>=8||','a.length>=800||');
      CORE_SRC='window.__SAPER_CORE=function(require,process,__dirname,Buffer,__filename){\n'+src+'\n};\n';
    }
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache'});res.end(CORE_SRC);
  }catch(e){res.writeHead(500);res.end('core error');}
}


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
