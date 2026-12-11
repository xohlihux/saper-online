const fs=require('fs');let s=fs.readFileSync('server.js','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("const PUB=['/index.html',","const PUB=['/offline-core.js','/index.html',");
R("if(f==='/music.mp3')return sendAudio(req,res);","if(f==='/offline-core.js')return sendCore(res);\n  if(f==='/music.mp3')return sendAudio(req,res);");
s+=`

// ===== ОФФЛАЙН: этот же код сервера, обёрнутый для запуска прямо в браузере =====
let CORE_SRC=null;
function sendCore(res){
  try{
    if(!CORE_SRC){
      const src=fs.readFileSync(__filename,'utf8').replace('a.length>=8||','a.length>=800||');
      CORE_SRC='window.__SAPER_CORE=function(require,process,__dirname,Buffer,__filename){\\n'+src+'\\n};\\n';
    }
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache'});res.end(CORE_SRC);
  }catch(e){res.writeHead(500);res.end('core error');}
}
`;
fs.writeFileSync('server.js',s);console.log('готово');
