const fs=require('fs');let s=fs.readFileSync('index.html','utf8');
const R=(a,b)=>{if(!s.includes(a)){console.log('НЕ НАЙДЕНО: '+a.slice(0,70));return;}s=s.split(a).join(b);};
R("const DICT={\n",`const DICT={
mLives:['❤️ Жизни','❤️ Lives'],mLivesSub:['3 жизни и таймер','3 lives and a timer'],
nameTaken:['Этот ник уже занят','This nickname is taken'],nameReserved:['Этот ник принадлежит разработчику','This nickname belongs to the developer'],
timeUp:['⏰ Время вышло!','⏰ Time is up!'],
`);
R("document.body.appendChild(pn);","$('game').appendChild(pn);");
R("function use(a){if(!warned){warned=true;toast(L2(['🛠 Партия с читами не идёт в статистику','🛠 Cheated games are not counted in stats']),'#9ca3af');}window.CHEATED=true;send({t:'cheat',a});}","function use(a){send({t:'cheat',a});}");
R("  b((GOD?'☑ ':'☐ ')+L2(['Режим бога','God mode']),()=>use('god'));\n}","  b((GOD?'☑ ':'☐ ')+L2(['Режим бога','God mode']),()=>use('god'));\n  b('✕ '+L2(['Закрыть','Close']),()=>{pn.style.display='none';});\n}");
R("['ng',tr('mNg'),tr('mNgSub')],['race',tr('mRace'),tr('mRaceSub')]],sv[1])","['ng',tr('mNg'),tr('mNgSub')],['race',tr('mRace'),tr('mRaceSub')],['lives',tr('mLives'),tr('mLivesSub')]],sv[1])");
R("gone:'gone',rate:'tooFast'}","gone:'gone',rate:'tooFast',nametaken:'nameTaken',reserved:'nameReserved'}");
R("gmode==='daily'?' 📅':'')+' · ⏱ ');","gmode==='daily'?' 📅':gmode==='lives'?' ❤️':'')+(window.TLIM?' · ⏳ ':' · ⏱ '));");
R("sp.textContent=secs()+' '+tr('sec');l1.appendChild(sp);a.appendChild(l1);","sp.textContent=(window.TLIM?Math.max(0,Math.ceil(window.TLIM/1000)-secs())+' ':secs()+' ')+tr('sec');l1.appendChild(sp);a.appendChild(l1);");
R("if(status!=='play')a.appendChild(el('div','',status==='won'?tr('won'):tr('lost')));}","if(status!=='play')a.appendChild(el('div','',status==='won'?tr('won'):window.TIMEOUT?tr('timeUp'):tr('lost')));}");
R("  if(window.SPEC)a.appendChild(el('div','',tr('watching')));","  if(gmode==='lives'&&!R.RACE)a.appendChild(el('div','','❤️'.repeat(Math.max(0,window.LIVES==null?3:window.LIVES))||'💀'));\n  if(window.SPEC)a.appendChild(el('div','',tr('watching')));");
R("n.textContent=(p.sp?'👻 ':'')+p.n;","n.textContent=(p.sp?'👻 ':'')+(p.dv&&window.devTag?window.devTag()+' ':'')+p.n;");
R("e.textContent=secs()+' '+tr('sec');},500);","e.textContent=(window.TLIM?Math.max(0,Math.ceil(window.TLIM/1000)-secs())+' ':secs()+' ')+tr('sec');},500);");
R("const ic=r.md==='ng'?' 🧠':r.md==='race'?' 🏁':'';","const ic=r.md==='ng'?' 🧠':r.md==='race'?' 🏁':r.md==='lives'?' ❤️':'';");
R("function musicStart(){\n  if(started||!SET.mus)return;started=true;","function musicStart(){\n  if(started||!SET.mus||window.__music)return;started=true;");
fs.writeFileSync('index.html',s);console.log('готово');
