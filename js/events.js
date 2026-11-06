// Random and condition-driven events. Hazards are per game-day and scaled by the player's chosen frequency per category.
// Negative events accelerate with dirty water: hazard x (1 + 3 * dirt), matching how neglect compounds in real fishkeeping.
(function(g){const FL=g.FL,{clamp,pick,DAY,HOUR}=FL,S=FL.science,C=FL.catalog,Sim=FL.sim,SP=FL.species,t=(...a)=>FL.t(...a);
const E=FL.events={};
E.CATS=['equipment','disease','weather','predators','biology','good'];
E.PRESETS={off:{equipment:0,disease:0,weather:0,predators:0,biology:0,good:0},calm:{equipment:.3,disease:.3,weather:.5,predators:.3,biology:.4,good:1},balanced:{equipment:1,disease:1,weather:1,predators:1,biology:1,good:1},eventful:{equipment:2,disease:2,weather:2,predators:2,biology:2,good:1.5},chaos:{equipment:4,disease:4,weather:4,predators:4,biology:4,good:2}};
const anyFish=h=>h.fish.length>0;
const fw=h=>h.w.sal<3;
const LIST=[
 // base per-day chance
 {id:'heater_fail',cat:'equipment',p:.006,when:h=>h.eq.heater&&!h.failures.heater,run(s,h){h.failures.heater=1;Sim.alert(s,'bad',t('The heater has stopped working. The water will drift towards room temperature.'),h,{repair:'heater'})}},
 {id:'heater_stuck',cat:'equipment',p:.0015,when:h=>h.eq.heater&&h.kind==='aquarium'&&!h.stuckHeater,run(s,h){h.stuckHeater=true;Sim.alert(s,'bad',t('The heater thermostat is stuck on! The water is getting hotter and hotter.'),h,{repair:'stuck'})}},
 {id:'filter_fail',cat:'equipment',p:.006,dirty:1,when:h=>h.eq.filter&&!h.failures.filter,run(s,h){h.failures.filter=1;Sim.alert(s,'bad',t('The filter impeller jammed. Bacteria begin to die without flow, so fix it soon.'),h,{repair:'filter'})}},
 {id:'air_fail',cat:'equipment',p:.005,when:h=>h.eq.air&&!h.failures.air,run(s,h){h.failures.air=1;Sim.alert(s,'warn',t('The air pump diaphragm has failed.'),h,{repair:'air'})}},
 {id:'power',cat:'equipment',p:.008,when:()=>true,run(s,h){const hrs=2+Math.random()*30;for(const x of s.habitats){x.powerOut=true}s.powerUntil=s.t+hrs*HOUR;Sim.alert(s,'bad',t('Power cut! Filters, heaters and air pumps are off for about {n} hours.',{n:Math.round(hrs)}))}},
 // Diseases
 {id:'outbreak',cat:'disease',p:.018,dirty:1,when:h=>anyFish(h),run(s,h){E.outbreak(s,h)}},
 // Weather
 {id:'heatwave',cat:'weather',p:.012,global:1,when:(h,s,cl)=>!s.weather&&cl.airMean>cl.ta-1&&cl.tx>16,run(s,h,cl){const n=4+Math.random()*8;s.weather={kind:'heat',dT:5+Math.random()*4,until:s.t+n*DAY};Sim.alert(s,'warn',t('A heatwave has hit {c}. Warm water holds less oxygen, so add aeration and shade.',{c:s.city.name}))}},
 {id:'cold',cat:'weather',p:.01,global:1,when:(h,s,cl)=>!s.weather&&Math.abs(s.city.lat)>20,run(s,h,cl){const n=3+Math.random()*7;s.weather={kind:'cold',dT:-(5+Math.random()*6),until:s.t+n*DAY};Sim.alert(s,'warn',t('A cold snap has reached {c}. Outdoor water will cool fast.',{c:s.city.name}))}},
 {id:'storm',cat:'weather',p:.012,when:(h,s,cl)=>h.kind==='pond'&&cl.pr>30&&cl.air>2,run(s,h){const w=h.w;w.waste+=8;w.turb=clamp(w.turb+.2,0,1);w.tan+=.15;w.kh*=.85;w.T-=1.5;Sim.alert(s,'warn',t('A storm flushed garden runoff into the pond. Nutrients are up and the water is cloudy.'),h)}},
 {id:'leaves',cat:'weather',p:.09,when:(h,s)=>h.kind==='pond'&&s.season==='autumn'&&!Sim.eq(h,'cover'),run(s,h){h.w.waste+=4;Sim.alert(s,'info',t('Autumn leaves are falling into the pond. Rotting leaves use oxygen and foul the water. A net would help.'),h)}},
 {id:'algae_bloom',cat:'biology',p:.02,dirty:1,when:h=>h.w.no3>10&&(h.lightLvl||0)>.4&&!Sim.working(h,'uv'),run(s,h){h.w.algae=clamp(h.w.algae+.25,0,1);Sim.alert(s,'warn',t('An algae bloom is turning the water green. At night it will consume a lot of oxygen.'),h)}},
 {id:'snails',cat:'biology',p:.008,when:h=>h.w.waste>6,run(s,h){h.w.waste*=.85;h.snails=(h.snails||0)+1;Sim.alert(s,'info',t('Pond snails hitched a ride on a plant and are multiplying. They eat waste but signal overfeeding.'),h)}},
 {id:'cloud',cat:'biology',p:.03,when:(h,s)=>s.t-h.since<20*DAY,run(s,h){h.w.turb=clamp(h.w.turb+.25,0,1);Sim.alert(s,'info',t('Bacterial bloom: the new water has turned milky. It usually clears by itself.'),h)}},
 {id:'jump',cat:'biology',p:.012,when:h=>h.kind==='aquarium'&&!Sim.eq(h,'cover')&&h.fish.some(f=>/Gasteropelecidae|Anguillidae|Danionidae|Channidae|Clariidae|Osphronemidae|Melanotaeniidae|Aplocheilidae|Nothobranchiidae/.test(SP.get(f.sp)?.f||'')),run(s,h){const c=h.fish.filter(f=>/Gasteropelecidae|Anguillidae|Danionidae|Channidae|Clariidae|Osphronemidae|Melanotaeniidae|Aplocheilidae|Nothobranchiidae/.test(SP.get(f.sp)?.f||''));const f=pick(c);Sim.kill(s,h,f,'Jumped out of an uncovered aquarium')}},
 {id:'kill_pH',cat:'biology',p:.03,when:h=>h.w.kh<1,run(s,h){h.w.co2+=4;Sim.alert(s,'bad',t('Carbonate hardness is exhausted and pH is crashing. Change water or add buffer.'),h)}},
 {id:'o2crash',cat:'biology',p:.02,dirty:1,when:(h,s,cl)=>h.kind==='pond'&&h.w.algae>.5&&cl.air>18,run(s,h){h.w.algae*=.4;h.w.o2*=.45;h.w.waste+=8;Sim.alert(s,'bad',t('The algae bloom collapsed overnight and is rotting. Oxygen is plunging, so aerate now!'),h)}},
 // Predators, pond only
 {id:'predator',cat:'predators',p:.035,when:h=>h.kind==='pond'&&anyFish(h)&&!Sim.eq(h,'cover')&&!(h.w.ice>1),run(s,h){const opts=Object.values(C.predators).filter(x=>h.fish.some(f=>f.L<x.maxL));if(!opts.length)return;const pr=pick(opts);const v=h.fish.filter(f=>f.L<pr.maxL);const hideF=clamp(1-Sim.hides(h)*.05,.25,1);let n=0;for(let i=0;i<pr.n;i++){if(!v.length||Math.random()>.5*hideF)continue;const f=v.splice(Math.floor(Math.random()*v.length),1)[0];Sim.kill(s,h,f,pr.name);n++}
   for(const f of h.fish){f.learn.fear=1;f.stress=Math.min(100,f.stress+20)}h.visitor={k:Object.keys(C.predators).find(k=>C.predators[k]===pr),t:s.t};Sim.alert(s,n?'bad':'warn',t(pr.desc)+' '+(n?t('{n} fish taken. A pond net stops most predators.',{n}):t('This time it left with nothing.')),h)}},
 // Good things
 {id:'visitor',cat:'good',p:.05,when:h=>anyFish(h)&&Sim.dirt(h)<.5,run(s,h){const c=4+Math.round(Sim.biomass(h)**.33+s.level*1.5);s.coins+=c;Sim.alert(s,'good',t('Neighbours came to admire your fish and left a {n} coin tip.',{n:c}),h)}},
 {id:'contest',cat:'good',p:.015,global:1,when:(h,s)=>s.habitats.some(x=>x.fish.length),run(s){let best=null;for(const x of s.habitats)for(const f of x.fish){const q=f.happy*f.health*Math.sqrt(f.L);if(!best||q>best.q)best={f,q}}if(!best)return;const c=Math.round(20+best.q*.2);s.coins+=c;Sim.addXP(s,12);Sim.alert(s,'good',t('{n} won the local aquarium society show! Prize: {c} coins.',{n:best.f.name,c}))}},
 {id:'grant',cat:'good',p:.012,global:1,when:(h,s)=>(s.stats.tests||0)+(s.stats.waterChanges||0)>2,run(s){const c=25+s.level*8;s.coins+=c;Sim.alert(s,'good',t('A citizen-science project bought your husbandry logs for {c} coins.',{c}))}},
 {id:'gift',cat:'good',p:.015,global:1,when:()=>true,run(s){const ids=Object.keys(C.foods);const id=pick(ids);const fd=C.foods[id];s.inv.food[id]=(s.inv.food[id]||0)+fd.pack;Sim.alert(s,'good',t('A friend gave you a pack of {f}.',{f:t(fd.name)}))}},
 {id:'sale',cat:'good',p:.02,global:1,when:(h,s)=>!s.sale||s.t>s.sale.until,run(s){s.sale={until:s.t+3*DAY,off:.25};Sim.alert(s,'good',t('The fish shop is having a sale: 25% off everything for 3 days!'))}},
];
E.outbreak=(s,h,forced)=>{const fish=h.fish.filter(f=>!f.dis);if(!fish.length)return;
 const dirt=Sim.dirt(h);const T=h.w.T;const marine=h.w.sal>20;
 const avail=Object.entries(C.diseases).filter(([id,d])=>{if(T<d.temp[0]||T>d.temp[1])return false;if(d.kinds&&d.kinds[0]==='fw'&&marine)return false;if(d.kinds&&d.kinds[0]==='sw'&&!marine)return false;if(d.pondOnly&&h.kind!=='pond')return false;if(d.only&&!fish.some(f=>d.only.includes(SP.get(f.sp)?.g)))return false;if(s.cfg.complexity==='simple'&&!['ich','finrot','swim','fungus'].includes(id))return false;return true});
 if(!avail.length)return;const wt=([id,d])=>{let w=1;if(d.trig==='water')w+=dirt*5;if(d.trig==='stress')w+=fish.reduce((a,f)=>a+f.stress,0)/fish.length/25;if(d.trig==='new')w*=(h.recentNew?4:.05);if(d.trig==='pond')w*=h.kind==='pond'?2:.2;if(d.trig==='diet')w+=fish.some(f=>f.nut<.5)?2:0;if(d.trig==='overfed')w+=fish.some(f=>(f.over||0)>.5)?3:.1;if(d.trig==='injury')w+=fish.some(f=>f.fin>.3)?2:(T<14?1:.1);if(d.lethal>=2)w*=.12;return w*(.4+h.w.path)};
 let sum=avail.reduce((a,x)=>a+wt(x),0),r=Math.random()*sum,pickd=avail[0];for(const x of avail){r-=wt(x);if(r<=0){pickd=x;break}}
 const[id,d]=pickd;let cands=fish;if(d.only)cands=fish.filter(f=>d.only.includes(SP.get(f.sp)?.g));cands=[...cands].sort((a,b)=>b.stress-a.stress);const f=cands[Math.floor(Math.random()*Math.min(3,cands.length))];if(f)Sim.infect(s,h,f,id)};
const last={};
E.tick=(s,dtH,cl)=>{const rates=s.cfg.rates||E.PRESETS.balanced;
 if(s.powerUntil&&s.t>s.powerUntil){s.powerUntil=0;for(const h of s.habitats)h.powerOut=false;Sim.alert(s,'info',t('The power is back on.'))}
 if(s.weather&&s.t>s.weather.until){s.weather=null}
 for(const ev of LIST){const rate=rates[ev.cat]??1;if(!rate)continue;const targets=ev.global?[s.habitats[0]]:s.habitats;for(const h of targets){if(!h)continue;try{if(!ev.when(h,s,cl))continue}catch(e){continue}const mult=ev.cat==='good'?1:(1+3*Sim.dirt(h)*(ev.dirty?1.5:1));const p=ev.p*rate*mult*dtH/24;if(Math.random()<p){s._ev=ev.id;try{ev.run(s,h,cl)}finally{s._ev=null}}}}
 // Failed filter kills bacteria slowly and pathogens/lethal conditions build.
 for(const h of s.habitats){if(h.eq.filter&&(h.failures.filter||h.powerOut)&&dtH>0){h.w.aob*=Math.exp(-.012*dtH);h.w.nob*=Math.exp(-.012*dtH)}if(h.recentNew&&s.t-h.recentNew>10*DAY)h.recentNew=0;
  E.monitor(s,h,cl)}
 // New fish arrive stressed and sometimes carry something
 };
// Condition monitor: real warning signs, rate limited per habitat and issue.
const warnOnce=(s,h,key,lvl,msg,cooldownDays=2)=>{h._w=h._w||{};if(h._w[key]&&s.t-h._w[key]<cooldownDays*DAY)return;h._w[key]=s.t;Sim.alert(s,lvl,msg,h,{act:key})};
E.monitor=(s,h,cl)=>{const w=h.w,cx=s.cfg.complexity;const nh3=w.tan*S.nh3Fraction(w.ph,w.T);if(!h.fish.length)return;
 if(nh3>.05)warnOnce(s,h,'nh3','bad',cx==='simple'?t('The water is getting toxic! Do a partial water change and stop overfeeding.'):t('Toxic ammonia is high ({v} mg/L NH3). Water change now and reduce feeding.',{v:nh3.toFixed(3)}));
 if(w.no2>1)warnOnce(s,h,'no2','bad',cx==='simple'?t('The water is getting toxic! Do a partial water change and stop overfeeding.'):t('Nitrite is high ({v} mg/L). A little salt protects the gills.',{v:w.no2.toFixed(1)}));
 if(w.no3>80)warnOnce(s,h,'no3','warn',t('Nitrate has built up. Time for a larger water change.'),5);
 if(w.o2<3.5)warnOnce(s,h,'o2','bad',t('Fish are gasping at the surface. Oxygen is low, so add aeration or change water.'),1);
 if(h.fish.some(f=>f.gut<.03&&s.t-f.lastMeal>3*DAY)&&w.T>10)warnOnce(s,h,'hunger','warn',t('Your fish are hungry. Feed them a small portion.'),3);
 if(w.clog>.8)warnOnce(s,h,'clog','warn',t('The filter is clogged and flow has dropped. Rinse it in old aquarium water.'),3);
 if(w.dryL>.25)warnOnce(s,h,'dry','warn',t('Evaporation has lowered the water level. Top up with water.'),4);
 if(h.kind==='pond'&&w.ice>.5&&!h.iceHole)warnOnce(s,h,'ice','warn',t('The pond has frozen over. No gas exchange means winterkill is possible. Use a de-icer.'),4);
 if(h.kind==='pond'&&w.ice>h.depth*80)warnOnce(s,h,'icedepth','bad',t('The ice is almost as deep as the pond! Fish have nowhere left to go.'),2);
 if(h.kind==='pond'&&w.T<8&&h.feedLog.length&&s.t-h.lastFeed<DAY&&Object.values(h.pool).some(x=>x>.5))warnOnce(s,h,'coldfeed','info',t('Below about 8 degrees fish digest very slowly. Stop or cut feeding until spring.'),12);
 for(const f of h.fish){const sp=SP.get(f.sp);if(!sp)continue;if(f.issues?.hot&&f.stress>40)warnOnce(s,h,'hot'+sp.id,'warn',t('{s} is too warm at {v} degrees. Its natural range is {a} to {b}.',{s:FL.sim.spName(sp),v:f.Texp.toFixed(0),a:sp.t0,b:sp.t1}),3);if(f.issues?.cold&&f.stress>40)warnOnce(s,h,'cold'+sp.id,'warn',t('{s} is too cold at {v} degrees. Its natural range is {a} to {b}.',{s:FL.sim.spName(sp),v:f.Texp.toFixed(0),a:sp.t0,b:sp.t1}),3);if(f.issues?.lonely)warnOnce(s,h,'lonely'+sp.id,'info',t('{s} is a shoaling fish and feels unsafe alone. Keep at least 5 together.',{s:FL.sim.spName(sp)}),8);if(f.issues?.space)warnOnce(s,h,'space'+sp.id,'warn',t('{n} has outgrown this habitat. It needs a much bigger home.',{n:f.name}),10)}
};
// ---- Quests give direction and coins
const Q=FL.quests={list:[
 {id:'first_fish',name:'Bring home your first fish',r:30,c:s=>s.habitats.some(h=>h.fish.length)},
 {id:'first_feed',name:'Feed your fish',r:10,c:s=>(s.stats.feeds||0)>=1},
 {id:'water1',name:'Do a partial water change',r:20,c:s=>(s.stats.waterChanges||0)>=1},
 {id:'bigger',name:'Move your fish to a bigger home',r:40,c:s=>(s.stats.upgrades||0)>=1},
 {id:'week',name:'Keep fish alive for 7 days',r:40,c:s=>(s.stats.days||0)>=7&&s.habitats.some(h=>h.fish.length)},
 {id:'cycled',name:'Finish the nitrogen cycle',desc:'Beneficial bacteria need weeks to establish. Ammonia and nitrite must reach zero with fish present.',r:80,c:s=>s.habitats.some(h=>h.fish.length&&h.w.no3>5&&h.w.tan<.2&&h.w.no2<.2&&s.t-h.since>10*DAY)},
 {id:'star4',name:'Reach a 4 star tank rating',r:60,c:s=>(s.stats.bestStars||0)>=4},
 {id:'five',name:'Keep 5 fish at once',r:40,c:s=>s.habitats.reduce((a,h)=>a+h.fish.length,0)>=5},
 {id:'species3',name:'Keep 3 different species',r:60,c:s=>new Set(s.habitats.flatMap(h=>h.fish.map(f=>f.sp))).size>=3},
 {id:'plant3',name:'Grow 3 live plants',r:40,c:s=>s.habitats.some(h=>h.plants.length>=3)},
 {id:'hab2',name:'Set up a second habitat',r:100,c:s=>s.habitats.length>=2},
 {id:'spawn',name:'Breed your fish',r:150,c:s=>(s.stats.spawns||0)>=1},
 {id:'season',name:'Live through a full year',r:400,c:s=>(s.stats.days||0)>=365},
 {id:'twenty',name:'Keep 20 fish at once',r:150,c:s=>s.habitats.reduce((a,h)=>a+h.fish.length,0)>=20},
 {id:'species10',name:'Keep 10 different species',r:300,c:s=>new Set(s.habitats.flatMap(h=>h.fish.map(f=>f.sp))).size>=10},
 {id:'imag',name:'Discover an imaginary fish',r:60,c:s=>(s.custom||[]).length>=1},
 {id:'big',name:'Raise a fish over 50 centimetres',r:300,c:s=>s.habitats.some(h=>h.fish.some(f=>f.L>=50))},
 {id:'old',name:'Keep one fish alive for a whole year',r:300,c:s=>s.habitats.some(h=>h.fish.some(f=>(f.got||f.born)&&s.t-(f.got||f.born)>=365*FL.DAY))},
 {id:'book25',name:'Fill your fish book with 25 species',r:400,c:s=>Object.keys(s.book||{}).length>=25},
 {id:'local5',name:'Keep 5 of the most common fish of your country',r:200,c:s=>FL.book&&FL.book.localKept(s)>=5},
 {id:'local15',name:'Keep 15 of the most common fish of your country',r:800,c:s=>FL.book&&FL.book.localKept(s)>=15},
 {id:'lake',name:'Own a natural lake or a giant aquarium',r:1000,c:s=>s.habitats.some(h=>['p100000','a5000','a1000'].includes(h.type))},
],check(s){s.quests=s.quests||{};if(FL.book)FL.book.sync(s);for(const q of Q.list){if(s.quests[q.id])continue;if(q.c(s)){s.quests[q.id]=s.t;Sim.earn(s,'goals',q.r);Sim.addXP(s,Math.round(q.r/4));Sim.alert(s,'good',t('Goal complete: {q}. Reward: {c} coins.',{q:t(q.name),c:q.r}),null,{goal:q.id})}}}};
// Stage on the path (0 start, 1 health, 2 grow, 3 mastery), progress as [have, need], and where to go to do it.
Q.META={};Q.META.first_fish={st:0,p:s=>[s.habitats.reduce((a,h)=>a+h.fish.length,0),1],go:{panel:'shop'}};Q.META.first_feed={st:0,p:s=>[s.stats.feeds||0,1],go:{panel:'feed'}};Q.META.water1={st:0,p:s=>[s.stats.waterChanges||0,1],go:{panel:'care'}};Q.META.week={st:0,p:s=>[s.stats.days||0,7],go:null};Q.META.cycled={st:1,p:null,go:{panel:'water'}};Q.META.five={st:1,p:s=>[s.habitats.reduce((a,h)=>a+h.fish.length,0),5],go:{panel:'shop'}};Q.META.plant3={st:1,p:s=>[Math.max(...s.habitats.map(h=>h.plants.length)),3],go:{panel:'shop',arg:{tab:'plants'}}};Q.META.species3={st:1,p:s=>[new Set(s.habitats.flatMap(h=>h.fish.map(f=>f.sp))).size,3],go:{panel:'shop'}};Q.META.bigger={st:2,p:s=>[s.stats.upgrades||0,1],go:{panel:'shop',arg:{tab:'hab'}}};Q.META.hab2={st:2,p:s=>[s.habitats.length,2],go:{panel:'shop',arg:{tab:'hab'}}};Q.META.twenty={st:2,p:s=>[s.habitats.reduce((a,h)=>a+h.fish.length,0),20],go:{panel:'shop'}};Q.META.species10={st:2,p:s=>[new Set(s.habitats.flatMap(h=>h.fish.map(f=>f.sp))).size,10],go:{panel:'shop'}};Q.META.local5={st:2,p:s=>[FL.book?FL.book.localKept(s):0,5],go:{panel:'shop'}};Q.META.imag={st:2,p:s=>[(s.custom||[]).length,1],go:{panel:'shop',arg:{tab:'imag'}}};Q.META.spawn={st:3,p:s=>[s.stats.spawns||0,1],go:null};Q.META.season={st:3,p:s=>[s.stats.days||0,365],go:null};Q.META.big={st:3,p:s=>[Math.round(Math.max(0,...s.habitats.flatMap(h=>h.fish.map(f=>f.L)))),50],go:null};Q.META.old={st:3,p:null,go:null};Q.META.book25={st:3,p:s=>[Object.keys(s.book||{}).length,25],go:{panel:'menu',arg:{tab:'book'}}};Q.META.local15={st:3,p:s=>[FL.book?FL.book.localKept(s):0,15],go:{panel:'shop'}};Q.META.lake={st:3,p:null,go:{panel:'shop',arg:{tab:'hab'}}};
Q.META.star4={st:1,p:s=>[Math.floor(s.stats.bestStars||0),4],go:{panel:'care'}};Q.list.sort((a,b)=>(Q.META[a.id]?.st??9)-(Q.META[b.id]?.st??9));
// ---- Imaginary fish generator. Morphology and palette are invented; biology stays inside real ranges.
const SYL=['Glim','Moss','Ember','Nimbus','Lumi','Velvet','Coral','Thistle','Pearl','Star','Rune','Dusk','Sol','Frost','Bram','Plum','Honey','Tide','Quill','Fable','Whisp','Saffron','Opal','Fern'],END=['fin','tail','glider','drift','scale','fry','dart','wisp','gill','puff','skipper','shimmer','bubble','sprite'];
const GN=['Fictus','Somnia','Lumenichthys','Phantasmus','Chimaerina','Oneiropsis','Mythofin'],SN=['lumen','somnus','aurora','nebula','mirabilis','fabulosa','pixelata','stellaris','umbra','ignea','glacialis','viridis'];
const hsl=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return '#'+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('')};
FL.imagine=(opts={})=>{const seed=opts.seed??(Math.random()*1e9|0);const r=FL.rng(seed);const all=[...SP.values()].filter(x=>!x.imaginary&&(opts.water==='sw'?x.sw:x.fw)&&(x.L<(opts.maxL||70)));
 const a=opts.parentA?SP.get(opts.parentA):pick(all,r),b=opts.parentB?SP.get(opts.parentB):pick(all,r);const mix=(x,y)=>x+(y-x)*r();
 const hue=opts.hue??r()*360,hue2=(hue+60+r()*200)%360;const arch=opts.arch||(r()<.5&&opts.parentA?a.ge.a:pick(FL.ARCHETYPES.filter(x=>!['ray','flat_angler','lamprey'].includes(x)),r));
 const pats=['bars:5','stripes_h','spots','spots_pale','speckle_blue','marble','wavy','koi','neon','clown','tiger','ocellus_tail','wedge','two_spots','tail_color','blotches_orange'];const nPat=Math.floor(r()*3);const t=[];for(let i=0;i<nPat;i++)t.push(pick(pats,r));
 const sat=45+r()*50;const p=[hsl(hue,sat,28+r()*12),hsl(hue,sat,50+r()*14),hsl((hue+20)%360,sat*.6,78+r()*12),hsl(hue2,sat+10,52),hsl(hue2,90,60)];
 const L=clamp(mix(a.L,b.L),2,opts.maxL||70);
 const name=opts.name||pick(SYL,r)+pick(END,r);const id='im_'+seed;
 const pct=(x,y)=>round1(mix(x,y));function round1(v){return Math.round(v*10)/10}
 const d=a.d.map((v,i)=>Math.round(mix(v,b.d[i])*100)/100);const sum=d.reduce((x,y)=>x+y,0)||1;
 const sp={id,imaginary:true,seed,g:pick(GN,r),s:pick(SN,r),n:name,f:'Imaginaridae',fc:'Dream fishes',o:'Fantasiformes',fw:opts.water==='sw'?0:1,br:r()<.2?1:0,sw:opts.water==='sw'?1:0,z:r()<.5?a.z:b.z,L:round1(L),cl:round1(L*.6),W:0,Loo:round1(L*.9),K:round1(clamp(mix(a.K,b.K),.1,2)*100)/100,a:mix(a.a,b.a),bb:clamp(mix(a.bb,b.bb),2.6,3.4),b:0,life:round1(clamp(mix(a.life,b.life),2,40)),Lm:round1(L*.42),t0:pct(a.t0,b.t0),t1:pct(a.t1,b.t1),tp:0,tr:round1(mix(a.tr||3,b.tr||3)),d:d.map(x=>x/sum),sc:r()<.4?2:r()<.5?1:0,so:0,nc:r()<.12?1:0,res:'Medium',ge:{a:arch,p,t},e:[],parents:[a.id,b.id],hy:!!opts.parentA};
 if(sp.t1-sp.t0<5)sp.t1=sp.t0+6;sp.tp=round1((sp.t0+sp.t1)/2);sp.b=sp.bb;sp.minL=Sim.minVolume(sp);sp.price=Math.round((Sim.keepLen(sp)**1.05*.9+20)*(1+(arch==='seahorse'?.5:0)));return sp};
FL.registerCustom=(state,sp)=>{SP.set(sp.id,sp);state.custom=state.custom||[];if(!state.custom.find(x=>x.id===sp.id))state.custom.push(sp)};
})(typeof window!=='undefined'?window:globalThis);
