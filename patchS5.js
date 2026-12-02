const fs=require('fs');let s=fs.readFileSync('server.js','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("if(!ws.admin&&DEVN.includes(nm))return 'reserved';","if(!ws.admin&&ADM&&DEVN.includes(nm))return 'reserved';");
R("ws.send(JSON.stringify({t:'admin',ok:!!ws.admin}));","ws.send(JSON.stringify({t:'admin',ok:!!ws.admin,nokey:!ADM}));");
s+="\nconsole.log('Режим создателя: ADMIN_KEY '+(ADM?'задан':'НЕ ЗАДАН')+' | защищённые ники (DEV_NAMES): '+(DEVN.join(', ')||'нет'));\n";
fs.writeFileSync('server.js',s);console.log('готово');
