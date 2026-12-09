const fs=require('fs');let s=fs.readFileSync('index.html','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("if(own)drawFlag(c,S/2,S/2,S*0.88,i);else","if(own){cvs.dataset.sk=i;cvs.dataset.sz=S;drawFlag(c,S/2,S/2,S*0.88,i);}else");
fs.writeFileSync('index.html',s);console.log('готово');
