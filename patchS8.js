const fs=require('fs');let s=fs.readFileSync('server.js','utf8');
s+=`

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
`;
fs.writeFileSync('server.js',s);console.log('готово');
