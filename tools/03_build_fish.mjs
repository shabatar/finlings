// Joins FishBase + GBIF into data/fish.js, data/countries.js and data/names/<lang>.js. Usage: node 03_build_fish.mjs <rawDir> <gameDir>
import fs from 'node:fs'
import {gene} from './genes.mjs'
const [RAW,OUT]=process.argv.slice(2)
const R=t=>JSON.parse(fs.readFileSync(`${RAW}/fishbase/${t}.json`))
const group=(a,k)=>{const m=new Map;for(const x of a){const v=x[k];if(!m.has(v))m.set(v,[]);m.get(v).push(x)}return m}
const median=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[a.length>>1]:null}
const round=(x,n=2)=>x==null?null:+(+x).toFixed(n)
const species=R('species'),families=new Map(R('families').map(f=>[f.FamCode,f]))
const stocks=group(R('stocks'),'SpecCode'),eco=group(R('ecology'),'SpecCode'),growth=group(R('popgrowth'),'SpecCode'),lw=group(R('poplw'),'SpecCode'),morph=group(R('morphdat'),'Speccode'),spawn=group(R('spawning'),'SpecCode'),food=group(R('fooditems'),'SpecCode'),dis=group(R('diseases'),'SpecCode'),o2=group(R('oxygen'),'SpecCode'),rep=group(R('reproduc'),'SpecCode'),spd=group(R('speed'),'SpecCode'),mat=group(R('maturity'),'Speccode'),cn=group(R('comnames'),'SpecCode')
const disref=new Map(R('disref').map(d=>[d.DisCode,d]))
const ctry=R('country').filter(c=>/present/i.test(c.CurrentPresence||'')&&/native|endemic|introduced/i.test(c.Status||''))
const cref=new Map(R('countref').map(c=>[c.C_Code,c]))
const byName=new Map(species.map(s=>[s.Genus+' '+s.Species,s]))
// ---- GBIF per-country rank
const gc=JSON.parse(fs.readFileSync(`${RAW}/gbif/gbif_country.json`)),gn=JSON.parse(fs.readFileSync(`${RAW}/gbif/gbif_names.json`))
const countryLists={};const score=new Map
for(const iso in gc){const fw=[],sw=[];for(const [k,n] of gc[iso]){const s=byName.get(gn[k]);if(!s)continue;(s.Fresh?fw:sw).push([s.SpecCode,n]);score.set(s.SpecCode,(score.get(s.SpecCode)||0)+Math.log10(n+1))}countryLists[iso]={fw,sw}}
const FWN=30,SWN=15
// FishBase country records give status (native/introduced) and fill in for countries GBIF knows little about
const fbC=new Map;for(const c of ctry){const iso=cref.get(c.C_Code)?.ISO2Alpha;if(!iso)continue;if(!fbC.has(iso))fbC.set(iso,[]);fbC.get(iso).push(c)}
const spMap=new Map(species.map(s=>[s.SpecCode,s]))
const fbScore=c=>{const s=spMap.get(c.SpecCode);if(!s)return 0;let v=0;const ab=(c.Abundance||'');if(/^abundant/.test(ab))v+=6;else if(/^common/.test(ab))v+=5;else if(/^fairly/.test(ab))v+=3;else if(/^occasional/.test(ab))v+=1;
 if(/highly commercial/.test(c.Importance||s.Importance||''))v+=4;else if(/commercial/.test(c.Importance||s.Importance||''))v+=2.5;if(/commercial/.test(c.Aquaculture||s.UsedforAquaculture||''))v+=3;if(c.Game||s.GameFish)v+=1.5;if(/commercial/.test(s.Aquarium||''))v+=.5;return v}
const keep=new Set,cOut={}
for(const [iso,arr] of fbC){if(!countryLists[iso])countryLists[iso]={fw:[],sw:[]};const L=countryLists[iso];const seen=new Set([...L.fw,...L.sw].map(x=>x[0]));
 const extra=arr.filter(c=>!seen.has(c.SpecCode)).map(c=>[c,fbScore(c)]).filter(x=>x[1]>=2).sort((a,b)=>b[1]-a[1]);
 for(const [c,v] of extra){const s=spMap.get(c.SpecCode);if(s)(s.Fresh?L.fw:L.sw).push([c.SpecCode,0])}}
const statusBy=new Map;for(const c of ctry){const iso=cref.get(c.C_Code)?.ISO2Alpha;if(iso)statusBy.set(iso+c.SpecCode,/introduced/i.test(c.Status)?1:0)}
const deep=s=>/bathy/.test(s.DemersPelag||'')||(s.DepthRangeShallow||0)>200
for(const iso in countryLists){const L=countryLists[iso];const f=L.fw.filter(x=>spMap.get(x[0])&&!deep(spMap.get(x[0]))).slice(0,FWN),m=L.sw.filter(x=>spMap.get(x[0])&&!deep(spMap.get(x[0]))).slice(0,SWN);
 cOut[iso]={fw:f.map(x=>x[0]),sw:m.map(x=>x[0])};for(const x of [...f,...m])keep.add(x[0])}
// Aquarium, pond, aquaculture and fisheries staples regardless of GBIF rank
for(const s of species){if(deep(s))continue;const aq=s.Aquarium||'';
 if(/highly commercial|^commercial/.test(aq)||/commercial/.test(s.UsedforAquaculture||'')||s.Importance==='highly commercial')keep.add(s.SpecCode)}
const EXTRA=['Cyprinus rubrofuscus','Carassius auratus','Hypancistrus zebra'];for(const n of EXTRA){const s=byName.get(n);if(s)keep.add(s.SpecCode)}
// ---- SIMPLE-mode roster: the fish everyone knows
const SIMPLE=`Carassius auratus;Cyprinus rubrofuscus;Cyprinus carpio;Poecilia reticulata;Poecilia sphenops;Xiphophorus maculatus;Xiphophorus hellerii;Betta splendens;Paracheirodon innesi;Paracheirodon axelrodi;Danio rerio;Puntigrus tetrazona;Trigonostigma heteromorpha;Corydoras paleatus;Corydoras aeneus;Ancistrus cirrhosus;Pterygoplichthys pardalis;Pterophyllum scalare;Symphysodon aequifasciatus;Trichogaster lalius;Trichopodus trichopterus;Tanichthys albonubes;Gymnocorymbus ternetzi;Hyphessobrycon megalopterus;Hemigrammus erythrozonus;Mikrogeophagus ramirezi;Astronotus ocellatus;Chromobotia macracanthus;Epalzeorhynchos bicolor;Otocinclus vittatus;Oreochromis niloticus;Tinca tinca;Rutilus rutilus;Scardinius erythrophthalmus;Perca fluviatilis;Esox lucius;Salmo trutta;Oncorhynchus mykiss;Silurus glanis;Gasterosteus aculeatus;Lepomis macrochirus;Micropterus salmoides;Ictalurus punctatus;Amphiprion ocellaris;Paracanthurus hepatus;Zebrasoma flavescens;Chrysiptera cyanea;Hippocampus kuda;Abramis brama;Sander lucioperca;Leuciscus idus;Anguilla anguilla;Acipenser ruthenus;Oryzias latipes;Macropodus opercularis`.split(';')
const simpleSet=new Set(SIMPLE.map(n=>byName.get(n)?.SpecCode).filter(Boolean));for(const c of simpleSet)keep.add(c)
for(const n of SIMPLE)if(!byName.get(n))console.log('simple missing',n)
// ---- records
// Keeper-standard care ranges where FishBase has no record or only a wild-stock figure that misleads for captive fish. [tmin,tmax,tpref,lifeYears,name?]
const CARE={'Carassius auratus':[4,28,20,20],'Cyprinus rubrofuscus':[3,30,21,30,'Koi (Amur carp)'],'Cyprinus carpio':[3,32,21,47],'Salmo trutta':[2,20,12,20,'Brown trout'],'Oncorhynchus mykiss':[3,21,13,10],'Salmo salar':[2,20,12,13],'Salvelinus fontinalis':[2,20,12,7],'Poecilia reticulata':[18,29,25,3],'Poecilia sphenops':[20,28,25,4],'Xiphophorus hellerii':[20,28,24,4],'Xiphophorus maculatus':[18,28,24,4],'Betta splendens':[24,30,27,4],'Paracheirodon innesi':[20,26,23,8],'Paracheirodon axelrodi':[23,29,26,6],'Danio rerio':[18,28,24,5],'Puntigrus tetrazona':[20,28,24,6],'Trigonostigma heteromorpha':[22,28,25,6],'Hemigrammus erythrozonus':[23,28,25,5],'Gymnocorymbus ternetzi':[20,27,24,6],'Tanichthys albonubes':[14,26,20,6],'Corydoras paleatus':[16,26,21,12],'Corydoras aeneus':[22,28,25,10],'Ancistrus cirrhosus':[20,28,24,10],'Pterygoplichthys pardalis':[22,30,26,20],'Otocinclus vittatus':[21,28,24,5],'Pterophyllum scalare':[24,30,27,12],'Symphysodon aequifasciatus':[26,31,29,12],'Trichogaster lalius':[23,28,26,5],'Trichopodus trichopterus':[22,28,26,6],'Mikrogeophagus ramirezi':[25,30,27,4],'Astronotus ocellatus':[22,28,25,15],'Chromobotia macracanthus':[25,30,27,20],'Epalzeorhynchos bicolor':[22,28,25,8],'Macropodus opercularis':[16,28,23,8],'Oryzias latipes':[10,30,24,4],'Amphiprion ocellaris':[24,28,26,12],'Paracanthurus hepatus':[24,28,26,20],'Chrysiptera cyanea':[24,28,26,6],'Hippocampus kuda':[22,28,25,5],'Gasterosteus aculeatus':[2,22,14,4],'Acipenser ruthenus':[2,24,16,26],'Silurus glanis':[4,26,20,60],'Scardinius erythrophthalmus':[2,26,16,17]}
const ENV={tropical:[22,28],subtropical:[16,26],temperate:[6,22],boreal:[2,16],polar:[-1,8],deep:[4,12]}
const rows=[];let estT=0
for(const id of keep){const s=spMap.get(id);if(!s)continue;const fam=families.get(s.FamCode);if(!fam)continue;
 const st=stocks.get(id)||[];const pick=k=>{const v=st.map(x=>x[k]).filter(x=>x!=null&&x!==''&&x!==0);return v.length?v[0]:null}
 const Fa=fam.Family;const est=[];
 const mid=k=>{const v=st.map(x=>x[k]).filter(x=>x!=null&&x!=='');return v.length?median(v):null};
 let tmin=mid('TempMin'),tmax=mid('TempMax'),tpref=mid('TempPreferred');const env=(pick('EnvTemp')||'').toLowerCase();
 if(tmin==null||tmax==null){const e=ENV[env]||(s.Saltwater?ENV.subtropical:ENV.temperate);tmin=e[0];tmax=e[1];est.push('temp');estT++}
 if(tmax-tmin<3){tmin-=1.5;tmax+=1.5}
 if(tpref==null||tpref<tmin||tpref>tmax)tpref=round(tmin*.45+tmax*.55,1);
 const care=CARE[s.Genus+' '+s.Species];if(care){tmin=care[0];tmax=care[1];tpref=care[2];const ei=est.indexOf('temp');if(ei>=0)est.splice(ei,1);est.push('care')}
 const Lmax=s.Length||s.CommonLength||15;
 const gr=growth.get(id)||[];const Loo=median(gr.map(x=>x.Loo)),Kv=median(gr.map(x=>x.K).filter(x=>x>0));
 let K=Kv;if(K==null){K=round(Math.pow(10,2.6-2*Math.log10(Math.max(Lmax,2))),3);K=Math.min(K,1.6);est.push('growth')}
 const lws=lw.get(id)||[];let a=median(lws.map(x=>x.a)),b=median(lws.map(x=>x.b));
 const shp=(s.BodyShapeI||'').toLowerCase();if(a==null||b==null||b<2||b>4){b=3;a=/eel/.test(shp)?.0015:/elong/.test(shp)?.006:/deep/.test(shp)?.025:.012;est.push('lw')}
 let longevity=s.LongevityCaptive||s.LongevityWild||median(gr.map(x=>x.tmax));if(!longevity){longevity=round(Math.max(Math.min(3/K,80),2.5+1.6*Math.sqrt(Lmax)),1);est.push('life')}
 if(care)longevity=Math.max(care[3],longevity<care[3]?care[3]:longevity>care[3]*2?care[3]:longevity);
 const e=(eco.get(id)||[])[0]||{};
 const m=(morph.get(id)||[]).find(x=>x.PosofMouth||x.CShape||x.AddChars)||(morph.get(id)||[])[0];
 // diet vector
 const fs_=food.get(id)||[];const dv=[0,0,0,0,0];for(const f of fs_){const i=f.FoodI==='plants'?0:f.FoodI==='detritus'?1:f.FoodI==='zooplankton'?2:f.FoodI==='zoobenthos'?3:f.FoodI==='nekton'?4:-1;if(i>=0)dv[i]++}
 const troph=e.DietTroph||e.FoodTroph||null;let sum=dv.reduce((x,y)=>x+y,0);let dietEst=false
 if(!sum){dietEst=true;const h=e.Herbivory2||'';const ft=e.FeedingType||'';
  if(/mainly plants/.test(h)||/grazing/.test(ft)){dv[0]=.6;dv[1]=.35;dv[3]=.05}else if(/plants\/detritus\+animals/.test(h)){dv[0]=.3;dv[1]=.2;dv[2]=.2;dv[3]=.3}
  else if(/plankton/.test(ft)){dv[2]=.8;dv[0]=.1;dv[3]=.1}else if(/browsing/.test(ft)){dv[1]=.5;dv[3]=.4;dv[0]=.1}
  else if(troph&&troph>=4){dv[4]=.7;dv[3]=.3}else{dv[3]=.45;dv[2]=.3;dv[4]=.1;dv[0]=.1;dv[1]=.05}sum=1;est.push('diet')}
 const diet=dv.map(x=>round(x/sum,2));
 const items={};for(const f of fs_){const k=f.FoodII&&String(f.FoodII).toLowerCase();if(k&&k!=='others')items[k]=(items[k]||0)+1}
 const topFood=Object.entries(items).sort((x,y)=>y[1]-x[1]).slice(0,4).map(x=>x[0]);
 // spawn months
 const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];const sprec=spawn.get(id)||[];const mc=months.map(mo=>sprec.reduce((c,x)=>c+(x[mo]?1:0),0));const smax=Math.max(...mc,0);const smon=smax?mc.map(x=>x>=smax*.5?1:0).join(''):null
 const rp=(rep.get(id)||[])[0]||{};
 const dnames={};for(const d of dis.get(id)||[]){const r=disref.get(d.DisCode);const n=r?.DiseaseI;if(n)dnames[n]=(dnames[n]||0)+1}
 const O=(o2.get(id)||[]).filter(x=>x.OxygenCons>0&&x.Weight>0&&x.Temp>0&&/routine|standard/.test(x.MetabolicLevel||''));
 const moA=median(O.map(x=>x.OxygenCons*x.Weight/1000/(Math.pow(x.Weight,.8)*Math.pow(2.3,(x.Temp-20)/10))));
 const sp_=median((spd.get(id)||[]).map(x=>x.SpeedLS).filter(x=>x>0));
 const Lm=median((mat.get(id)||[]).map(x=>x.Lm).concat(gr.map(x=>x.Lm)).filter(x=>x>0));
 const tm=median((mat.get(id)||[]).map(x=>x.tm).concat(gr.map(x=>x.tm)).filter(x=>x>0));
 const g=gene(s,Fa,m,fam);
 // FishBase rarely flags shoaling for aquarium fish; fill in from well-known family and genus behaviour.
 let sc=e.Schooling?2:e.Shoaling?1:0;if(/^(Characidae|Acestrorhamphidae|Alestidae|Lebiasinidae|Gasteropelecidae|Danionidae|Clupeidae|Alosidae|Engraulidae|Atherinidae|Atherinopsidae|Melanotaeniidae|Scombridae)$/.test(Fa)||/^(Puntigrus|Trigonostigma|Rasbora|Boraras|Tanichthys|Pethia|Puntius|Rutilus|Alburnus|Phoxinus)$/.test(s.Genus))sc=Math.max(sc,2);else if(/^(Callichthyidae|Botiidae|Cobitidae|Carangidae|Mugilidae|Leuciscidae|Poeciliidae)$/.test(Fa)||/^(Cyprinus|Carassius|Perca|Abramis)$/.test(s.Genus))sc=Math.max(sc,1);
 // legal/protected
 const iucn=pick('IUCN_Code');
 const r={id,g:s.Genus,s:s.Species,n:(care&&care[4])||s.FBname||s.Genus+' '+s.Species,f:Fa,fc:fam.CommonName||'',o:fam.Order||'',fw:s.Fresh?1:0,br:s.Brack?1:0,sw:s.Saltwater?1:0,z:(s.DemersPelag||'').replace('-associated','').replace('pelagic-',''),air:/facultative|obligate/i.test(s.AirBreathing||'')?1:0,mg:s.AnaCat&&s.AnaCat!=='non-migratory'?s.AnaCat:0,
  L:round(Lmax,1),cl:s.CommonLength||0,W:s.Weight||0,Loo:Loo?round(Math.min(Loo,Lmax),1):round(Lmax*.9,1),K:round(K,3),a:+(+a).toPrecision(3),bb:round(b,2),life:round(longevity,1),Lm:Lm?round(Lm,1):round(Lmax*.45,1),tm:tm?round(tm,1):0,
  t0:round(tmin,1),t1:round(tmax,1),tp:round(tpref,1),env,ph:[round(pick('pHMin'),1),round(pick('pHMax'),1)],dh:[round(pick('dHMin'),0),round(pick('dHMax'),0)],res:pick('Resilience')||'',vu:round(s.Vulnerability,0),iu:iucn&&iucn!=='N.A.'?iucn:'',ci:pick('CITES_Code')||'',
  tr:troph?round(troph,1):0,d:diet,fi:topFood,fh:(e.FeedingType||'').split(' ')[0]||'',sc,so:e.Solitary?1:0,nc:/nocturnal/i.test(e.Circadian1||'')?1:0,
  burr:e.Burrows||e.Crevices?1:0,
  sm:smon,st:[round(median(sprec.map(x=>x.TempLow)),0),round(median(sprec.map(x=>x.TempHigh)),0)],fec:[median(sprec.map(x=>x.FecundityMin)),median(sprec.map(x=>x.FecundityMax))],rm:rp.ReproMode||'',rg:rp.RepGuild2||rp.RepGuild1||'',pc:rp.ParentalCare||'',
  aq:s.Aquarium||'',cu:s.UsedforAquaculture||'',im:s.Importance||'',pr:s.PriceCateg||'',gf:s.GameFish?1:0,dg:s.Dangerous&&!/harmless/i.test(s.Dangerous)?s.Dangerous:'',el:/electro/i.test(s.Electrogenic||'')&&!/no special/i.test(s.Electrogenic||'')?1:0,
  ds:Object.entries(dnames).sort((x,y)=>y[1]-x[1]).slice(0,4).map(x=>x[0]),mo:moA?round(Math.min(.8,Math.max(.05,moA)),3):0,sp:sp_?round(sp_,1):0,
  ge:g,e:est,si:simpleSet.has(id)?1:0,gs:round(score.get(id)||0,1)}
 for(const k in r){const v=r[k];if(v===''||v===null||(Array.isArray(v)&&(!v.length||v.every(x=>x==null))))delete r[k]}
 rows.push(r)}
rows.sort((a,b)=>(b.si-a.si)||((b.gs||0)-(a.gs||0)))
const idset=new Set(rows.map(r=>r.id))
fs.mkdirSync(`${OUT}/data/names`,{recursive:true})
fs.writeFileSync(`${OUT}/data/fish.js`,'window.FL_FISH='+JSON.stringify(rows)+';\n')
// ---- countries: names, list, status flag encoded as negative id for "introduced"
const cinfo={};for(const l of fs.readFileSync(`${RAW}/geo/countryInfo.txt`,'utf8').split('\n')){if(!l||l[0]==='#')continue;const p=l.split('\t');cinfo[p[0]]=p[4]}
const cj={};for(const iso in cOut){const c=cOut[iso];const fw=c.fw.filter(x=>idset.has(x)),sw=c.sw.filter(x=>idset.has(x));if(!fw.length&&!sw.length)continue;
 const mark=x=>statusBy.get(iso+x)?-x:x;cj[iso]={n:cinfo[iso]||iso,fw:fw.map(mark),sw:sw.map(mark)}}
fs.writeFileSync(`${OUT}/data/countries.js`,'window.FL_COUNTRIES='+JSON.stringify(cj)+';\n')
// ---- vernacular names per language
const LANG={es:'Spanish',fr:'French',de:'German',it:'Italian',pt:'Portuguese',nl:'Dutch',pl:'Polish',ro:'Rumanian',sv:'Swedish',da:'Danish',fi:'Finnish',el:'Greek',cs:'Czech',sk:'Slovak',hu:'Hungarian',bg:'Bulgarian',sl:'Slovene',et:'Estonian',lv:'Latvian',lt:'Lithuanian',ga:'Gaelic, Irish',ru:'Russian',uk:'Ukrainian',tr:'Turkish',ar:'Arabic',hi:'Hindi',bn:'Bengali',zh:'Mandarin Chinese',ja:'Japanese',ko:'Korean',id:'Bahasa Indonesia',vi:'Vietnamese',th:'Thai'}
const langs=new Set(R('comnames').map(c=>c.Language));for(const k in LANG)if(!langs.has(LANG[k]))console.log('lang?',k,LANG[k])
const decode=s=>String(s||'').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).trim()
const NONROMAN={ru:1,uk:1,bg:1,el:1,ar:1,hi:1,bn:1,zh:1,ja:1,ko:1,th:1};const byLang={};for(const k in LANG)byLang[k]={}
for(const id of idset){for(const c of cn.get(id)||[]){if(c.Misspelling)continue;for(const k in LANG){if(c.Language!==LANG[k])continue;const u=decode(c.UnicodeText)||decode(c.ComName);if(!u)continue;const cur=byLang[k][id];const pref=(c.PreferredName?2:0)+(/vernacular/i.test(c.NameType||'')?1:0)+(c.Script&&c.Script!=='Roman'&&NONROMAN[k]?5:0);if(!cur||pref>cur[1])byLang[k][id]=[u,pref]}}}
let stats=[];for(const k in byLang){const m={};for(const id in byLang[k])m[id]=byLang[k][id][0];fs.writeFileSync(`${OUT}/data/names/${k}.js`,`(window.FL_NAMES=window.FL_NAMES||{})[${JSON.stringify(k)}]=`+JSON.stringify(m)+';\n');stats.push(k+':'+Object.keys(m).length)}
console.log('species',rows.length,'simple',rows.filter(r=>r.si).length,'temp estimated',estT,'countries',Object.keys(cj).length)
console.log(stats.join(' '))
console.log('size',(fs.statSync(`${OUT}/data/fish.js`).size/1e6).toFixed(2),'MB')
