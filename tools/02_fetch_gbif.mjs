// Per-country most-recorded fish species from GBIF occurrence facets. Usage: node 02_fetch_gbif.mjs <rawDir> <countryInfo.txt> <families.json>
// The GBIF backbone has no class rank for bony fish, so we resolve every FishBase order to a GBIF taxon key.
import fs from 'node:fs'
import {execFile} from 'node:child_process'
const [out,ci,famf]=process.argv.slice(2)
const iso=fs.readFileSync(ci,'utf8').split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split('\t')[0])
const get=u=>new Promise((res,rej)=>execFile('curl',['-sSL','--max-time','120',u],{maxBuffer:1<<26},(e,o)=>{if(e)return rej(e);try{res(JSON.parse(o))}catch(x){rej(x)}}))
const retry=async(f,n=6)=>{let e;for(let i=0;i<n;i++){try{return await f()}catch(x){e=x;await new Promise(r=>setTimeout(r,2000*(i+1)))}}throw e}
const orders=[...new Set(JSON.parse(fs.readFileSync(famf)).filter(f=>f.Class==='Actinopterygii'||f.Class==='Elasmobranchii'||f.Class==='Teleostei').map(f=>f.Order))]
const keys0=[];for(const o of orders){const m=await retry(()=>get(`https://api.gbif.org/v1/species/match?name=${o}&rank=ORDER&kingdom=Animalia`));if(m.usageKey&&m.phylum==='Chordata')keys0.push(m.usageKey)}
console.log('orders',orders.length,'resolved',keys0.length)
const tq=keys0.map(k=>'taxonKey='+k).join('&')
const pf=`${out}/gbif_country.json`;const res=fs.existsSync(pf)?JSON.parse(fs.readFileSync(pf)):{}
for(const c of Object.keys(res))if(!res[c].length)delete res[c]
let q=iso.filter(c=>!res[c]);let done=0
await Promise.all(Array.from({length:4},async()=>{while(q.length){const c=q.shift()
  try{const a=await retry(()=>get(`https://api.gbif.org/v1/occurrence/search?country=${c}&${tq}&limit=0&facet=speciesKey&facetLimit=500`));
   res[c]=(a.facets?.[0]?.counts||[]).map(x=>[+x.name,x.count])}catch(e){console.log('fail',c,e.message)}
  if(++done%20==0){fs.writeFileSync(pf,JSON.stringify(res));console.log(done,q.length)}}}))
fs.writeFileSync(pf,JSON.stringify(res))
const keys=[...new Set(Object.values(res).flatMap(a=>a.map(x=>x[0])))];console.log('countries',Object.keys(res).length,'keys',keys.length)
const nf=`${out}/gbif_names.json`;const names=fs.existsSync(nf)?JSON.parse(fs.readFileSync(nf)):{}
q=keys.filter(k=>!names[k]);done=0
await Promise.all(Array.from({length:8},async()=>{while(q.length){const k=q.shift()
  try{const s=await retry(()=>get(`https://api.gbif.org/v1/species/${k}`));names[k]=s.canonicalName||s.species||''}catch(e){}
  if(++done%500==0){fs.writeFileSync(nf,JSON.stringify(names));console.log('names',done,q.length)}}}))
fs.writeFileSync(nf,JSON.stringify(names));console.log('DONE')
