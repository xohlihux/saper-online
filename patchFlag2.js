const fs=require('fs');let s=fs.readFileSync('index.html','utf8');
const a=s.indexOf("const drawFlag0=drawFlag;"),b=s.indexOf("setInterval(()=>{\n  if(!FXOK()||document.hidden)return;\n  const gm=$('game');");
if(a<0||b<0||b<a){console.log('НЕ НАЙДЕНО: старый блок флажков');process.exit(1);}
const NEW=`const drawFlag0=drawFlag;
const SPR=new Map();
function sprite(c,sq,id,sx){
  const W=Math.ceil(sq*1.5*sx),key=id+'|'+sq+'|'+W+'|'+c.font;
  let r=SPR.get(key);if(r)return r;
  if(SPR.size>240)SPR.clear();
  const cv2=document.createElement('canvas');cv2.width=cv2.height=W;
  const g=cv2.getContext('2d');g.scale(sx,sx);g.textAlign='center';g.textBaseline='middle';g.font=c.font;
  drawFlag0(g,W/sx/2,W/sx/2,sq,id);
  r={cv:cv2,W};SPR.set(key,r);return r;
}
drawFlag=function(c,cx,cy,s,id){
  if(!FXOK())return drawFlag0(c,cx,cy,s,id);
  const k=SK[id]||SK[0],t=performance.now()/1000;
  let ph;
  if(c.canvas===cv){const q=C*scale;ph=(Math.floor((cx-ox)/q)*7.13+Math.floor((cy-oy)/q)*3.77)%6.283;}else ph=(id*0.9)%6.283;
  if(k.e){
    c.save();c.translate(cx,cy+s*0.32);c.rotate(Math.sin(t*2.2+ph)*0.05);const sc=1+Math.sin(t*2.8+ph)*0.02;c.scale(sc,sc);
    drawFlag0(c,0,-s*0.32,s,id);c.restore();
  }else{
    const m=c.getTransform?c.getTransform():null,sx=m?Math.hypot(m.a,m.b)||1:1,sq=Math.max(8,Math.round(s)),sp=sprite(c,sq,id,sx),f=s/sq,Wc=sp.W/sx*f,n=s>=30?40:28;
    const left=cx-Wc/2,top=cy-Wc/2,poleX=cx-s*0.2+s*0.07,fw=s*0.53,sw=sp.W/n,dw=Wc/n;
    for(let j=0;j<n;j++){
      const xc=left+(j+0.5)*dw,u=Math.max(0,Math.min(1,(xc-poleX)/fw)),dy=Math.sin(t*6-u*5+ph)*s*0.04*u;
      c.drawImage(sp.cv,j*sw,0,sw,sp.W,left+j*dw,top+dy,dw+0.6,Wc);
    }
  }
  if(k.r>=2&&k.r<=4){
    const a=Math.max(0,Math.sin(t*2.2+ph*1.7));
    if(a>0.55){c.save();c.globalAlpha=(a-0.55)/0.45;c.fillStyle=k.r>=3?'#fde047':'#ffffff';c.font='bold '+Math.max(6,s*0.3)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('✦',cx+s*0.24,cy-s*0.3);c.restore();}
  }
};
`;
s=s.slice(0,a)+NEW+s.slice(b);
fs.writeFileSync('index.html',s);console.log('готово');
