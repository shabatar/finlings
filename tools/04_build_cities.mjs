// GeoNames cities + WorldClim 2.1 monthly climate -> data/cities.js. Usage: node 04_build_cities.mjs <rawDir> <gameDir>
// One row per city: name|asciiname|cc|lat|lon|elev|pop|<climate>. Climate = 48 Int values (ta, tn, tx in 0.5C offset by 60, prec in mm capped) packed as base64url-ish bytes.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fromFile} from 'geotiff'
const [RAW,OUT]=process.argv.slice(2);const tmp=`${RAW}/wc/x`;fs.mkdirSync(tmp,{recursive:true})
for(const v of ['tavg','tmin','tmax','prec']){if(!fs.existsSync(`${tmp}/wc2.1_10m_${v}_01.tif`))execFileSync('unzip',['-oq',`${RAW}/wc/wc_${v}.zip`,'-d',tmp])}
const load=async v=>{const out=[];for(let m=1;m<=12;m++){const t=await fromFile(`${tmp}/wc2.1_10m_${v}_${String(m).padStart(2,'0')}.tif`);const im=await t.getImage();const r=await im.readRasters();out.push({d:r[0],w:im.getWidth(),h:im.getHeight(),nd:im.getGDALNoData()})}return out}
const G={ta:await load('tavg'),tn:await load('tmin'),tx:await load('tmax'),pr:await load('prec')}
const W=G.ta[0].w,H=G.ta[0].h;const valid=(g,i)=>{const v=g.d[i];return v===v&&v>-1000&&v<20000}
const sample=(k,m,lat,lon)=>{const g=G[k][m];const x=Math.floor((lon+180)/360*W),y=Math.floor((90-lat)/180*H);for(let r=0;r<8;r++){let s=0,n=0;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const i=clamp(y+dy,0,H-1)*W+((x+dx+W)%W);if(valid(g,i)){s+=g.d[i];n++}}if(n)return s/n}return null}
function clamp(a,b,c){return a<b?b:a>c?c:a}
execFileSync('unzip',['-oq',`${RAW}/geo/cities15000.zip`,'-d',`${RAW}/geo`])
const rows=fs.readFileSync(`${RAW}/geo/cities15000.txt`,'utf8').split('\n').filter(Boolean).map(l=>{const p=l.split('\t');return{name:p[1],ascii:p[2],lat:+p[4],lon:+p[5],cc:p[8],pop:+p[14],el:+(p[15]||p[16]||0)}})
rows.sort((a,b)=>b.pop-a.pop)
const per={};const pick=[];for(const r of rows){per[r.cc]=(per[r.cc]||0)+1;if(r.pop>=45000||per[r.cc]<=6)pick.push(r)}
const B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const enc2=v=>B[(v>>6)&63]+B[v&63]
const lines=[];let miss=0
for(const r of pick){let s='';let bad=false;for(const k of['ta','tn','tx','pr'])for(let m=0;m<12;m++){const v=sample(k,m,r.lat,r.lon);if(v==null){bad=true;break}s+=enc2(k==='pr'?clamp(Math.round(Math.sqrt(v)*40),0,4095):clamp(Math.round((v+70)*20),0,4095))}if(bad){miss++;continue}
 lines.push([r.name,r.ascii===r.name?'':r.ascii,r.cc,r.lat.toFixed(2),r.lon.toFixed(2),Math.round(r.el),r.pop,s].join('|'))}
fs.writeFileSync(`${OUT}/data/cities.js`,'window.FL_CITIES='+JSON.stringify(lines.join('\n'))+';\n')
console.log('cities',lines.length,'no climate',miss,(fs.statSync(`${OUT}/data/cities.js`).size/1e6).toFixed(2)+'MB')
const dec=s=>{const out=[];for(let i=0;i<s.length;i+=2)out.push(B.indexOf(s[i])*64+B.indexOf(s[i+1]));return out}
for(const n of ['Berlin','Bangkok','Yakutsk','Sydney','Reykjavik'].map(x=>lines.find(l=>l.startsWith(x+'|')))){if(!n)continue;const p=n.split('|');const a=dec(p[7]);console.log(p[0],'tavg',a.slice(0,12).map(v=>(v/20-70).toFixed(0)).join(' '),'prec',a.slice(36).map(v=>((v/40)**2).toFixed(0)).join(' '))}
