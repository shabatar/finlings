// Boot, save/load, main loop and away-time catch-up.
(function(g){const FL=g.FL,{clamp,HOUR,DAY}=FL,Sim=FL.sim,UI=FL.ui,R=FL.render,E=FL.events;
const KEY='finlings.save.v2';const Main=FL.main={};let st=null,last=0,acc=0,tAcc=0,hudT=0,panelT=0,saveT=0,histT=0;
const $=id=>document.getElementById(id);
const BAK=KEY+'.bak',CLAIM='finlings.claim';const TAB=Math.random().toString(36).slice(2);let blocked=false,lastBak=0,warned=false,catching=false;
const valid=s=>!!(s&&typeof s==='object'&&Array.isArray(s.habitats)&&s.habitats.length&&s.habitats.every(h=>h&&h.w&&Array.isArray(h.fish))&&s.city&&s.city.c&&s.cfg&&typeof s.t==='number'&&isFinite(s.t));
const save=()=>{if(!st||blocked)return;st.lastSeen=Date.now();const write=d=>localStorage.setItem(KEY,d);try{const data=JSON.stringify(st,(k,v)=>k==='_cl'?undefined:v);
  // Keep the previous good save as a backup, refreshed at most every ten minutes.
  if(Date.now()-lastBak>600e3){try{const prev=localStorage.getItem(KEY);if(prev)localStorage.setItem(BAK,prev);lastBak=Date.now()}catch(e){try{localStorage.removeItem(BAK)}catch(_){}}}
  try{write(data)}catch(e){localStorage.removeItem(BAK);write(data)}warned=false}catch(e){console.warn('save failed',e);if(!warned&&UI.toast){warned=true;UI.toast(FL.t('Your game could not be saved because browser storage is full or blocked. Download a save file from Settings.'),'bad')}}};
const read=k=>{try{const x=localStorage.getItem(k);if(!x)return null;const s=JSON.parse(x);return valid(s)?s:null}catch(e){return null}};
let restored=false;const loadSave=()=>{let raw=null;try{raw=localStorage.getItem(KEY)}catch(e){}const s=read(KEY);if(s)return s;const b=read(BAK);if(b&&raw){restored=true;return b}return b};
Main.parseSave=txt=>{try{const s=JSON.parse(txt);return valid(s)?s:null}catch(e){return null}};
Main.save=save;Main.reset=()=>{try{localStorage.removeItem(KEY);localStorage.removeItem(BAK)}catch(e){}st=null;location.reload()};
Main.relabel=()=>{if(st)for(const h of st.habitats){const d=FL.catalog.habitats[h.type];if(d)h.name=FL.t(d.name)}};
Main.adopt=async s=>{st=s;await begin();save()};
function migrate(s){s.custom=s.custom||[];s.stats=s.stats||{};if(FL.book)FL.book.sync(s);for(const c of s.custom){c.b=c.bb;FL.species.set(c.id,c)}s.cfg.rates=s.cfg.rates||E.PRESETS.balanced;return s}
async function catchUp(){if(catching)return;const cfg=st.cfg;const away=Date.now()-(st.lastSeen||Date.now());if(away<60e3||cfg.away==='pause'||st.speed===0)return;catching=true;const t0=st.t,fish0=st.habitats.reduce((a,x)=>a+x.fish.length,0);const cap=(cfg.away==='gentle'?60:30)*DAY;const dt=Math.min(away,cap);const before=st.log.length;const sum0={deaths:st.stats.deaths||0,coins:st.coins};
 st.ready=false;st.gentle=cfg.away==='gentle';const chunk=6*HOUR;let rem=dt;while(rem>0){const d=Math.min(chunk,rem);Sim.tick(st,d);rem-=d;await new Promise(r=>setTimeout(r))}st.gentle=false;st.ready=true;
 catching=false;st.lastSeen=Date.now();const days=dt/DAY;const coins=Math.round(st.coins-sum0.coins);const deaths=(st.stats.deaths||0)-sum0.deaths;const span=days>=1?FL.t('{n} days',{n:Math.round(days)}):FL.t('{n} hours',{n:Math.max(1,Math.round(dt/HOUR))});if(dt<HOUR/2)return;
 const rank={bad:0,warn:1,good:2,info:3};const events=st.log.filter(e=>e.t>t0).slice(0,40).sort((a,b)=>rank[a.lvl]-rank[b.lvl]).slice(0,8);let advice=null;try{const c=FL.coach.next(st);if(c&&c.lvl!=='goal'&&!events.some(e=>e.msg===c.text))advice=c.text}catch(e){}const report={span:FL.t('You were gone for {d}.',{d:span}),coins,deaths,fishNow:st.habitats.reduce((a,x)=>a+x.fish.length,0),fish0,events,advice};Main.lastReport=report;Main._pendingReport=report}
async function showCatch(){await catchUp();if(Main._pendingReport){UI.awayReport(Main._pendingReport);Main._pendingReport=null}UI.hud();UI.coach()}
function stolen(){if(blocked)return;save();blocked=true;FL.audio.suspend();UI.blocked(()=>location.reload())}
async function claimTab(){try{const bc=new BroadcastChannel('finlings');bc.onmessage=e=>{if(e.data&&e.data.claim&&e.data.claim!==TAB)stolen()};bc.postMessage({claim:TAB})}catch(e){}try{addEventListener('storage',e=>{if(e.key===CLAIM&&e.newValue&&!e.newValue.startsWith(TAB))stolen()});localStorage.setItem(CLAIM,TAB+':'+Date.now())}catch(e){}await new Promise(r=>setTimeout(r,150))}
async function begin(){migrate(st);const langOk=await FL.setLang(st.cfg.lang||'en');Main.relabel();const urlTest=new URLSearchParams(location.search).get('test');if(urlTest==='1')Sim.setTestMode(st,true);if(urlTest==='0')Sim.setTestMode(st,false);st._cl=Sim.climateAt(st.city,st.t,st);st.ready=true;Sim.tick(st,1000,{});await catchUp();$('loading').hidden=true;$('wizard').hidden=true;UI.start(st);if(!langOk)UI.toast(FL.t('The {l} translation is not ready yet, so English is shown for now.',{l:FL.LANGS[st.cfg.lang]||''}),'warn');if(restored){restored=false;UI.toast(FL.t('Your save was damaged, so the last backup was restored.'),'warn')}if(Main._pendingReport){UI.awayReport(Main._pendingReport);Main._pendingReport=null}R.resize();last=performance.now();if(!Main._raf){Main._raf=requestAnimationFrame(loop)}}
let sndT=0;function loop(now){Main._raf=requestAnimationFrame(loop);if(!st||blocked||catching)return;let dt=(now-last)/1000;last=now;if(dt>60&&!document.hidden&&Date.now()-(st.lastSeen||0)>60e3){showCatch();dt=.05}const simDt=Math.min(dt,1);if(dt>.25)dt=.05;const vdt=dt*Main.animRate(st.speed);tAcc+=vdt;sndT+=dt;if(sndT>.25){sndT=0;FL.audio.scene(st.habitats[st.active],st._cl||Sim.climateAt(st.city,st.t,st),st.season)}
 // Simulation time. Bigger timesteps are fine since chemistry is integrated with exact exponentials.
 const simMs=simDt*1000*st.speed;acc+=simMs;if(acc>=(st.speed>=60?0:1000)&&acc>0){const step=acc;acc=0;Sim.tick(st,step,{})}
 st.liveEat=st.speed<=600?st.habitats[st.active]?.id:null;R.frame(st,vdt,tAcc,dt);
 histT+=simMs;if(histT>6*HOUR||(!st.habitats[0].hist)){histT=0;for(const h of st.habitats){h.hist=h.hist||[];h.hist.push([+h.w.tan.toFixed(2),+h.w.no2.toFixed(2),+h.w.no3.toFixed(1),+h.w.T.toFixed(1)]);if(h.hist.length>240)h.hist.shift()}}
 hudT+=dt;if(hudT>.25){hudT=0;UI.hud()}panelT+=dt;if(panelT>1.5){panelT=0;UI.liveRefresh()}saveT+=dt;if(saveT>20){saveT=0;save()}}
async function boot(){try{Sim.loadSpecies(g.FL_FISH||[])}catch(e){console.error(e)}
 const cvs=$('cv');R.init(cvs);cvs.addEventListener('pointerup',e=>{if(st)UI.stageClick(e)});addEventListener('resize',()=>{R.resize();st&&UI.hud()});document.addEventListener('visibilitychange',()=>{if(document.hidden){save();FL.audio.suspend()}else{FL.audio.resume();if(st&&!blocked){const away=Date.now()-(st.lastSeen||Date.now());if(away>60e3&&st.speed>0)showCatch()}}});const wake=()=>FL.audio.init();addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);addEventListener('pagehide',save);
 addEventListener('keydown',e=>{if(!st||e.target.matches('input,select,textarea')||document.querySelector('.modal'))return;const k=e.key;if(k===' '){e.preventDefault();UI.setSpeed(st.speed===0?1:0)}else if(/^[1-9]$/.test(k))UI.setSpeed([0,1,2,3,10,60,600,3600,86400][+k-1]);else if(k==='f')UI.toggle('feed');else if(k==='m')UI.toggleMute();else if(k==='Escape')UI.close()});
 if('serviceWorker'in navigator&&location.protocol.startsWith('http')){navigator.serviceWorker.register('sw.js').catch(()=>{})}
 const lang=(navigator.language||'en').slice(0,2);const guess=FL.LANGS[lang]?lang:'en';
 await claimTab();const s=loadSave();if(s){st=s;await begin();return}
 await FL.setLang(guess);$('loading').hidden=true;R.wizardScene();
 UI.wizard(async o=>{const rates={...E.PRESETS[o.events]};st=Sim.newGame({t:Date.now(),city:o.city,habitat:o.habitat,complexity:o.complexity,events:o.events,rates,scientific:o.scientific,facts:o.facts,imaginary:o.imaginary,lang:o.lang});if(o.test)Sim.setTestMode(st,true);st.speed=600;st.lastSeen=Date.now();await begin();save();UI.toast(FL.t('Welcome! These fish will all do well in your new home.'),'good');UI.open('shop')})}
if(g.FL_FISH)boot();else{Promise.all(['data/fish.js','data/countries.js'].map(FL.loadScript)).then(boot).catch(e=>{document.getElementById('loading').textContent='Could not load game data: '+e.message})}
Main.state=()=>st;
// How fast things move on screen. 1x, 2x and 3x are exact. Above that the clock keeps racing but fish level off, so they stay watchable.
Main.animRate=v=>v<=0?0:v<=3?v:v<=10?4:5;
})(window);
