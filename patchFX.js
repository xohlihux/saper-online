const fs=require('fs');let s=fs.readFileSync('index.html','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("let TC=TH.neon;","let TC=TH.neon;window.__TC=TC;");
R("(P.th||{})[SET.theme])?TH[SET.theme]:TH.neon;","(P.th||{})[SET.theme])?TH[SET.theme]:TH.neon;window.__TC=TC;");
R("function drawB(b,bx,by,s,w,h){","function drawB(b,bx,by,s,w,h){if(window.__fxB&&window.__fxB(b,bx,by,s,w,h))return;");
fs.writeFileSync('index.html',s);console.log('готово');
