// Finlings world simulation. No DOM. All rates are per hour unless noted; see js/science.js for formulas and DATA_SOURCES.md for references.
(function(g){const FL=g.FL,{clamp,lerp,hash,rng,gauss,pick,HOUR,DAY,doy}=FL,S=FL.science,C=FL.catalog;
const Sim=FL.sim={};
// ---- species registry
const SP=new Map;FL.species=SP;
Sim.loadSpecies=list=>{for(const r of list){r.b=r.bb;SP.set(r.id,r);r.d=r.d||[.2,.2,.2,.2,.2];r.minL=Sim.minVolume(r)}};
Sim.spName=sp=>(FL.names&&FL.names[sp.id])||sp.n;
Sim.sciName=sp=>sp.imaginary?FL.t('Imaginary species'):sp.g+' '+sp.s;
Sim.keepLen=sp=>Math.min(sp.Loo||sp.L,(sp.cl&&sp.L>25)?Math.max(sp.cl*1.15,sp.L*.5):sp.L);
// Rule-of-thumb minimum volume for one adult, from swimming room scaling with length.
Sim.minVolume=sp=>clamp(.25*Math.pow(Sim.keepLen(sp),2.4),8,3e6)*(sp.sc?1.3:1);
Sim.priceOf=sp=>{if(sp.imaginary)return sp.price;let p=4+Math.pow(Sim.keepLen(sp),1.05)*.9;if(sp.pr==='very high')p*=1.7;else if(sp.pr==='high')p*=1.3;else if(sp.pr==='low')p*=.8;
 if(sp.aq==='highly commercial')p*=.7;else if(sp.aq==='never/rarely'||!sp.aq)p*=1.6;if(sp.sw&&!sp.fw)p*=1.6;if(/CR|EN/.test(sp.iu||''))p*=2.5;else if(sp.iu==='VU')p*=1.5;return Math.max(3,Math.round(p))};
// Temperate fish overwinter near 0-4C in torpor even though FishBase lists their active range; tropical fish die around 10-16C.
// Forecast from the climate normals, fitted to and tested against the full simulation (tests/science.test.mjs).
// Peak ice follows Stefan's law: thickness in cm = 1.75 * sqrt(freezing degree-days).
Sim.peakIce=city=>{const fdd=city.c.ta.reduce((a,x)=>a+Math.max(0,-x)*30.4,0);return 1.75*Math.sqrt(fdd)};
Sim.freezesSolid=(h,city)=>h.kind==='pond'&&Sim.peakIce(city)>=h.depth*100*.92;
Sim.coldLethal=sp=>{const e=sp.env||'';if(/temperate|boreal|polar|deep/.test(e)||sp.t0<=8)return -.5;if(/subtropical/.test(e))return Math.min(sp.t0-6,8);return Math.max(9,sp.t0-8)};
Sim.salMatch=(sp,sal)=>sal<3?(sp.fw||sp.br?1:0):sal<20?(sp.br?1:(sp.sw?.15:.25)):(sp.sw?1:(sp.br?.4:0));
Sim.difficulty=sp=>{let d=1;const tw=sp.t1-sp.t0;if(tw<6)d++;if(Sim.minVolume(sp)>500)d++;if(sp.tr>=3.8)d++;if(sp.sw&&!sp.fw)d++;if(sp.ph&&sp.ph[0]&&sp.ph[1]-sp.ph[0]<1)d++;return Math.min(5,d)};
// ---- personality: Reale et al. (2007) axes. Species priors from ecology; individuals vary around them.
Sim.speciesPrior=sp=>{const pelagic=/pelagic/.test(sp.z)&&!/bentho/.test(sp.z);const aggFam=/Cichlidae|Channidae|Esocidae|Osphronemidae|Pomacentridae|Serranidae|Epinephelidae|Muraenidae|Balistidae|Acanthuridae|Salmonidae|Serrasalmidae/.test(sp.f);
 return{bold:clamp(.45+(sp.tr>3.5?.15:0)-(sp.sc===2?.08:0)+(sp.dg?.1:0),.1,.9),active:clamp(.5+(pelagic?.2:0)-(/demersal/.test(sp.z)?.15:0)+(sp.sc===2?.1:0)+(sp.sp?Math.min(.2,sp.sp*.02):0)-(sp.nc?.05:0),.1,.95),aggr:clamp(.2+(aggFam?.32:0)+(sp.tr>=4?.2:0)+(sp.so?.12:0)-(sp.sc===2?.1:0),.03,.95),social:clamp(.3+(sp.sc===2?.55:sp.sc===1?.35:0)-(sp.so?.2:0)-(aggFam?.05:0),.03,.98),curious:clamp(.5+(sp.L<15?.05:0),.2,.9)}};
const TRAITS=['bold','active','aggr','social','curious'];
Sim.rollPersonality=(sp,r=Math.random,parents)=>{const pri=Sim.speciesPrior(sp),o={};for(const k of TRAITS){let m=pri[k];if(parents)m=lerp(pri[k],(parents[0].pers[k]+parents[1].pers[k])/2,S.PERSONALITY_H2);o[k]=clamp(m+gauss(r)*.17,.02,.98)}return o};
Sim.personaLabel=f=>{const p=f.pers;const c=[['bold',p.bold,'Bold explorer','Shy and careful'],['active',p.active,'Energetic','Laid-back'],['aggr',p.aggr,'Feisty','Gentle'],['social',p.social,'Social','Loner'],['curious',p.curious,'Curious','Creature of habit']];c.sort((a,b)=>Math.abs(b[1]-.5)-Math.abs(a[1]-.5));return c.slice(0,2).map(x=>x[1]>=.5?x[2]:x[3])};
const NAMES='Pip,Bubbles,Nori,Mochi,Finn,Kiki,Dot,Zuzu,Taro,Olive,Pebble,Sprat,Luna,Coco,Fig,Biscuit,Wasabi,Otto,Mika,Juno,Pixel,Noodle,Ripple,Sunny,Inky,Ziggy,Maple,Tofu,Rusty,Clementine,Basil,Comet,Puck,Nemo,Dory,Marble,Peach,Sage,Tiki,Yuzu,Gus,Blu,Minnie,Ember,Salt,Pepper'.split(',');
const NAMES_LOCAL={
 ru:'Пип,Бульк,Нори,Моти,Финн,Кики,Точка,Зузу,Таро,Олив,Камушек,Шпрот,Луна,Коко,Инжир,Бисквит,Васаби,Отто,Мика,Юно,Пиксель,Лапша,Рябь,Солнышко,Чернилка,Зигги,Клён,Тофу,Ржавчик,Клементина,Базилик,Комета,Пак,Немо,Дори,Мрамор,Персик,Шалфей,Тики,Юдзу,Гас,Блю,Минни,Уголёк,Соль,Перец',
 uk:'Піп,Бульк,Норі,Моті,Фін,Кікі,Крапка,Зузу,Таро,Олив,Камінчик,Шпрот,Луна,Коко,Інжир,Бісквіт,Васабі,Отто,Міка,Юно,Піксель,Локшина,Брижа,Сонечко,Чорнилко,Зіггі,Клен,Тофу,Рудько,Клементина,Базилік,Комета,Пак,Немо,Дорі,Мармур,Персик,Шавлія,Тікі,Юдзу,Гас,Блю,Мінні,Вуглик,Сіль,Перець',
 bg:'Пип,Балончо,Нори,Мочи,Фин,Кики,Точица,Зузу,Таро,Маслинка,Камъче,Шпрот,Луна,Коко,Смокинка,Бисквитка,Васаби,Ото,Мика,Юно,Пиксел,Юфка,Вълничка,Слънчо,Мастилко,Зиги,Клен,Тофу,Ръждьо,Клементина,Босилек,Комета,Пък,Немо,Дори,Мрамор,Прасковка,Салвия,Тики,Юдзу,Гас,Блу,Мини,Жарка,Сол,Пипер',
 el:'Πιπ,Φουσκίτσα,Νόρι,Μότσι,Φιν,Κίκι,Βουλίτσα,Ζουζού,Τάρο,Ελίτσα,Βοτσαλάκι,Σαρδελίτσα,Λούνα,Κόκο,Σύκο,Μπισκότο,Βασάμπι,Όττο,Μίκα,Ζούνο,Πίξελ,Νουντλ,Κυματάκι,Ήλιος,Μελανούλης,Ζίγκι,Σφεντάμι,Τόφου,Σκουριά,Κλημεντίνη,Βασιλικός,Κομήτης,Πακ,Νέμο,Ντόρι,Μάρμαρο,Ροδάκινο,Φασκόμηλο,Τίκι,Γιούζου,Γκας,Μπλου,Μίνι,Θράκα,Αλάτι,Πιπέρι',
 ar:'بيب,فقاعة,نوري,موتشي,فين,كيكي,نقطة,زوزو,تارو,زيتونة,حصاة,سردين,لونا,كوكو,تينة,بسكوت,واسابي,أوتو,ميكا,جونو,بكسل,نودل,موجة,مشمس,حبر,زيغي,قيقب,توفو,صدئ,كليمنتين,ريحان,مذنب,باك,نيمو,دوري,رخام,خوخة,مريمية,تيكي,يوزو,غاس,بلو,ميني,جمرة,ملح,فلفل',
 hi:'पिप,बुलबुला,नोरी,मोची,फिन,कीकी,बिंदु,ज़ूज़ू,तारो,ज़ैतून,कंकड़,स्प्रैट,लूना,कोको,अंजीर,बिस्कुट,वसाबी,ओट्टो,मीका,जूनो,पिक्सेल,नूडल,लहर,सनी,स्याही,ज़िगी,मेपल,टोफू,रस्टी,क्लेमेंटाइन,तुलसी,धूमकेतु,पक,नीमो,डोरी,कंचा,आड़ू,सेज,टिकी,युज़ु,गस,ब्लू,मिनी,अंगारा,नमक,मिर्च',
 bn:'পিপ,বুদবুদ,নোরি,মোচি,ফিন,কিকি,বিন্দু,জুজু,তারো,জলপাই,নুড়ি,স্প্র্যাট,লুনা,কোকো,ডুমুর,বিস্কুট,ওয়াসাবি,অটো,মিকা,জুনো,পিক্সেল,নুডল,ঢেউ,সানি,কালি,জিগি,ম্যাপল,টোফু,রাস্টি,ক্লেমেন্টাইন,তুলসী,ধূমকেতু,পাক,নিমো,ডোরি,মার্বেল,পিচ,সেজ,টিকি,ইউজু,গাস,ব্লু,মিনি,অঙ্গার,নুন,গোলমরিচ',
 th:'พิป,ฟองฟู,โนริ,โมจิ,ฟิน,กีกี้,จุดจุด,ซูซู,ทาโร่,มะกอก,ก้อนกรวด,สแปรต,ลูน่า,โคโค่,มะเดื่อ,บิสกิต,วาซาบิ,ออตโต้,มิกะ,จูโน่,พิกเซล,เส้นหมี่,ระลอก,ซันนี่,หมึก,ซิกกี้,เมเปิล,เต้าหู้,สนิม,คลีเมนไทน์,โหระพา,ดาวหาง,พัค,นีโม่,ดอรี่,หินอ่อน,พีช,เสจ,ทิกิ,ยูซุ,กัส,บลู,มินนี่,ถ่านแดง,เกลือ,พริกไทย',
 ja:'ピップ,アワちゃん,のり,もち,フィン,キキ,ドット,ズーズー,タロ,オリーブ,こいし,スプラット,ルナ,ココ,いちじく,ビスケット,わさび,オットー,ミカ,ジュノ,ピクセル,うどん,さざなみ,サニー,インキー,ジギー,メープル,とうふ,ラスティ,みかん,バジル,コメット,パック,ニモ,ドリー,ビー玉,もも,セージ,ティキ,ゆず,ガス,ブルー,ミニー,ほのか,しお,こしょう',
 ko:'핍,뽀글이,노리,모찌,핀,키키,점박이,주주,타로,올리브,조약돌,멸치,루나,코코,무화과,비스킷,와사비,오토,미카,주노,픽셀,국수,물결,써니,먹물이,지기,단풍,두부,녹슨이,귤,바질,혜성,퍽,니모,도리,구슬,복숭아,세이지,티키,유자,거스,블루,미니,불씨,소금,후추',
 zh:'皮皮,泡泡,海苔,麻糬,小鳍,琪琪,点点,珠珠,芋头,橄榄,石子,小鲱,露娜,可可,无花果,饼干,芥末,奥托,米卡,朱诺,像素,面条,涟漪,阳光,墨墨,吉吉,枫叶,豆腐,小锈,橘子,罗勒,彗星,帕克,尼莫,多莉,弹珠,桃子,鼠尾草,蒂基,柚子,阿古,小蓝,米妮,火星,小盐,胡椒'};
// New fish get a pet name in the script of the player's language. Languages written in Latin letters share the international list.
Sim.petNames=()=>{const c=FL.getLang&&FL.getLang(),l=NAMES_LOCAL[c];return l?l.split(','):NAMES};
Sim.newFish=(sp,o={})=>{const r=Math.random;const kl=Sim.keepLen(sp);const L=o.L??clamp(Math.max(sp.Lm||0,kl*.55)*(.8+.2*r()),Math.min(1.2,kl*.5),Math.min(kl*.85,18));
 const f={id:FL.uid(),sp:sp.id,name:o.name||pick(Sim.petNames(),r),sex:r()<.5?'f':'m',born:o.born,L,W:S.weight(sp,L),cond:1,gut:.4,health:100,stress:o.stress??20,pers:o.pers||Rollp(sp),seed:(r()*1e9)|0,dis:null,injury:0,learn:{feedHour:null,feedX:null,n:0,fear:0},rank:0,gen:o.gen||0,lastMeal:o.t||0,nut:.8,fin:0,happy:.7,quar:o.quar||0,bought:o.t||0,variety:{}};return f};
const Rollp=sp=>Sim.rollPersonality(sp);
// ---- climate
Sim.climateAt=(city,ms,state)=>{const c=city.c;const d=new Date(ms);const m=d.getUTCMonth(),dd=(d.getUTCDate()-15)/30;const i0=m,i1=(m+(dd>=0?1:11))%12;const u=Math.abs(dd);const I=a=>a[i0]*(1-u)+a[i1]*u;
 const tn=I(c.tn),tx=I(c.tx),ta=I(c.ta),pr=I(c.pr);const dayN=Math.floor(ms/DAY);const wrng=rng(hash(city.name+dayN));
 // AR(1)-like synoptic noise from a smooth day-hash, plus heatwave/frost events.
 const smooth=k=>{const n=(x)=>rng(hash(city.name+'w'+k+x))()-.5;const fr=(ms/DAY/k)%1,b=Math.floor(ms/DAY/k);const t=fr*fr*(3-2*fr);return n(b)*(1-t)+n(b+1)*t};
 const noise=(smooth(5)*5+smooth(2)*2.4)*(1+Math.abs(city.lat)/90);const hour=((ms/HOUR)+(city.lon/15))%24;const h=(hour+24)%24;
 const off=state?.weather?.dT||0;
 const air=(tn+tx)/2+noise+off+(tx-tn)/2*Math.cos((h-15)/24*2*Math.PI);
 const rainP=clamp(pr/(30*6),.03,.7);const rain=wrng()<rainP;const rainMM=rain?pr/30/rainP*(.4+wrng()*1.2):0;
 const dl=S.dayLength(city.lat,doy(ms));const sunrise=12-dl/2,sunset=12+dl/2;const sun=clamp(Math.min((h-sunrise)/1.2,(sunset-h)/1.2),0,1)*(rain?.55:1);
 const elevation=Math.max(0,Math.sin(Math.PI*clamp((h-sunrise)/dl,0,1)));
 return{air,airMean:(tn+tx)/2+noise*.6+off,ta,tn,tx,pr,rain,rainMM,dayLen:dl,hour:h,sun,elev:elevation,snow:rain&&air<0.5}};
Sim.season=(lat,ms)=>{const m=new Date(ms).getUTCMonth();const tropical=Math.abs(lat)<15;if(tropical)return null;const n=lat>=0?m:(m+6)%12;return n<2||n===11?'winter':n<5?'spring':n<8?'summer':'autumn'};
// ---- habitat
Sim.newHabitat=(typeId,city,ms)=>{const def=C.habitats[typeId];const cl=Sim.climateAt(city,ms);const pond=def.kind==='pond';
 const wr=rng(hash(city.name+'tap'));const kh=4+wr()*7,gh=kh+1+wr()*6;
 const T=pond?Math.max(1,cl.airMean):21;const co2=2;
 return{id:FL.uid(),type:typeId,kind:def.kind,name:FL.t(def.name),L:def.L,depth:def.depth,eq:{},plants:[],decor:[],fish:[],eggs:[],pool:{},
  w:{T,Tb:T,tan:.02,no2:0,no3:2,o2:S.doSat(T)*.9,co2,kh,gh,sal:0,ph:S.pH(kh,co2),waste:0,algae:.03,turb:.03,aob:pond?.06:.012,nob:pond?.04:.008,chl:0,path:.05,ice:0,fdd:0,clog:0,tannin:0,dryL:0,med:0,medT:0},
  tap:{kh,gh},plantMass:0,log:[],lightOn:true,failures:{},feedLog:[],since:ms,stats:{deaths:0,bred:0,waterChanges:0},lastDirt:0}};
Sim.eq=(h,slot)=>{const id=h.eq[slot];return id?C.equipment[id]:null};
Sim.working=(h,slot)=>{const e=Sim.eq(h,slot);return e&&!(h.failures[slot])&&!h.powerOut?e:null};
Sim.biomass=h=>h.fish.reduce((a,f)=>a+f.W,0);
Sim.hides=h=>h.decor.reduce((a,d)=>a+(C.decor[d]?.hide||0),0)+h.plants.reduce((a,p)=>a+(C.plants[p.id]?.cover||0)*p.size,0);
Sim.bioCapacity=h=>{const f=Sim.eq(h,'filter');let c=(f?f.bio:0);c+=h.decor.reduce((a,d)=>a+(C.decor[d]?.bio||0),0);c+=Math.sqrt(h.L)*6;if(h.kind==='pond')c+=h.L*.12;return c};
// Dirtiness 0..1: drives events (user asked for dirty water to accelerate trouble).
Sim.dirt=h=>{const w=h.w;const nh3=w.tan*S.nh3Fraction(w.ph,w.T);return clamp(Math.max(nh3/.1,w.no2/2,w.no3/120,w.waste/(25),w.algae*.8,w.turb*.9),0,1)};
Sim.outdoorRisk=(sp,h,city)=>{if(h.kind!=='pond')return{};const ta=city.c.ta;const heated=!!h.eq.heater,coolMin=Math.max(.3,Math.min(...ta)-3);const shallow=h.depth<.6?2:h.depth<1?1:0;const hotMax=Math.max(...ta)+shallow;return{cold:!heated&&Sim.coldLethal(sp)>=coolMin,hot:hotMax>sp.t1+3}};
Sim.stockingPct=h=>{const ml=h.fish.reduce((a,f)=>{const sp=SP.get(f.sp);return a+.25*Math.pow(f.L,2.4)*(sp&&sp.sc?.75:1)},0);return ml/h.L*100};
Sim.levels=(h,complexity)=>{const w=h.w;const nh3=w.tan*S.nh3Fraction(w.ph,w.T);return{nh3,tan:w.tan,no2:w.no2,no3:w.no3,o2:w.o2,sat:w.o2/S.doSat(w.T,w.sal),ph:w.ph,T:w.T,kh:w.kh,gh:w.gh,sal:w.sal,dirt:Sim.dirt(h)}};
const DIFF={simple:.45,standard:.85,expert:1.15};
// ---- one timestep of water chemistry + fish biology. dtH hours (<= 0.25).
Sim.step=(state,h,dtH,cl,ctx)=>{
 const w=h.w,V=h.L,pond=h.kind==='pond',cx=state.cfg.complexity,harsh=DIFF[cx]||.85;
 // --- Temperature
 const heater=Sim.working(h,'heater'),chiller=Sim.working(h,'chiller'),air=Sim.working(h,'air');
 const area=Math.max(.05,V/1000/h.depth);
 if(pond){
  const iced=w.ice>.2;const tauSurface=clamp(18+h.depth*48,12,200);const eq=cl.air+(cl.sun*cl.elev*4.5);
  if(iced){w.T=lerp(w.T,.5,1-Math.exp(-dtH/12));}else w.T+=(eq-w.T)*(1-Math.exp(-dtH/tauSurface));
  if(w.T<0)w.T=0;
  // Stratified bottom layer: dense 4C water pools below in winter, cool layer in summer.
  const tauB=tauSurface*2.5;const tgt=h.depth>.6?(w.T<4?Math.max(w.T,4-2.5*Math.exp(-h.depth)):w.T-Math.min(5,h.depth*3)):w.T;w.Tb+=(tgt-w.Tb)*(1-Math.exp(-dtH/tauB));
  // Ice
  const de=Sim.working(h,'deicer');
  if(cl.airMean<0){w.fdd+=(-cl.airMean)*dtH/24}else{w.fdd=Math.max(0,w.fdd-Math.max(cl.airMean,.5)*dtH/24*1.3)}
  if(w.fdd>.4&&w.T<1.5){w.ice=S.stefanIce(w.fdd)}else if(w.fdd<.1)w.ice=Math.max(0,w.ice-dtH*.3);else w.ice=Math.min(w.ice,S.stefanIce(w.fdd));
  h.iceHole=!!de||(air&&air.slot==='air'&&w.ice<6);
  if(w.ice>=h.depth*100*.92&&h.fish.length){for(const f of [...h.fish])Sim.kill(state,h,f,'Frozen solid');}
  if(heater&&w.T<(h.setT??6))w.T+=heater.watts*dtH*860/(V*1000)*1;
 }else{
  // Rooms are heated; indoor temperature follows outdoor weakly.
  const room=clamp(21+(cl.airMean-20)*.18+Math.cos((cl.hour-16)/24*2*Math.PI)*1,16,31);h.room=room;
  const tau=clamp(4+Math.pow(V,.45)*2.2,4,120);let Teq=room-.6;
  w.T+=(Teq-w.T)*(1-Math.exp(-dtH/tau));w.Tb=w.T;
  if(h.stuckHeater&&Sim.eq(h,'heater'))w.T+=Sim.eq(h,'heater').watts*dtH*860/(V*1000);
  else if(heater&&(h.setT??25)>w.T){const dT=Math.min(heater.watts*dtH*860/(V*1000),(h.setT??25)-w.T);w.T+=dT}
  if(chiller&&(h.setChill??h.setT??20)<w.T){if(chiller.fanOnly){w.T-=Math.min((w.T-room+3)*(1-Math.exp(-dtH/tau*2)),3*dtH/6)}else{const dT=Math.min(chiller.watts*dtH*860/(V*1000),w.T-(h.setChill??h.setT??20));w.T-=dT}}
 }
 const T=w.T,Tq=S.q10(T),fish=h.fish,N=fish.length;
 // --- Feed pool: sinks, leaches and rots. Uneaten food becomes organic waste.
 let leftover=0;for(const id in h.pool){const m=h.pool[id];if(m<=1e-5){delete h.pool[id];continue}const rate=(C.foods[id]?.decayFast?.3:.1)*Tq;const lost=m*(1-Math.exp(-rate*dtH));h.pool[id]-=lost;leftover+=lost}
 w.waste+=leftover*1000/V; // mg/L
 // --- Plants
 const lightEq=Sim.working(h,'light');const artificial=!pond&&lightEq&&h.lightOn&&ctx.lampOn?lightEq.par:0;const window=pond?cl.sun*cl.elev*1.1:cl.sun*.18;
 let shade=h.plants.reduce((a,p)=>a+(C.plants[p.id]?.shade||0)*p.size,0);shade=clamp(shade*(pond?25/Math.sqrt(area*600+1):1),0,.7);
 let light=(artificial+window)*(1-shade)*(pond&&w.ice>2?.25:1);light=clamp(light,0,1.3);h.lightLvl=light;
 const planttemp=clamp(S.thermal(T,23,14),.02,1);let upMg=0,poMg=0;
 for(const p of h.plants){const pd=C.plants[p.id];if(!pd)continue;const need=pd.light;const gr=clamp(light/Math.max(need,.1),0,1.1)*planttemp;const nut=clamp((w.tan+w.no3)/(1+w.tan+w.no3),.02,1);
  p.size=clamp(p.size+(gr*nut*.035-.012*(light<need*.35?1:0)-(ctx.plantEaten||0))*dtH/24*p.size*5,.05,3);
  const uptake=pd.up*p.size*gr*(pond?12:1)*dtH/24*7; // mg N
  upMg+=uptake;poMg+=pd.up*p.size*gr*dtH*(pond?12:1)*5}
 // N uptake: plants prefer ammonium, then nitrate.
 {const tot=upMg/V;const fromTan=Math.min(w.tan*.7,tot*.7);w.tan-=fromTan;w.no3=Math.max(0,w.no3-(tot-fromTan))}
 // --- Algae: logistic with light+nutrients+temperature; UV and barley slow it; plants compete.
 {const nut=(w.no3+w.tan*3)/(10+w.no3+w.tan*3);const plantComp=clamp(1-h.plants.reduce((a,p)=>a+(C.plants[p.id]?.up||0)*p.size,0)/(pond?8:6),.2,1);const uv=Sim.working(h,'uv')?.25:1;const barley=(w.barley||0)>0?.4:1;
  const gr=.09*light*nut*planttemp*plantComp*uv*barley*(pond?2.0:1);w.algae+=(gr*w.algae*(1-w.algae)-.003*w.algae*(1+(light<.05?2:0)))*dtH;w.algae=clamp(w.algae,.002,1);if(w.barley>0)w.barley-=dtH}
 // --- Fish biology
 const dead=[];const bm=Sim.biomass(h);let fishO2=0,tanOut=0,faeces=0;
 const nh3=w.tan*S.nh3Fraction(w.ph,T),sat=w.o2/S.doSat(T,w.sal);
 const stock=Sim.stockingPct(h),hides=Sim.hides(h);const cnt={};for(const f of fish)cnt[f.sp]=(cnt[f.sp]||0)+1;
 const foods=Object.keys(h.pool);let domSum=0;for(const f of fish)domSum+=(.6+f.pers.bold*.5+f.pers.aggr*.3);domSum=Math.max(domSum,.1);
 for(const f of fish){const sp=SP.get(f.sp);if(!sp){dead.push([f,'unknown']);continue}
  const Tf=pond?(sp.tp&&Math.abs(w.Tb-sp.tp)<Math.abs(w.T-sp.tp)?w.Tb:w.T):w.T; // pond fish choose the better layer
  const tp=sp.tp;f.Texp=Tf;
  // ---- appetite and feeding
  const ageY=(state.t-f.born)/(365.25*DAY);const fQ=clamp(S.thermal(Tf,tp,Math.max(8,(sp.t1-sp.t0)*.9))*S.q10(Tf,tp),.04,1.4);
  // Stomach holds about 5% of body mass (more in small fish) and empties in roughly 12 h at the preferred temperature.
  const stomach=Math.max(.004,f.W*.05*Math.pow(Math.max(f.W,.05),-.08));f.gut=Math.max(0,f.gut-dtH/12*fQ);
  let eaten=0,prot=0,fib=0;
  if(f.pend){eaten+=f.pend.g;prot+=f.pend.p;fib+=f.pend.f;f.pend=null} // bites taken on screen since the last step
  const canEat=Tf>Math.min(sp.t0-6,6)&&!(sp.nc&&cl.sun>.7&&f.pers.bold<.6&&!Object.keys(h.pool).length);
  if(foods.length&&f.gut<.97&&canEat&&!(state.liveEat===h.id&&state.ready)){ // while watched, fish only eat the food you can see them eat
   const domBonus=.6+f.pers.bold*.5+f.pers.aggr*.3;for(const id of foods){const fd=C.foods[id];if(!fd||!(h.pool[id]>0)||f.gut>=1)continue;const acc=Sim.acceptance(sp,fd,f.L);if(acc<=.05)continue;
    const take=Math.min(h.pool[id]*clamp(domBonus/domSum*1.4,0,1),stomach*(1-f.gut),stomach*2.5*dtH*acc*domBonus);if(take<=0)continue;h.pool[id]-=take;eaten+=take;f.gut=Math.min(1,f.gut+take/stomach);
    const q=Sim.foodQuality(sp,fd);f.nut=lerp(f.nut,q,clamp(take/stomach*.15,0,.3));prot+=take*fd.p;fib+=take*fd.f;f.variety[id]=state.t;f.lastMeal=state.t;if(fd.risk&&Math.random()<fd.risk*.05)w.path=Math.min(1,w.path+.1)}
   if(f.gut>=.97&&eaten>0)f.over=Math.min(1,(f.over||0)+.08)}
  f.over=Math.max(0,(f.over||0)-dtH*.006);
  // TAN from feed and endogenous excretion. Feed is ~25% dry-to-assimilated faeces.
  if(eaten>0)tanOut+=S.tanFromFeed(eaten*.92,prot/eaten);faeces+=eaten*.25;
  tanOut+=.1/24*Math.max(f.W,.05)*Tq*dtH*(1); // ~0.1 mg TAN /g/day at 20C
  const a=sp.mo2||.25;const mo=S.mo2(f.W,Tf,a)*(1+f.pers.active*.5)*(Tf<4?.4:1);fishO2+=mo*dtH;
  // ---- condition, growth
  // Energy budget: condition rises with assimilated feed and falls with maintenance metabolism (about 0.5-1% of mass per day at 20C), so fish survive weeks of fasting and much longer when cold.
  const maint=.007*Tq*Math.pow(Math.max(f.W,.05),-.12)/24;f.cond=clamp(f.cond+(eaten/Math.max(f.W,.01))*1.1*clamp(f.nut+.25,.3,1)-maint*dtH,.2,1.3);
  const fT=S.thermal(Tf,tp,Math.max(5,(sp.t1-sp.t0)*.7));const Linf=(sp.Loo||sp.L)*clamp(.7+Math.sqrt(V)/120,.55,1)*(f.linfJ||1);const fF=clamp((f.cond-.65)/.35,0,1)*clamp(f.nut*1.15,.15,1);const dL=S.vbgfRate(Linf,sp.K,f.L)*fT*fF*(dtH/8766)*(stock>160?.6:1);if(dL>0)f.L+=dL;f.W=S.weight(sp,f.L)*clamp(f.cond,.55,1.25);
  // ---- stressors (every one of these is a real husbandry problem)
  let dmg=0,str=0;const sens=harsh*(sp.res==='High'?.8:sp.res==='Very low'||sp.res==='Low'?1.15:1);const issues=f.issues={};
  const tolN=sp.sw&&!sp.fw?.7:1;
  if(nh3>.02){const e=nh3/.02;str+=Math.min(e*2.2,18);issues.ammonia=1;if(nh3>.12)dmg+=(nh3-.12)*48/tolN}
  const nitPro=1+(w.sal>0.5?Math.min(w.sal,3):0);if(w.no2>.5/nitPro){str+=Math.min(w.no2*2,14);issues.nitrite=1;if(w.no2>2.5*nitPro)dmg+=(w.no2-2.5*nitPro)*.45}
  if(w.no3>50){str+=Math.min((w.no3-50)*.06,10);issues.nitrate=1;if(w.no3>260)dmg+=(w.no3-260)*.012}
  const oNeed=(sp.air?1.2:(/Salmonidae|Thymallidae/.test(sp.f)?6:(/Cyprinidae|Tincidae|Cichlidae|Ictaluridae/.test(sp.f)?2.2:4)));const oNow=w.o2;if(oNow<oNeed*1.4){str+=clamp((oNeed*1.4-oNow)*5,0,18);issues.oxygen=1;if(oNow<oNeed*.7)dmg+=(oNeed*.7-oNow)*(pond&&w.ice>0?1.2:6.5)}
  const lo=sp.t0,hi=sp.t1;const margin=Math.max(2,(hi-lo)*.2);
  const coldLethal=Sim.coldLethal(sp);if(Tf<lo-margin){const d=lo-margin-Tf;const coldHardy=coldLethal<=0;str+=Math.min(d*(coldHardy?.25:1.6),coldHardy?5:16);if(!coldHardy||d>8)issues.cold=1;if(Tf<coldLethal)dmg+=(coldLethal-Tf)*.7}
  else if(Tf>hi+margin){const d=Tf-hi-margin;str+=Math.min(d*2.2,20);issues.hot=1;if(d>3)dmg+=(d-3)*1.4}
  if(f.lastT!=null){const rate=Math.abs(Tf-f.lastT)/Math.max(dtH,.05);if(rate>.8&&!pond){str+=Math.min(rate*2.5,12);issues.shock=1}}f.lastT=Tf;
  if(sp.ph&&sp.ph[0]&&sp.ph[1]){const m=.6;if(w.ph<sp.ph[0]-m||w.ph>sp.ph[1]+m){str+=4;issues.ph=1}}else if(w.ph<5.6||w.ph>9.2){str+=6;issues.ph=1;if(w.ph<4.8||w.ph>9.5)dmg+=.5}
  const sm=Sim.salMatch(sp,w.sal);if(sm<.5){str+=(1-sm)*18;issues.salinity=1;dmg+=(1-sm)*(sm<.1?7:1.4)}
  if(w.chl>.02){str+=Math.min(w.chl*30,14);issues.chlorine=1;if(w.chl>.1)dmg+=w.chl*6}
  const needV=.25*Math.pow(f.L,2.4);if(needV>V*.9){str+=Math.min(needV/V*3,12);issues.space=1}
  if(stock>120){str+=(stock-120)*.05;issues.crowded=1}
  // shoaling need
  const socialNeed=sp.sc===2?5:sp.sc===1?3:0;if(socialNeed&&cnt[f.sp]<socialNeed){str+=(socialNeed-cnt[f.sp])*(.6+f.pers.social*.8);issues.lonely=1}
  // refuge need, shy fish feel it most
  const crowdH=N/(hides+1);if(hides<1&&(f.pers.bold<.35||sp.nc)){str+=3*(1-f.pers.bold);issues.noHide=1}
  if(f.gut<.05&&(state.t-f.lastMeal)>2*DAY&&Tf>10){str+=3;issues.hungry=1;if(state.ready!==false&&!state.gentle&&(state.t-f.lastMeal)>(state.cfg.complexity==='simple'?10:7)*DAY)issues.starving=1}
  if(f.nut<.45){str+=2;issues.diet=1}
  const hunted=f.harass||0;if(hunted>0){str+=hunted*12;f.harass=Math.max(0,hunted-dtH*.5);issues.bullied=1}
  const target=clamp(8+str*sens*(1.2-f.pers.bold*.4),0,100);f.stress+=(target-f.stress)*(1-Math.exp(-dtH/5));
  // ---- disease
  if(f.dis){const dd=C.diseases[f.dis.id];const act=Tf>=dd.temp[0]&&Tf<=dd.temp[1];if(f.dis.treated>0){f.dis.sev-=dtH*.03*(dd.med?1:.6)*clamp(Tq,.4,1.6);f.dis.treated-=dtH}else if(act)f.dis.sev=Math.min(1,f.dis.sev+dtH*.006*clamp(Tq,.3,2)*(1+f.stress/60));else f.dis.sev-=dtH*.002;
   if(dd.cure==='fast'&&f.gut<.3)f.dis.sev-=dtH*.015;if(f.stress<20&&f.health>70&&dd.lethal<1)f.dis.sev-=dtH*.0015;
   dmg+=f.dis.sev*dd.lethal*.6*harsh;if(f.dis.sev<=0){ctx.alert(state,'good',FL.t('{n} has recovered from {d}.',{n:f.name,d:FL.t(dd.name)}),h);f.dis=null}
   else if(f.dis.sev>.15&&dd.lethal>=.3&&Math.random()<dtH*.015)Sim.spread(state,h,f,dd)}
  // ---- health
  const regen=(f.stress<35&&f.cond>.6?1:.2)*.5*clamp(Tq,.3,1.5);
  if(f.cond<.4)dmg+=(.4-f.cond)*2;
  if(state.gentle){dmg*=.08;f.cond=Math.max(f.cond,.7)}
  f.health=clamp(f.health+(regen-dmg*sens)*dtH-(issues.starving?.42*dtH:0),0,100); // a healthy fish can fast for a week or more, then wastes away over the next ten days
  f.injury=Math.max(0,f.injury-dtH*.01);
  if(f.fin>0)f.fin=Math.max(0,f.fin-dtH*.008);
  f.happy=clamp(1-f.stress/70-(f.gut<.1?.2:0)-(f.dis?.2:0)+(f.gut>.3?.1:0),0,1);
  // Natural death by old age, with real longevity data. Captive fish usually outlive wild estimates slightly.
  const life=sp.life||6;if(ageY>life){const p=(ageY-life)/life;if(Math.random()<dtH/8766*(1+p*20))dmg+=50;f.health-=dtH*p*.2}
  if(f.health<=0){const cause=Sim.causeOfDeath(f,sp,issues,ageY>life);dead.push([f,cause])}
 }
 for(const [f,cause] of dead)Sim.kill(state,h,f,cause);
 // --- Social: aggression, nipping, predation (needs neighbours; rate-based so it also works at very high speeds).
 if(fish.length>1)Sim.social(state,h,dtH,V,hides,cl);
 // --- Waste + faeces
 w.waste+=faeces*1000/V;
 const filt=Sim.working(h,'filter');const clogF=1-clamp(w.clog,0,.9);
 const mech=filt?filt.mech*clogF:0;const lpmFactor=filt?clamp(filt.lpm*60/V,.1,6):0;
 const trapped=w.waste*(1-Math.exp(-(mech*lpmFactor*.08)*dtH));w.waste-=trapped;
 if(filt){w.clog=clamp(w.clog+(trapped*V/1000)/(filt.bio*.012+2)*.25+dtH*.00012,0,1)}
 if(Sim.working(h,'skimmer')){const sk=w.waste*(1-Math.exp(-.18*dtH));w.waste-=sk}
 // Organic mineralisation: releases TAN, uses oxygen (BOD). Includes trapped-solids slowly mineralised in the filter.
 const minRate=.025*Tq*(w.o2>1?1:.3);const mined=w.waste*(1-Math.exp(-minRate*dtH));w.waste-=mined;const trappedMin=trapped*.2;
 w.tan+=(mined+trappedMin)*.04;let bod=(mined+trappedMin)*1.2;
 if(pond&&w.waste>20)w.waste-=(w.waste-20)*.0015*dtH; // sediment burial
 w.turb=clamp(w.turb+((w.waste/60+w.algae*.0)-w.turb)*(1-Math.exp(-dtH/6))+(h.fish.filter(f=>/Cyprinus|Carassius|Tinca/.test(SP.get(f.sp)?.g||'')).length*.0002*dtH*50/Math.sqrt(V)),0,1);
 // --- Fish excreta
 w.tan+=tanOut/V;
 // --- Nitrification: Monod, capacity-limited, temperature/pH/O2 dependent, slow growth.
 const cap=Sim.bioCapacity(h)/V*(filt?clogF*.6+.4:.45);const fT=S.nitrifT(T),fP=S.nitrifPH(w.ph),fO=clamp(w.o2/(w.o2+.6),0,1),inhib=w.med>0?.45:1;
 const aobMax=cap,nobMax=cap*1.1;
 const rAOB=Math.min(w.tan*.95/Math.max(dtH,1e-3),w.aob/24*S.monod(w.tan,.7)*fT*fP*fO*inhib);const dA=rAOB*dtH;w.tan=Math.max(0,w.tan-dA);w.no2+=dA;
 const rNOB=Math.min(w.no2*.95/Math.max(dtH,1e-3),w.nob/24*S.monod(w.no2,.6)*fT*fP*fO*inhib);const dN=rNOB*dtH;w.no2=Math.max(0,w.no2-dN);w.no3+=dN;
 // Nitrifiers double every ~1-2 days at best (AOB) and more slowly (NOB), hence the 2-6 weeks new-tank cycle.
 const grA=.012*fT*fP*fO*S.monod(w.tan,.5),grN=.0075*fT*fP*fO*S.monod(w.no2,.5);
 w.aob=clamp(w.aob+(w.aob*grA*(1-w.aob/Math.max(aobMax,.01))-w.aob*.0006*Math.max(fT,.12))*dtH,.002,Math.max(aobMax,.01)*1.1);w.nob=clamp(w.nob+(w.nob*grN*(1-w.nob/Math.max(nobMax,.01))-w.nob*.0006*Math.max(fT,.12))*dtH,.002,Math.max(nobMax,.01)*1.1);
 w.kh=Math.max(.05,w.kh-(dA*S.NITRIF_KH)+(pond?(.003*Math.max(0,4-w.kh))*dtH:0));
 // --- Gases. Exact exponential exchange so the integration stays stable at speed.
 const eqO=S.doSat(T,w.sal);const open=pond&&w.ice>.5&&!h.iceHole?.02:1;
 let kla=(pond?.04/h.depth+(cl.rain?.01:0):.05)+((air?air.o2:0)+(filt?filt.o2*clogF:0))*(pond?.35*Math.pow(1500/V,.5):1);kla*=open;
 const photo=(light*h.plants.reduce((a,p)=>a+(C.plants[p.id]?.up||0)*p.size,0)*(pond?2:.5)+light*w.algae*(pond?3.5:1.2))*Tq*.5;
 const respPl=(h.plants.reduce((a,p)=>a+(C.plants[p.id]?.up||0)*p.size,0)*(pond?.12:.05)+w.algae*(pond?.4:.2))*Tq;
 const dem=fishO2/V+(dA+dN)*S.NITRIF_O2*.5+bod+respPl*dtH;w.o2=Math.max(0,w.o2-dem+photo*dtH);
 const e=1-Math.exp(-kla*dtH);w.o2+=(eqO-w.o2)*e;w.o2=Math.max(0,Math.min(w.o2,eqO*1.8));
 const co2Eq=pond?1.2:2.2;w.co2+=(dem-photo*dtH*.5)*1.375;w.co2=Math.max(.2,w.co2+(co2Eq-w.co2)*(1-Math.exp(-(kla*.8+.02)*dtH)));
 w.ph=S.pH(w.kh,w.co2)-(w.tannin||0)*.3;if(w.sal>20)w.ph=Math.max(w.ph,7.9);
 w.tannin=Math.max(0,(w.tannin||0)+(h.decor.includes('wood')?.0005:0)*dtH-(w.tannin||0)*.002*dtH);
 // --- Evaporation and rain
 if(pond){const evap=clamp(.12+.03*Math.max(cl.air,0),0,1.5)*(cl.rain?.2:1)*dtH/24;// mm/day-ish cm
  const rainCm=cl.rain&&cl.air>0?cl.rainMM/10*dtH/24:0;const net=(rainCm-evap)/(h.depth*100);if(net>0){const f=Math.min(net,.2);for(const k of['tan','no2','no3','waste','algae','turb','kh','gh','path'])w[k]*=1-f}else{w.dryL=(w.dryL||0)-net}
  w.dryL=clamp((w.dryL||0)-(cl.rain?.002*dtH:0),0,.7)}
 else{const lid=Sim.eq(h,'cover')?.3:1;w.dryL=clamp((w.dryL||0)+.0007*lid*dtH,0,.5);w.gh+=w.gh*.0002*lid*dtH}
 // --- Chlorine off-gas & medicine half-life
 w.chl*=Math.exp(-(.15+kla*.3)*dtH);if(w.med>0)w.med=Math.max(0,w.med-dtH);
 // --- Pathogen pressure: rises with waste, crowding, dead fish; UV lowers.
 const uv=Sim.working(h,'uv');const dirt=Sim.dirt(h);const pg=(.0012*dirt+(stock>100?.0006:0))*Tq;w.path=clamp(w.path+pg*dtH-w.path*(.004*(uv?3:1))*dtH,0,1);
 clampW(w);
};
const clampW=w=>{for(const k of['tan','no2','no3','waste','o2'])if(!isFinite(w[k])||w[k]<0)w[k]=0;w.tan=Math.min(w.tan,80);w.no2=Math.min(w.no2,80);w.no3=Math.min(w.no3,900);w.waste=Math.min(w.waste,500)};
// How willing a fish is to eat a food: diet overlap from FishBase, plus mouth and size limits.
Sim.acceptance=(sp,fd,L)=>{let a=0;for(let i=0;i<5;i++)a+=Math.sqrt((sp.d[i]||0)*(fd.d[i]||0));a=clamp(a*1.15,0,1);if(sp.tr>=4&&!fd.live&&fd.d[4]<.3)a*=.35;if(fd.sizeMin&&L<fd.sizeMin*.5)a*=.25;if(fd.sizeMax&&L>fd.sizeMax*2)a*=.5;if(L<1.5&&!fd.fry)a*=.5;return a};
// Nutritional match: protein requirement rises with trophic level (NRC 2011, Nutrient Requirements of Fish and Shrimp).
Sim.proteinNeed=sp=>clamp(.20+.12*((sp.tr||3)-2),.22,.58);
Sim.foodQuality=(sp,fd)=>{const a=Sim.acceptance(sp,fd,sp.Lm||8);const pn=Sim.proteinNeed(sp);const pm=clamp(1-Math.abs(fd.p-pn)/.45,.15,1);const fibre=sp.d[0]+sp.d[1]>.4?clamp(fd.f*7,.4,1):1;return clamp(a*.55+pm*.35+fibre*.1,0,1)};
Sim.causeOfDeath=(f,sp,iss,old)=>{if(f.dis&&f.dis.sev>.3)return C.diseases[f.dis.id].name;if(iss.starving)return 'Starvation';if(iss.salinity)return 'Wrong salinity';if(iss.ammonia)return 'Ammonia poisoning';if(iss.nitrite)return 'Nitrite poisoning (brown blood disease)';if(iss.oxygen)return 'Lack of oxygen';if(iss.hot)return 'Overheating';if(iss.cold)return 'Cold shock';if(iss.chlorine)return 'Chlorine burns';if(f.cond<.45)return 'Starvation';if(old)return 'Old age';if(iss.bullied)return 'Injuries from other fish';return 'Chronic stress'};
Sim.kill=(state,h,f,cause)=>{const i=h.fish.indexOf(f);if(i<0)return;const tiny=f.fry;h.fish.splice(i,1);h.stats.deaths++;state.stats.deaths=(state.stats.deaths||0)+1;h.corpses=h.corpses||[];h.corpses.push({x:f.x,y:f.y,sp:f.sp,L:f.L,seed:f.seed,t:state.t});
 h.w.waste+=f.W*.5*1000/h.L;h.w.path=clamp(h.w.path+.05,0,1);state.graveyard=state.graveyard||[];state.graveyard.unshift({name:f.name,sp:f.sp,cause,t:state.t,born:f.born,L:f.L});state.graveyard.length=Math.min(state.graveyard.length,60);
 if(!tiny)Sim.alert(state,'bad',FL.t('{n} the {s} has died. Cause: {c}.',{n:f.name,s:Sim.spName(SP.get(f.sp)||{n:'fish'}),c:FL.t(cause)}),h,{fish:f.id,act:'death'})};
Sim.alert=(state,lvl,msg,h,extra)=>{state.log=state.log||[];const e=Object.assign({t:state.t,lvl,msg,h:h?h.id:null,act:state._ev||undefined},extra);state.log.unshift(e);if(state.log.length>160)state.log.length=160;if((lvl==='bad'||lvl==='warn')&&!e.goal){state.pending=state.pending||[];state.pending.push({id:'p'+FL.uid(),t:state.t,lvl,msg,h:e.h,act:e.act,repair:e.repair});if(state.pending.length>12)state.pending.shift()}if(FL.onAlert)FL.onAlert(e)};
// Spread/infect.
Sim.infect=(state,h,f,disId,sev=.08)=>{if(f.dis)return false;f.dis={id:disId,sev,treated:0,since:state.t};Sim.alert(state,'warn',FL.t('{n} shows signs of {d}: {s}.',{n:f.name,d:FL.t(C.diseases[disId].name),s:FL.t(C.diseases[disId].sig)}),h,{fish:f.id});return true};
Sim.spread=(state,h,f,dd)=>{const id=Object.keys(C.diseases).find(k=>C.diseases[k]===dd);const others=h.fish.filter(o=>o!==f&&!o.dis);if(!others.length)return;const t=pick(others);if(Math.random()<clamp(t.stress/80+.2,.1,.8))Sim.infect(state,h,t,id,.05)};
// Rate-based social model; the same drives are reflected visually in js/ai.js.
Sim.social=(state,h,dtH,V,hides)=>{const fish=h.fish;const crowd=clamp(.25*fish.reduce((a,f)=>a+Math.pow(f.L,2.4),0)/V,.2,2.5);
 // Dominance rank from size x aggression
 const s=[...fish].sort((a,b)=>(b.L*(.6+b.pers.aggr))-(a.L*(.6+a.pers.aggr)));s.forEach((f,i)=>f.rank=i/Math.max(1,s.length-1));
 for(const f of fish){const sp=SP.get(f.sp);if(!sp)continue;const tgts=fish.filter(o=>o!==f&&o.L<f.L*1.4);if(!tgts.length)continue;
  // Predation: gape-limited
  if((sp.tr||3)>=3.4||sp.d[4]>.25){const prey=tgts.filter(o=>S.canSwallow(f.L,o.L));if(prey.length){const hungry=clamp(1-f.gut+.1,.1,1)*(sp.d[4]+.15);const p=clamp(hungry*(.03+.05*f.pers.aggr)*crowd*dtH*(hides>3?.6:1),0,.9);if(Math.random()<p){const o=pick(prey);f.gut=Math.min(1,f.gut+.5);f.cond=Math.min(1.3,f.cond+.05);f.nut=lerp(f.nut,.95,.1);f.ate=state.t;h.fish.splice(h.fish.indexOf(o),1);h.stats.deaths++;state.stats.deaths=(state.stats.deaths||0)+1;
      state.graveyard=state.graveyard||[];state.graveyard.unshift({name:o.name,sp:o.sp,cause:'Eaten by another fish',t:state.t,born:o.born,L:o.L});if(!o.fry)Sim.alert(state,'bad',FL.t('{a} the {s} ate {b}. Small fish fit in big mouths.',{a:f.name,s:Sim.spName(sp),b:o.name}),h,{fish:f.id});return}}}
  // Aggression. Territorial species harass others more in cramped, featureless habitats.
  const ag=f.pers.aggr;if(ag<.45)continue;const hideRelief=clamp(1-hides*.06,.25,1);const rate=(ag-.45)*2*crowd*hideRelief*.4;const sameSpBonus=/Cichlidae|Osphronemidae/.test(sp.f)?1.5:1;if(Math.random()<rate*dtH*sameSpBonus){const others=tgts.filter(o=>/Osphronemidae/.test(sp.f)?o.sp===f.sp&&o.sex==='m'&&f.sex==='m':true);if(!others.length)continue;const o=pick(others);o.harass=Math.min(1,(o.harass||0)+.5);o.fin=Math.min(1,(o.fin||0)+.2);o.health-=1+f.L/o.L*1.3*ag;f.bully=(f.bully||0)+1;if(Math.random()<.03)Sim.alert(state,'warn',FL.t('{a} keeps chasing {b}. Add hiding places or separate them.',{a:f.name,b:o.name}),h,{fish:o.id});
    if(o.fin>.7&&!o.dis&&Math.random()<.04)Sim.infect(state,h,o,'finrot')}}};
// ---- Breeding. Spawning months from FishBase, flipped by hemisphere; temperature window where known.
Sim.breedDaily=(state,h,cl)=>{const w=h.w;const sets={};for(const f of h.fish){(sets[f.sp]=sets[f.sp]||[]).push(f)}
 const m=new Date(state.t).getUTCMonth();const south=state.city.lat<0;
 for(const id in sets){const sp=SP.get(+id)||SP.get(id);if(!sp)continue;const adult=sets[id].filter(f=>f.L>=(sp.Lm||6)*.9&&f.cond>.8&&f.health>70&&f.stress<45);const F=adult.filter(f=>f.sex==='f'),M=adult.filter(f=>f.sex==='m');if(!F.length||!M.length)continue;
  let inSeason=true;if(sp.sm){const mm=south?(m+6)%12:m;inSeason=sp.sm[mm]==='1'}
  // Aquaria blur the seasons a little.
  if(!inSeason&&h.kind==='aquarium'&&Math.random()<.4)inSeason=true;if(!inSeason)continue;
  let Tok=sp.st&&sp.st[0]?(w.T>=sp.st[0]-1&&w.T<=sp.st[1]+1):(w.T>=sp.tp-3&&w.T<=sp.t1+1);if(!Tok)continue;
  const live=/livebear|ovovivipar|viviparous/i.test((sp.rm||'')+(sp.rg||''))||/Poeciliidae|Goodeidae/.test(sp.f);
  const need=live?.01:.005;const cover=Sim.hides(h);if(Math.random()>need*(1+cover*.1)*(state.cfg.complexity==='simple'?1.4:1))continue;
  const mum=pick(F),dad=pick(M);const fecCap=sp.fec&&sp.fec[0]?Math.min(sp.fec[0],60):40;const clutch=clamp(Math.round((live?6:14)+Math.random()*fecCap*.3),2,40);
  h.eggs.push({sp:sp.id,n:clutch,t:state.t,dd:0,live,p:[{pers:mum.pers},{pers:dad.pers}],pn:[mum.name,dad.name],seed:mum.seed,gen:Math.max(mum.gen||0,dad.gen||0)+1});
  h.stats.bred++;state.stats.spawns=(state.stats.spawns||0)+1;Sim.alert(state,'good',live?FL.t('{a} gave birth! Baby {s} are hiding among the plants.',{a:mum.name,s:Sim.spName(sp)}):FL.t('{a} and {b} spawned! Eggs of {s} are developing.',{a:mum.name,b:dad.name,s:Sim.spName(sp)}),h);Sim.addXP(state,15)}
 const left=[];for(const e of h.eggs){const sp=SP.get(e.sp);if(!sp)continue;e.dd+=Math.max(0,w.T);const hatchDD=e.live?1:Math.max(40,sp.K?45:60);
  const adults=h.fish.filter(f=>!f.fry);const cover=Sim.hides(h);const predPress=clamp(adults.length*.05,0,.5)/(1+cover*.5);e.n=Math.round(e.n*(1-predPress)*(w.o2>4?1:.7));if(e.n<=0)continue;
  if(e.dd>=hatchDD){const hb=clamp(Sim.biomass(h)/h.L,0,1);const maxN=Math.max(1,Math.min(e.n,Math.round(12-h.fish.length/6)));for(let i=0;i<maxN&&h.fish.length<110;i++){const pers=Sim.rollPersonality(sp,Math.random,e.p);const f=Sim.newFish(sp,{L:Math.max(.5,(sp.Lm||6)*.09),born:state.t,pers,gen:e.gen,t:state.t,stress:10});f.name=pick(Sim.petNames());f.fry=1;f.seed=(e.seed+(Math.random()*5|0))|0;f.x=Math.random();f.y=.6+Math.random()*.3;h.fish.push(f)}Sim.addXP(state,10);Sim.alert(state,'good',FL.t('Fry of {s} have hatched!',{s:Sim.spName(sp)}),h);state.stats.fry=(state.stats.fry||0)+maxN;continue}
  left.push(e)}h.eggs=left};
Sim.addXP=(state,x)=>{state.xp=(state.xp||0)+x;let lv=state.level||1;while(state.xp>=Sim.xpFor(lv+1))lv++;if(lv>(state.level||1)){state.level=lv;if(state.ready&&FL.audio)FL.audio.sfx('level');Sim.alert(state,'good',FL.t('Level up! You are now a level {n} fishkeeper.',{n:lv}));state.coins+=20+lv*10}};
Sim.xpFor=lv=>Math.round(40*Math.pow(lv-1,1.75));
// ---- Player actions
Sim.act={
 feed(state,h,foodId,grams){const inv=state.inv.food;const fd=C.foods[foodId];if(!(inv[foodId]>0))return{err:'No food left'};const g=Math.min(grams,inv[foodId]);inv[foodId]-=g;h.pool[foodId]=(h.pool[foodId]||0)+g;const hr=new Date(state.t).getUTCHours();state.stats.feeds=(state.stats.feeds||0)+1;h.lastFeed=state.t;h.feedLog.push({t:state.t,h:hr,food:foodId,g});if(h.feedLog.length>30)h.feedLog.shift();for(const f of h.fish){const l=f.learn;l.n++;l.feedHour=l.feedHour==null?hr:l.feedHour;if(Math.abs(l.feedHour-hr)<3)l.feedHour=lerp(l.feedHour,hr,.2);else if(Math.random()<.1)l.feedHour=hr}return{g}},
 waterChange(state,h,frac,opts={}){const w=h.w;const useCond=state.inv.supplies.conditioner>0;if(useCond)state.inv.supplies.conditioner--;const tap=h.tap;const f=clamp(frac,0,1);
  for(const k of['tan','no2','no3','waste','turb','path','tannin'])w[k]=(w[k]||0)*(1-f);w.algae*=(1-f*.5);w.kh=w.kh*(1-f)+tap.kh*f;w.gh=w.gh*(1-f)+tap.gh*f;w.co2=w.co2*(1-f)+4*f;
  if(!h.salting)w.sal*=(1-f);if(h.targetSal)w.sal=lerp(w.sal,h.targetSal,f);
  const tapT=clamp(state._cl?(state._cl.ta*.55+6):12,4,24);const newT=(h.tempMatch!==false)?lerp(tapT,w.T,.75):tapT;w.T=w.T*(1-f)+newT*f;w.dryL=0;w.o2=w.o2*(1-f)+S.doSat(w.T)*.85*f;
  if(!useCond&&h.kind==='aquarium'){w.chl+=f*1.0;w.aob*=(1-f*.3);w.nob*=(1-f*.3)}else if(!useCond){w.chl+=f*.35}
  h.stats.waterChanges++;state.stats.waterChanges=(state.stats.waterChanges||0)+1;Sim.addXP(state,3);return{cond:useCond}},
 vacuum(state,h){h.w.waste*=.4;h.w.turb*=.7;Sim.addXP(state,2);return{}},
 cleanFilter(state,h,tankWater=true){const w=h.w;if(!h.eq.filter)return{err:'No filter'};w.clog=0;if(tankWater){w.aob*=.92;w.nob*=.92}else{w.aob*=.35;w.nob*=.35;Sim.alert(state,'warn',FL.t('Rinsing filter media in tap water killed most of the good bacteria. Expect an ammonia spike!'),h)}Sim.addXP(state,2);return{}},
 scrubAlgae(state,h){h.w.algae*=.45;Sim.addXP(state,1);return{}},
 test(state,h){if(state.cfg.complexity!=='expert')return{};if(!(state.inv.supplies.testkit>0))return{err:'No test kits left'};state.inv.supplies.testkit--;h.lastTest={t:state.t,v:Sim.levels(h)};state.stats.tests=(state.stats.tests||0)+1;Sim.addXP(state,1);return{}},
 treat(state,h,supply,fish){const inv=state.inv.supplies;if(!(inv[supply]>0))return{err:'None in stock'};inv[supply]--;let n=0;
  if(supply==='salt'){h.w.sal=Math.max(h.w.sal,2.5);h.salting=true;setTimeout&&0;for(const f of h.fish){if(f.dis&&C.diseases[f.dis.id].salt){f.dis.treated=Math.max(f.dis.treated,72);n++}}return{n}}
  if(supply==='kh'){h.w.kh+=3;return{n:1}}
  if(supply==='bacteria'){h.w.aob=Math.max(h.w.aob,Sim.bioCapacity(h)/h.L*.4);h.w.nob=Math.max(h.w.nob,Sim.bioCapacity(h)/h.L*.35);return{n:1}}
  if(supply==='algaecide'){h.w.barley=24*14;return{n:1}}
  h.w.med=120;for(const f of h.fish){if(f.dis&&C.diseases[f.dis.id].med===supply){f.dis.treated=Math.max(f.dis.treated,120);n++}}h.w.aob*=.85;h.w.nob*=.85;state.stats.treated=(state.stats.treated||0)+n;return{n}},
 sell(state,h,f){const sp=SP.get(f.sp);const v=Sim.fishValue(f,sp);Sim.earn(state,'sold',v);h.fish.splice(h.fish.indexOf(f),1);state.stats.sold=(state.stats.sold||0)+1;Sim.addXP(state,2);return{v}},
 // Grow the current home. Fish, plants, equipment and bacteria move across; new clean water dilutes everything by the volume ratio.
 upgrade(state,h,typeId){const d=C.habitats[typeId];if(!d||d.kind!==h.kind||!(d.L>h.L))return{err:'bad'};const ratio=h.L/d.L,w=h.w,from=h.type;h.L=d.L;h.depth=d.depth;h.type=typeId;h.name=FL.t(d.name);
  for(const k of['tan','no2','no3','waste','algae','turb','path','tannin','aob','nob'])w[k]=(w[k]||0)*ratio;w.kh=lerp(h.tap.kh,w.kh,ratio);w.gh=lerp(h.tap.gh,w.gh,ratio);w.o2=lerp(S.doSat(w.T,w.sal)*.9,w.o2,ratio);
  for(const f of h.fish)f.stress=Math.min(100,f.stress+8);state.stats.upgrades=(state.stats.upgrades||0)+1;Sim.addXP(state,15);if(FL.quests)FL.quests.check(state);return{from,to:typeId}},
 move(state,from,to,f){from.fish.splice(from.fish.indexOf(f),1);f.stress=Math.min(100,f.stress+15);f.x=.5;f.y=.5;to.fish.push(f);return{}}
};
// A bite the player can see: food leaves the water and enters this fish straight away, and Sim.step books the digestion.
Sim.bite=(state,h,f,id,g)=>{const sp=SP.get(f.sp),fd=C.foods[id];if(!sp||!fd||!(h.pool[id]>0))return 0;const stomach=Math.max(.004,f.W*.05*Math.pow(Math.max(f.W,.05),-.08));const take=Math.min(g,h.pool[id],stomach*Math.max(.02,1.05-f.gut));if(!(take>0))return 0;
 h.pool[id]-=take;f.gut=Math.min(1,f.gut+take/stomach);f.nut=lerp(f.nut,Sim.foodQuality(sp,fd),clamp(take/stomach*.15,0,.3));f.variety[id]=state.t;f.lastMeal=state.t;const p=f.pend||(f.pend={g:0,p:0,f:0});p.g+=take;p.p+=take*fd.p;p.f+=take*fd.f;if(f.gut>=.97)f.over=Math.min(1,(f.over||0)+.04);return take};
// The next size up for this kind of home, and whether the kit already installed will cope with it.
Sim.tiers=h=>Object.entries(C.habitats).filter(([,d])=>d.kind===h.kind).sort((a,b)=>a[1].L-b[1].L);
Sim.nextTier=h=>{const n=Sim.tiers(h).find(([,d])=>d.L>h.L);return n?{id:n[0],...n[1]}:null};
Sim.upgradeAdvice=(h,L,biomass)=>{const o=[];const he=Sim.eq(h,'heater');if(he&&he.watts<L*.45)o.push('heater');const fi=Sim.eq(h,'filter');if(fi&&fi.bio<Math.min(L*2.2,biomass*30))o.push('filter');return o};
Sim.fishValue=(f,sp)=>{const base=Sim.priceOf(sp);const g=clamp(f.L/Math.max(Sim.keepLen(sp),1),.05,1.2);const adult=f.L>=(sp.Lm||6);return Math.max(1,Math.round(base*(adult?.5+g*.6:g*.8)*clamp(f.health/100,.1,1)*(f.dis?.3:1)*(f.fin>.4?.7:1)*(sp.imaginary?1.4:1)))};
// ---- Daily reward: membership in a local aquarium society pays for well-kept fish.
Sim.earn=(state,k,v)=>{v=Math.round(v);if(!(v>0))return 0;state.coins+=v;const e=state.earn=state.earn||{};e[k]=(e[k]||0)+v;const d=state.earnToday=state.earnToday||{};d[k]=(d[k]||0)+v;return v};
// Rewards for raising a fish well. Each stage pays once, and only while the fish is healthy, so buying grown fish or neglecting them earns nothing.
const GROW_STAGE=[.15,.3,.5];// share of the species' price paid at each stage
Sim.growthStage=(f,sp)=>{const Lm=sp.Lm||6;const full=Math.max(Lm*1.05,Sim.keepLen(sp)*.9);return f.L>=full?3:f.L>=Lm?2:f.L>=Lm*.5?1:0};
Sim.careRewards=(state)=>{let budget=120;const msgs=[];for(const h of state.habitats)for(const f of h.fish){const sp=SP.get(f.sp);if(!sp)continue;const stage=Sim.growthStage(f,sp);if(f.ms==null){f.ms=stage;continue}if(f.fry||f.dis||f.health<70||budget<=0)continue;
   if(stage>f.ms){const value=clamp(Sim.priceOf(sp),4,120);let got=0;for(let i=f.ms;i<stage;i++)got+=Math.max(1,value*GROW_STAGE[i]);got=Math.min(got,budget);budget-=Sim.earn(state,'growth',got);f.ms=stage;f.stageUp=1;msgs.push(FL.t('{n} the {s} is growing well.',{n:f.name,s:Sim.spName(sp)})+' +'+Math.round(got))}
   const yrs=Math.floor((state.t-(f.got||f.born))/(365*DAY));if(yrs>(f.yrs||0)){f.yrs=yrs;const v=Math.min(budget,Math.min(50,10+5*yrs));budget-=Sim.earn(state,'birthday',v);msgs.push(FL.t('{n} has been with you for {y} years.',{n:f.name,y:yrs})+' +'+Math.round(v))}}
 if(msgs.length)Sim.alert(state,'good',msgs.length>3?FL.t('{n} of your fish reached a new stage of growth. +{c} coins.',{n:msgs.length,c:Math.round(state.earnToday?.growth||0)}):msgs.join(' '));
 // Healthy-habitat streak: paid weekly, lost when an adult dies or care slips.
 let n=0,hp=0,dirty=0;for(const h of state.habitats){dirty=Math.max(dirty,h.fish.length?Sim.dirt(h):0);for(const f of h.fish)if(!f.fry){n++;hp+=f.health}}const dead=(state.stats.deaths||0)!==(state._deaths0??state.stats.deaths??0);state._deaths0=state.stats.deaths||0;
 if(!n||dead||hp/n<70||dirty>.45){if(state.streak>=7&&n)Sim.alert(state,'info',FL.t('Your {d} day care streak has ended.',{d:state.streak}));state.streak=0}else{state.streak=(state.streak||0)+1;if(state.streak%7===0){const v=Sim.earn(state,'streak',Math.min(60,8+state.streak));Sim.alert(state,'good',FL.t('{d} days of healthy fish and clean water! Bonus: {c} coins.',{d:state.streak,c:v}))}}};
Sim.setTestMode=(state,on)=>{if(on===!!state.cfg.test)return;state.cfg.test=on;if(on){state.realCoins=state.coins;state.coins=1e9}else{state.coins=state.realCoins??200;delete state.realCoins}};
// Tank rating: one number the player can read and steer. It pays out through the daily income, and tells them what to improve next.
Sim.rating=(h,state)=>{const list=h.fish.filter(f=>!f.fry);if(!list.length)return null;const avg=fn=>list.reduce((a,f)=>a+fn(f),0)/list.length;const winter=h.w.T<10;
 const parts={fish:avg(f=>clamp(((f.happy??.5)+f.health/100)/2,0,1)),water:clamp(1-Sim.dirt(h),0,1),fed:winter?1:avg(f=>clamp((3*DAY-(state.t-(f.lastMeal??state.t)))/(2*DAY),0,1)),room:clamp((130-Sim.stockingPct(h))/60,0,1),beauty:clamp((h.plants.length+h.decor.length*.7)/(2+Math.sqrt(h.L)*.25),0,1)};
 const sp=new Set(list.map(f=>f.sp)).size;const score=parts.fish*.34+parts.water*.2+parts.fed*.2+parts.room*.1+parts.beauty*.11+clamp(sp/3,0,1)*.05;const stars=clamp(Math.round(score*10)/2,0,5);let worst='fish',low=2;for(const k in parts)if(parts[k]<low){low=parts[k];worst=k}return{stars,parts,worst:low<.92?worst:null}};
Sim.dailyIncome=(state)=>{let score=0,species=new Set,count=0;for(const h of state.habitats){const dirt=Sim.dirt(h);const r=Sim.rating(h,state);const pay=r?Math.pow(r.stars/5,2.2)*1.7:0;for(const f of h.fish){if(f.fry)continue;count++;species.add(f.sp);score+=pay*(f.happy+f.health/100)/2*(1-dirt*.6)*Math.min(4,1+Math.sqrt(f.L/12))}}
 const div=1+Math.min(species.size,20)*.08;const base=count?4:2;const inc=Math.round(base+Math.min(70,Math.pow(score,.7)*1.15*div));return inc};
Sim.score=(state)=>{let happy=0,n=0;for(const h of state.habitats)for(const f of h.fish){happy+=f.happy;n++}return n?happy/n:0};
// ---- main tick: advance sim by dtMs of game time.
Sim.tick=(state,dtMs,ctx)=>{const MAXSTEP=15*60e3;let rem=dtMs;ctx=ctx||{};ctx.alert=Sim.alertWrap;
 while(rem>0){const step=Math.min(rem,MAXSTEP);rem-=step;state.t+=step;const dtH=step/HOUR;
  const cl=Sim.climateAt(state.city,state.t,state);state._cl=cl;
  const hour=(state.t/HOUR)%24;
  for(const h of state.habitats){const lh=(cl.hour);const lampOn=lh>=(h.lampOn??9)&&lh<(h.lampOff??21);Sim.step(state,h,dtH,cl,{lampOn,alert:Sim.alertWrap});Sim.autoFeed(state,h,cl)}
  Sim.daily(state,cl);if(FL.events)FL.events.tick(state,dtH,cl)}
};
Sim.alertWrap=(state,lvl,msg,h)=>Sim.alert(state,lvl,msg,h);
Sim.autoFeed=(state,h,cl)=>{const fe=Sim.working(h,'feeder');if(!fe||!h.autoFood||!h.fish.length)return;const hr=Math.floor(cl.hour);const key=Math.floor(state.t/DAY)+'|'+hr;if((hr===(h.autoHour??9)||hr===(h.autoHour2??17))&&h.autoKey!==key){h.autoKey=key;const g=Sim.portion(h,h.autoPct??1);Sim.act.feed(state,h,h.autoFood,g)}};
Sim.portion=(h,mult=1)=>{const fishM=Sim.biomass(h);const T=h.w.T;const coldF=T<4?0:T<8?.2:T<12?.5:1;return Math.max(.06*mult,(fishM*.015)*mult)*coldF+.001};
Sim.daily=(state,cl)=>{const day=Math.floor(state.t/DAY);if(state.day===day)return;const first=state.day==null;state.day=day;if(first)return;
 state.earnDay=state.earnToday||{};state.earnToday={};const inc=Sim.dailyIncome(state);const base=state.habitats.some(h=>h.fish.length)?4:2;Sim.earn(state,'time',base);Sim.earn(state,'care',inc-base);state.stats.days=(state.stats.days||0)+1;for(const h of state.habitats){const r=Sim.rating(h,state);if(r&&r.stars>(state.stats.bestStars||0))state.stats.bestStars=r.stars}Sim.careRewards(state);
 for(const h of state.habitats)Sim.breedDaily(state,h,cl);
 Sim.addXP(state,1+Math.round(Sim.score(state)*2));if(FL.quests)FL.quests.check(state);
 // Fry become regular fish when grown
 for(const h of state.habitats)for(const f of h.fish){const sp=SP.get(f.sp);if(f.fry&&sp&&f.L>(sp.Lm||6)*.3)f.fry=0}
 if(FL.seasons){const hd=FL.seasons.holiday(state);if(hd&&state.hol!==hd+new Date(state.t).getUTCFullYear()){state.hol=hd+new Date(state.t).getUTCFullYear();Sim.alert(state,'good',FL.t('It is {h} in {c}!',{h:FL.t(FL.seasons.NAMES[hd]),c:state.city.name}))}}
 const s=Sim.season(state.city.lat,state.t);if(s&&s!==state.season){if(state.season)Sim.alert(state,'info',FL.t({winter:'Winter has arrived in {c}.',spring:'Spring has arrived in {c}.',summer:'Summer has arrived in {c}.',autumn:'Autumn has arrived in {c}.'}[s],{c:state.city.name}));state.season=s}
};
// ---- New game
Sim.newGame=(opts)=>{const t=opts.t||Date.now();const city=opts.city;const pond=opts.habitat==='pond';const start=pond?'tub':'nano';
 const state={v:2,t,startedAt:t,lastSeen:Date.now(),speed:1,coins:{simple:180,standard:130,expert:100}[opts.complexity]||130,xp:0,level:1,city,country:city.cc,cfg:{complexity:opts.complexity,events:opts.events,rates:Object.assign({},opts.rates),scientific:opts.scientific,facts:opts.facts,imaginary:opts.imaginary,away:opts.away||(opts.complexity==='simple'?'gentle':'live'),lang:opts.lang,sound:false},
  habitats:[],active:0,inv:{food:{flake:30,koi:pond?60:0},supplies:{conditioner:3,testkit:opts.complexity==='expert'?6:0}},stats:{},log:[],custom:[],quests:{},graveyard:[]};
 const h=Sim.newHabitat(start,city,t);h.name=FL.t(C.habitats[start].name);state.habitats.push(h);
 if(pond){h.eq.filter='sponge';h.plants.push({id:'hornwort',size:1});}else{h.eq.filter='sponge';h.eq.light='led';h.eq.heater='heater50';h.plants.push({id:'fern',size:.6})}
 state.day=Math.floor(t/DAY);state.season=Sim.season(city.lat,t);state._cl=Sim.climateAt(city,t,state);if(!pond){h.w.T=state.city.lat?22:22;h.setT=25}return state};
})(typeof window!=='undefined'?window:globalThis);
