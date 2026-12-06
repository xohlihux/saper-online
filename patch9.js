const fs=require('fs');let s=fs.readFileSync('index.html','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("ab.id='adm';","ab.id='chbtn';");
R("#bar #fm,#bar #adm,#bar #skbtn{","#bar #fm,#bar #chbtn,#bar #skbtn{");
R("n.textContent=(p.sp?'👻 ':'')+(p.dv&&window.devTag?window.devTag()+' ':'')+p.n;","n.textContent=(p.sp?'👻 ':'')+p.n;if(p.dv&&window.devTag){const t=el('span','',window.devTag()+' ');t.style.cssText='font-size:10px;color:#f43f5e';d.append(t);}");
fs.writeFileSync('index.html',s);console.log('готово');
