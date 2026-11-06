// Fills data/names/<lang>.js from real sources. No machine translation: tests on these names gave nonsense, and a wrong fish name is worse than a Latin one.
// Order for each species: Wikidata name, FishBase name, then its fish group from fish_groups.json with the scientific name, e.g. "Бычок (Gobius niger)".
// names_overrides.json holds hand-checked names of the fish players meet first. It wins over everything.
// Usage: node 09_wikidata_names.mjs <rawDir> <gameDir>
// <rawDir>/names_base holds the data/names output of 03_build_fish.mjs and 07_fix_names.mjs. Downloads are kept in <rawDir>/wikidata and resume if stopped.
import fs from 'node:fs';import path from 'node:path'
const RAW=path.resolve(process.argv[2]),G=path.resolve(process.argv[3]),WD=RAW+'/wikidata';fs.mkdirSync(WD,{recursive:true})
globalThis.window=globalThis;await import(G+'/data/fish.js');const F=window.FL_FISH
// Wikidata language codes for each game language, best first.
const CODES=fs.readdirSync(RAW+'/names_base').map(f=>f.replace('.js','')).reduce((a,c)=>(a[c]=c==='zh'?['zh-hans','zh-cn','zh','zh-tw','zh-hant']:c==='pt'?['pt','pt-br']:[c],a),{})
const ALL=[...Object.values(CODES).flat(),'en']
const ask=async names=>{const q=`SELECT ?n ?k ?v WHERE { VALUES ?n {${names.map(n=>JSON.stringify(n)).join(' ')}} ?t wdt:P225 ?n. { ?t rdfs:label ?v. BIND("l" AS ?k) FILTER(LANG(?v) IN (${ALL.map(l=>`"${l}"`).join()})) } UNION { ?t wdt:P1843 ?v. BIND("c" AS ?k) FILTER(LANG(?v) IN (${ALL.map(l=>`"${l}"`).join()})) } }`
 const r=await fetch('https://query.wikidata.org/sparql',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/sparql-results+json','User-Agent':'FinlingsGame/1.0 (indie fish game; fish name localisation)'},body:new URLSearchParams({query:q}),signal:AbortSignal.timeout(70000)});if(!r.ok)throw new Error('HTTP '+r.status);return (await r.json()).results.bindings}
async function download(tag,names){const file=`${WD}/${tag}.ndjson`,doneF=`${WD}/${tag}.done`;const done=new Set(fs.existsSync(doneF)?fs.readFileSync(doneF,'utf8').split('\n'):[]);const todo=names.filter(n=>!done.has(n));let i=0,bs=150,fails=0
 while(i<todo.length){const b=todo.slice(i,i+bs);try{const rows=await ask(b);if(rows.length)fs.appendFileSync(file,rows.map(x=>JSON.stringify([x.n.value,x.k.value,x.v['xml:lang'],x.v.value])).join('\n')+'\n');fs.appendFileSync(doneF,b.join('\n')+'\n');i+=b.length;fails=0;await new Promise(r=>setTimeout(r,250))}catch(e){if(++fails>8)throw e;bs=Math.max(40,bs>>1);await new Promise(r=>setTimeout(r,5000*fails))}}
 const m=new Map();for(const line of fs.readFileSync(file,'utf8').trim().split('\n')){const[n,k,l,v]=JSON.parse(line);const key=n+'|'+l;const e=m.get(key)||{l:null,c:null};if(k==='l')e.l=v;else if(!e.c)e.c=v;m.set(key,e)}return m}
const species=await download('species',[...new Set(F.map(x=>x.g+' '+x.s))])
const here=path.dirname(new URL(import.meta.url).pathname),GR=JSON.parse(fs.readFileSync(here+'/fish_groups.json','utf8')),ORDER=GR.order.split('|'),FAM={};for(const k in GR.families)for(const f of GR.families[k].split(' '))FAM[f]=k
let OV={};try{OV=JSON.parse(fs.readFileSync(here+'/names_overrides.json','utf8'))}catch(e){}
const group=(c,fam)=>{const row=GR.names[c].split('|');if(row.length!==ORDER.length)throw new Error('fish_groups row '+c+' has '+row.length);return row[ORDER.indexOf(FAM[fam]||'fish')]}
const SCRIPT={ru:/\p{sc=Cyrillic}/u,uk:/\p{sc=Cyrillic}/u,bg:/\p{sc=Cyrillic}/u,el:/\p{sc=Greek}/u,ar:/\p{sc=Arabic}/u,hi:/\p{sc=Devanagari}/u,bn:/\p{sc=Bengali}/u,th:/\p{sc=Thai}/u,ko:/\p{sc=Hangul}/u,zh:/\p{sc=Han}/u,ja:/[\p{sc=Han}\p{sc=Katakana}\p{sc=Hiragana}]/u}
const clean=v=>String(v||'').replace(/\s*[(（][^)）]*[)）]\s*/g,' ').split(/[،,;；、/]/)[0].replace(/["“”«»!?]/g,'').trim()
const cap=(s,c)=>s&&s[0].toLocaleUpperCase(c)+s.slice(1)
function good(v,c,g,s){if(!v||v.length<2||v.length>48||/\d|\bsp\.|\bspp\b/.test(v))return false;const low=v.toLowerCase();const need=SCRIPT[c];if(need){if(!need.test(v)||/[A-Za-z]/.test(v))return false}else{if(!/^[\p{sc=Latin}\s'’.\-]+$/u.test(v))return false;if(low===(g+' '+s).toLowerCase())return false;const w=low.split(/\s+/);if(w.length===2&&(w[1]===s.toLowerCase()||w[0]===g.toLowerCase()&&/(us|um|is|ii|ae|i)$/.test(w[1])))return false}return true}
const load=c=>{const t=fs.readFileSync(`${RAW}/names_base/${c}.js`,'utf8');return JSON.parse(t.slice(t.indexOf('={')+1,t.lastIndexOf('}')+1))}
const pickWd=(table,name,c,kind,g,s)=>{for(const l of CODES[c]){const e=table.get(name+'|'+l);const v=clean(e&&e[kind]);if(good(v,c,g,s))return v}return null}
const sameAsEn=(v,name)=>{const e=species.get(name+'|en');return !!e&&clean(e.l).toLowerCase()===v.toLowerCase()}
const report=[];for(const c of Object.keys(CODES)){const base=load(c),out={};let wd=0,fb=0,fam=0,ov=0;for(const x of F){const name=x.g+' '+x.s;let v=pickWd(species,name,c,'l',x.g,x.s);const f=clean(base[x.id]);const fbOk=good(f,c,x.g,x.s);
  // A label identical to English is probably a copy, so a FishBase name in this language wins over it.
  if(v&&sameAsEn(v,name)&&fbOk&&!SCRIPT[c])v=f===v?v:null;if(v)wd++
  if(!v){const k=pickWd(species,name,c,'c',x.g,x.s);if(k&&!(sameAsEn(k,name)&&fbOk)){v=k;wd++}}
  if(!v&&fbOk){v=f;fb++}
  if(OV[x.id]&&OV[x.id][c]){out[x.id]=OV[x.id][c];ov++;continue}
  if(!v){out[x.id]=`${group(c,x.f)} (${name})`;fam++;continue}
  out[x.id]=cap(v,c)}
 fs.writeFileSync(`${G}/data/names/${c}.js`,`(window.FL_NAMES=window.FL_NAMES||{})[${JSON.stringify(c)}]=${JSON.stringify(out)};\n`);report.push({c,wd,fb,group:fam,hand:ov,total:Object.keys(out).length})}
console.table(report)
