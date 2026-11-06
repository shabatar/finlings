// Renders every curated species to a PNG contact sheet for visual review. Usage: node contact_sheet.mjs out.png [lenPx] [scale]
import {chromium} from 'playwright-core'
import {FAMILY,GENUS,SPECIES} from './genes.mjs'
import path from 'node:path'
const out=process.argv[2];const len=+process.argv[3]||44,scale=+process.argv[4]||3
const list=[];for(const[k,v]of Object.entries(SPECIES))if(v)list.push([k,{a:v[0],p:v[1],t:v[2]||[]}]);for(const[k,v]of Object.entries(GENUS))if(v&&v[1])list.push([k,{a:v[0]||'bass',p:v[1],t:v[2]||[]}])
const b=await chromium.launch({channel:'chrome',headless:true});const p=await b.newPage({viewport:{width:1500,height:1000}});
await p.goto('file://'+path.resolve('../index_blank.html')).catch(()=>{});await p.setContent('<body style="background:#0d3a52;margin:0;font:9px sans-serif;color:#fff"><div id=g style="display:flex;flex-wrap:wrap"></div></body>')
for(const f of['core','sprites'])await p.addScriptTag({path:`../js/${f}.js`})
await p.evaluate(({list,len,scale})=>{for(const[n,g]of list){const s=FL.sprite(g,len,{seed:FL.hash(n)});const d=document.createElement('div');d.style.cssText='width:'+(len*scale+22)+'px;height:'+(len*scale*.8+16)+'px;overflow:hidden;text-align:center';const c=document.createElement('canvas');c.width=s.W;c.height=s.H;c.getContext('2d').drawImage(s.frames[1],0,0);c.style.cssText=`width:${s.W*scale}px;image-rendering:pixelated;display:block;margin:auto`;d.append(n,c);document.getElementById('g').append(d)}},{list,len,scale})
await p.screenshot({path:out,fullPage:true});await b.close();console.log(list.length)
