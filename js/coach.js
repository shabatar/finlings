// The coach answers one question at any moment: "what should I do next, and why?". Pure logic, so tests can run it without a browser.
(function(g){const FL=g.FL,Sim=FL.sim,SP=FL.species,C=FL.catalog;const t=(a,b)=>FL.t(a,b);
const count=(h,k)=>h.fish.filter(f=>f.issues&&f.issues[k]).length;
const worst=(h,k)=>{const f=h.fish.find(x=>x.issues&&x.issues[k]);return f?Sim.spName(SP.get(f.sp)||{n:'fish'}):''};
FL.coach={
 // Returns {key,lvl,text,panel,arg} or null. lvl: bad (act now), warn (act soon), tip (teaching), goal (what to aim for).
 next(s){const h=s.habitats[s.active],cx=s.cfg.complexity,n=h.fish.length,w=h.w,l=Sim.levels(h);const expert=cx==='expert',simple=cx==='simple';const totalFish=s.habitats.reduce((a,x)=>a+x.fish.length,0);
  if(!n&&!totalFish)return{key:'first_fish',lvl:'tip',text:t('Choose your first fish. The Good starters list only shows fish that will thrive here.'),panel:'shop'};
  if(n){
   const fail=Object.keys(h.failures||{}).find(k=>h.failures[k]);if(fail){const e=Sim.eq(h,fail);return{key:'fail',lvl:'bad',text:t('Your {e} has broken down. Repair it.',{e:t(e?.name||fail)}),panel:'care'}}
   if(h.stuckHeater)return{key:'stuck',lvl:'bad',text:t('The heater thermostat is stuck. Repair it before the water overheats.'),panel:'care'};
   const sick=h.fish.filter(f=>f.dis).length;if(sick)return{key:'sick',lvl:'bad',text:t('{n} of your fish look sick. See what can help.',{n:sick}),panel:'care'};
   const gasp=count(h,'oxygen'),amm=count(h,'ammonia'),nit=count(h,'nitrite');
   if(expert&&(gasp||amm||nit)){const fresh=h.lastTest&&s.t-h.lastTest.t<FL.DAY;if(!fresh)return{key:'behave',lvl:'bad',text:t('Your fish are behaving strangely. Test the water to find out why.'),panel:'water'};}
   if(gasp||(!expert&&l.sat<.45))return{key:'o2',lvl:'bad',text:t('Oxygen is too low and fish are gasping. Change some water and add aeration.'),panel:'care'};
   if(amm||(!expert&&l.nh3>.06))return{key:'nh3',lvl:'bad',text:simple?t('The water is poisoning your fish. Change half of it now and stop feeding today.'):t('Ammonia is at a toxic level. Change half the water now and stop feeding today.'),panel:'care'};
   if(nit||(!expert&&l.no2>1.5))return{key:'no2',lvl:'bad',text:simple?t('The water is poisoning your fish. Change half of it now and stop feeding today.'):t('Nitrite is at a toxic level. Change half the water now and feed less.'),panel:'care'};
   if(count(h,'cold')>n/2)return{key:'cold',lvl:'warn',text:h.eq.heater?t('{s} is too cold here. Turn the heater up.',{s:worst(h,'cold')}):t('{s} is too cold here. It needs a heater.',{s:worst(h,'cold')}),panel:'care'};
   if(count(h,'hot')>n/2)return{key:'hot',lvl:'warn',text:t('{s} is too warm here. Lower the heater or add cooling.',{s:worst(h,'hot')}),panel:'care'};
   const hasFood=Object.values(s.inv.food).some(x=>x>.0001);if(!hasFood)return{key:'nofood',lvl:'bad',text:t('You are out of food. Buy some before your fish go hungry.'),panel:'shop',arg:{tab:'food'}};
   if((count(h,'hungry')>n/2||count(h,'starving')>0))return{key:'hungry',lvl:'warn',text:t('Your fish are hungry. Feed them a small portion.'),panel:'feed'};
   if(count(h,'lonely')){const f=h.fish.find(x=>x.issues&&x.issues.lonely);return{key:'lonely',lvl:'warn',text:t('{s} lives in groups and is stressed alone. Get it some companions.',{s:worst(h,'lonely')}),panel:'spec',arg:{id:f.sp}}}
   if(h.kind==='pond'&&!h.eq.cover&&h.visitor&&s.t-h.visitor.t<30*FL.DAY)return{key:'predator',lvl:'warn',text:t('A predator has found your pond and will come back. A pond net stops most of them.'),panel:'shop',arg:{tab:'equip'}};
   if(count(h,'noHide')>n/2)return{key:'hide',lvl:'warn',text:t('Your fish have nowhere to hide. Add plants or decorations.'),panel:'shop',arg:{tab:'plants'}};
   if(h.eq.filter&&w.clog>.7)return{key:'clog',lvl:'warn',text:t('The filter is clogging up. Rinse it in old tank water, not under the tap.'),panel:'care'};
   if(l.dirt>.45)return{key:'dirt',lvl:'warn',text:t('The water is getting dirty, which makes trouble more likely. Change a quarter of it.'),panel:'care'};
   if(Sim.freezesSolid(h,s.city)&&!h.eq.heater&&(s.season==='autumn'||s.season==='winter'))return{key:'freeze',lvl:'warn',text:t('This pond freezes solid in {c} winters, which kills all fish. Choose a deeper pond or add a heater.',{c:s.city.name}),panel:'shop',arg:{tab:'hab'}};
   if(h.kind==='aquarium'&&!(s.inv.supplies.conditioner>0))return{key:'cond',lvl:'warn',text:t('You are out of water conditioner. Tap water chlorine harms fish and filter bacteria.'),panel:'shop',arg:{tab:'supplies'}};
  }
  const off=s.coachOff||{},tip=(key,text,panel,arg)=>off[key]?null:{key,lvl:'tip',text,panel,arg};const q=s.quests||{};let r;
  if(n){
   if(s.stats.feeds&&h.kind==='pond'&&!h.eq.cover&&s.cfg.rates&&s.cfg.rates.predators>0&&(r=tip('t_net',t('Herons, kingfishers and cats hunt garden ponds. A pond net is the best protection, and hiding places help too.'),'shop',{tab:'equip'})))return r;
   if(!s.stats.feeds&&(r=tip('t_feed',t('Time to feed. Open Feed the fish, then tap the water. A little food goes a long way.'),'feed')))return r;
   if(!q.cycled&&(r=tip('t_cycle',t('New water has no helpful bacteria yet. For the first weeks, feed lightly and change water when it gets dirty.'),'water')))return r;
   if(!s.stats.waterChanges&&(s.stats.days||0)>=3&&(r=tip('t_wc',t('Regular partial water changes keep fish healthy. Try changing a quarter of the water.'),'care')))return r;
  }
  if(off.goals)return null;const g=FL.quests.list.find(x=>!q[x.id]);return g?{key:'goal_'+g.id,lvl:'goal',text:t('Next goal: {q}',{q:t(g.name)}),panel:'menu',arg:{tab:'goals'}}:null}
};
// Every problem right now, across all homes, most urgent first. Each names the fix that would solve it; the UI turns that into a button.
FL.problems=s=>{const out=[];const add=(h,key,lvl,text,fix,nav,data)=>out.push({id:h.id+':'+key,key,lvl,text,fix,nav,data,hid:h.id,hname:h.name});
 s.habitats.forEach(h=>{const n=h.fish.length,w=h.w,l=Sim.levels(h),expert=s.cfg.complexity==='expert',simple=s.cfg.complexity==='simple';const care={panel:'care'},shopE={panel:'shop',arg:{tab:'equip'}};
  if(!n)return;for(const k of Object.keys(h.failures||{})){if(!h.failures[k])continue;const e=Sim.eq(h,k);add(h,'fail_'+k,'bad',t('Your {e} has broken down. Repair it.',{e:t(e?.name||k)}),'repair',care,{slot:k})}
  if(h.stuckHeater)add(h,'stuck','bad',t('The heater thermostat is stuck. Repair it before the water overheats.'),'repairStuck',care);
  const sick=h.fish.filter(f=>f.dis);if(sick.length)add(h,'sick','bad',t('{n} of your fish look sick. See what can help.',{n:sick.length}),'treat',care,{dis:sick[0].dis.id});
  const gasp=count(h,'oxygen'),amm=count(h,'ammonia'),nit=count(h,'nitrite');const fresh=h.lastTest&&s.t-h.lastTest.t<FL.DAY;
  if(expert&&(gasp||amm||nit)&&!fresh)add(h,'behave','bad',t('Your fish are behaving strangely. Test the water to find out why.'),'test',{panel:'water'});
  else{if(gasp||(!expert&&l.sat<.45))add(h,'o2','bad',t('Oxygen is too low and fish are gasping. Change some water and add aeration.'),'water25',care);
   if(amm||(!expert&&l.nh3>.06))add(h,'nh3','bad',simple?t('The water is poisoning your fish. Change half of it now and stop feeding today.'):t('Ammonia is at a toxic level. Change half the water now and stop feeding today.'),'water50',{panel:'water'});
   if(nit||(!expert&&l.no2>1.5))add(h,'no2','bad',simple?t('The water is poisoning your fish. Change half of it now and stop feeding today.'):t('Nitrite is at a toxic level. Change half the water now and feed less.'),'water50',{panel:'water'})}
  if(count(h,'cold')>n/2)add(h,'cold','warn',h.eq.heater?t('{s} is too cold here. Turn the heater up.',{s:worst(h,'cold')}):t('{s} is too cold here. It needs a heater.',{s:worst(h,'cold')}),h.eq.heater?'heatUp':'buyHeater',care);
  if(count(h,'hot')>n/2)add(h,'hot','warn',t('{s} is too warm here. Lower the heater or add cooling.',{s:worst(h,'hot')}),h.eq.heater&&(h.setT??25)>18?'heatDown':'buyFan',care);
  if(!Object.values(s.inv.food).some(x=>x>.0001))add(h,'nofood','bad',t('You are out of food. Buy some before your fish go hungry.'),'buyFood',{panel:'shop',arg:{tab:'food'}});
  else if((count(h,'hungry')>n/2||count(h,'starving')>0))add(h,'hungry','warn',t('Your fish are hungry. Feed them a small portion.'),'feed',{panel:'feed'});
  if(count(h,'lonely')){const f=h.fish.find(x=>x.issues&&x.issues.lonely);add(h,'lonely','warn',t('{s} lives in groups and is stressed alone. Get it some companions.',{s:worst(h,'lonely')}),'buyKin',{panel:'shop'},{sp:f.sp})}
  if(h.kind==='pond'&&!h.eq.cover&&h.visitor&&s.t-h.visitor.t<30*FL.DAY)add(h,'predator','warn',t('A predator has found your pond and will come back. A pond net stops most of them.'),'buyNet',shopE);
  if(count(h,'noHide')>n/2)add(h,'hide','warn',t('Your fish have nowhere to hide. Add plants or decorations.'),'buyPlant',{panel:'shop',arg:{tab:'plants'}});
  if(h.eq.filter&&w.clog>.7)add(h,'clog','warn',t('The filter is clogging up. Rinse it in old tank water, not under the tap.'),'rinse',care);
  if(l.dirt>.45)add(h,'dirt','warn',t('The water is getting dirty, which makes trouble more likely. Change a quarter of it.'),'water25',care);
  if(Sim.stockingPct(h)>=100&&Sim.nextTier(h))add(h,'crowded','warn',t('Getting crowded. A bigger home keeps the water stable for longer.'),'upgrade',{panel:'shop',arg:{tab:'hab'}});
  if(h.kind==='aquarium'&&!(s.inv.supplies.conditioner>0))add(h,'cond','warn',t('You are out of water conditioner. Tap water chlorine harms fish and filter bacteria.'),'buyCond',{panel:'shop',arg:{tab:'supplies'}})});
 // One-off events that have no lasting reading, such as a storm or a heron. They stay until dealt with, dismissed or two game days old.
 const live=new Set(['nh3','no2','o2','hunger','clog','dirt']);s.pending=(s.pending||[]).filter(p=>s.t-p.t<2*FL.DAY);const H=id=>s.habitats.find(x=>x.id===id)||s.habitats[s.active];
 for(const p of s.pending){if(live.has(p.act))continue;if(p.repair&&!H(p.h).failures?.[p.repair]&&!H(p.h).stuckHeater)continue;if(p.repair)continue;const h=H(p.h);const FIX={heatwave:'buyAir',storm:'water25',leaves:'buyNet',algae_bloom:'scrub',snails:'vacuum',jump:'buyLid',kill_pH:'water25',o2crash:'water25',predator:'buyNet',ice:'buyDeicer',no3:'water50',dry:'water10',cold:'heatUp',heater_fail:null};out.push({id:p.id,key:p.act||'event',lvl:p.lvl,text:p.msg,fix:FIX[p.act]||null,nav:{panel:p.act==='death'?'menu':'care',arg:p.act==='death'?{tab:'mem'}:undefined},hid:h.id,hname:h.name,pending:1})}
 const seen=new Set,res=[];for(const p of out){const k=p.hid+(p.fix||p.id);if(seen.has(k)&&p.fix)continue;seen.add(k);res.push(p)}const d=s.dismissed||{};const rank={bad:0,warn:1,info:2};return res.filter(p=>!(d[p.id]&&s.t<d[p.id])).sort((a,b)=>rank[a.lvl]-rank[b.lvl])};
// Fish book: every species the player has ever kept. Survives the fish themselves.
FL.book={sync(s){const b=s.book=s.book||{};for(const h of s.habitats)for(const f of h.fish){const r=b[f.sp]||(b[f.sp]={t:s.t,maxL:0,bred:0});if(f.L>r.maxL)r.maxL=+f.L.toFixed(1);if(f.gen&&!r.bred)r.bred=1}return b},
 local(s,top=30){const c=(g.FL_COUNTRIES||{})[s.country||s.city?.cc];if(!c)return[];const pick=(a,n)=>(a||[]).map(x=>SP.get(Math.abs(x))).filter(Boolean).slice(0,n);const fw=pick(c.fw,top),sw=pick(c.sw,top);const nf=Math.min(fw.length,Math.max(top-sw.length,Math.round(top*2/3)));return[...fw.slice(0,nf),...sw.slice(0,top-nf)]},
 localKept(s,top=30){const b=s.book||{};return FL.book.local(s,top).filter(sp=>b[sp.id]).length}};
})(typeof window!=='undefined'?window:globalThis);
