const fs=require('fs');let s=fs.readFileSync('index.html','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("'sets','plog'].forEach","'sets','plog','adm'].forEach");
R("nametaken:'nameTaken',reserved:'nameReserved'}","nametaken:'nameTaken',reserved:'nameReserved',badcode:'badCode'}");
fs.writeFileSync('index.html',s);console.log('готово');
