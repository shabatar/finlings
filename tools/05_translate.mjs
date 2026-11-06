// Extracts every English UI string and machine-translates it into data/i18n/<lang>.js.
// Uses Google's public translate endpoint in small batches, keeps {placeholders} intact and falls back to English when a result fails validation.
// Usage: node 05_translate.mjs <gameDir> [lang ...]     Add fixes to tools/i18n_overrides.json; they always win.
import fs from 'node:fs';import vm from 'node:vm';import {execFile} from 'node:child_process'
const G=process.argv[2];const only=process.argv.slice(3)
const read=f=>fs.readFileSync(`${G}/${f}`,'utf8')
const strs=new Set
for(const f of['js/ui.js','js/sim.js','js/events.js','js/main.js','js/coach.js']){const s=read(f);for(const m of s.matchAll(/(?:^|[^\w.])(?:FL\.)?t\(\s*'((?:[^'\\]|\\.)*)'/g))strs.add(m[1].replace(/\\'/g,"'"))}
const c={console,Math,Date,JSON,setTimeout};c.window=c;vm.createContext(c);for(const f of['js/core.js','js/science.js','js/catalog.js'])vm.runInContext(read(f),c)
const C=c.FL.catalog;const add=x=>{if(x)strs.add(x)};for(const g of Object.values(C))for(const it of Object.values(g)){add(it.name);add(it.desc);add(it.sig)}
{const m=/FL\.EXTRA_I18N=(\[[\s\S]*?\]);/.exec(read('js/ui.js'));for(const x of eval(m[1]))strs.add(x)}
{const m=[...read('js/events.js').matchAll(/\{id:'\w+',name:'([^']+)'(?:,desc:'([^']+)')?/g)];for(const x of m){add(x[1]);add(x[2])}}
{vm.runInContext(read('data/fish.js'),c);const F=c.FL_FISH;for(const sp of F){add(sp.dg);add(sp.rg);add(sp.res);add(typeof sp.mg==='string'?sp.mg:null);for(const d of sp.ds||[])add(d)}}
strs.delete('');const list=[...strs].filter(x=>/[a-zA-Z]/.test(x));fs.writeFileSync(`${G}/tools/i18n_en.json`,JSON.stringify(list,null,0));console.log('strings',list.length,'chars',list.join('').length)
if(only[0]==='--extract')process.exit(0)
const LANGS={es:'es',fr:'fr',de:'de',it:'it',pt:'pt',nl:'nl',pl:'pl',ro:'ro',sv:'sv',da:'da',fi:'fi',el:'el',cs:'cs',sk:'sk',hu:'hu',bg:'bg',sl:'sl',et:'et',lv:'lv',lt:'lt',ga:'ga',ru:'ru',uk:'uk',tr:'tr',ar:'ar',hi:'hi',bn:'bn',zh:'zh-CN',ja:'ja',ko:'ko',id:'id',vi:'vi',th:'th'}
const ov=fs.existsSync(`${G}/tools/i18n_overrides.json`)?JSON.parse(fs.readFileSync(`${G}/tools/i18n_overrides.json`)):{}
const curl=(lang,text)=>new Promise((res,rej)=>execFile('curl',['-sS','--max-time','40','-X','POST','https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&dt=t&tl='+lang,'--data-urlencode','q='+text],{maxBuffer:1<<24},(e,o)=>{if(e)return rej(e);try{const j=JSON.parse(o);res(j[0].map(x=>x[0]).join(''))}catch(x){rej(new Error('bad: '+o.slice(0,80)))}}))
const sleep=m=>new Promise(r=>setTimeout(r,m));const retry=async(f,n=5)=>{let e;for(let i=0;i<n;i++){try{return await f()}catch(x){e=x;await sleep(1500*(i+1))}}throw e}
const ph=s=>(s.match(/\{\w+\}/g)||[]).sort().join();
const valid=(en,tr)=>tr&&tr.trim()&&ph(en)===ph(tr);
// Protect placeholders during translation
const prot=s=>s.replace(/\{(\w+)\}/g,(_,k)=>`[[${k}]]`);const unprot=s=>s.replace(/\[\[\s*(\w+)\s*\]\]/g,(_,k)=>`{${k}}`).replace(/\[\s*\[\s*(\w+)\s*\]\s*\]/g,(_,k)=>`{${k}}`);
async function tr1(lang,en){try{const r=unprot(await retry(()=>curl(lang,prot(en)),3)).trim();return valid(en,r)?r:null}catch(e){return null}}
async function doLang(code){const tl=LANGS[code];const pf=`${G}/data/i18n/${code}.js`;let dict={};if(fs.existsSync(pf)){const x=vm.createContext({});x.FL_I18N_LOAD=(c,d)=>dict=d;vm.runInContext(fs.readFileSync(pf,'utf8'),x)}
 const todo=list.filter(x=>!dict[x]);const SEP='\n';let i=0,bad=0;const BN=45
 while(i<todo.length){const b=todo.slice(i,i+BN);i+=BN;let lines=null;try{const raw=await retry(()=>curl(tl,b.map(prot).join(SEP)),4);lines=raw.split('\n').map(x=>unprot(x).trim())}catch(e){}
  if(lines&&lines.length===b.length){for(let k=0;k<b.length;k++){if(valid(b[k],lines[k]))dict[b[k]]=lines[k];else{const r=await tr1(tl,b[k]);if(r)dict[b[k]]=r;else bad++}}}else{for(const s of b){const r=await tr1(tl,s);if(r)dict[s]=r;else bad++}}
 }
 Object.assign(dict,ov[code]||{});const out={};for(const k of list)if(dict[k])out[k]=dict[k];fs.mkdirSync(`${G}/data/i18n`,{recursive:true});fs.writeFileSync(pf,`FL_I18N_LOAD(${JSON.stringify(code)},${JSON.stringify(out)});\n`);console.log(code,Object.keys(out).length,'/',list.length,'fail',bad)}
const langs=(only.length?only:Object.keys(LANGS));let q=[...langs];await Promise.all(Array.from({length:4},async()=>{while(q.length){const l=q.shift();try{await doLang(l)}catch(e){console.log('ERR',l,e.message)}}}));console.log('DONE')
