// End-to-end drive in real Chrome (from file://). Usage: node e2e.mjs <outDir>  Reports console errors and takes screenshots.
import {createRequire} from 'node:module';import path from 'node:path';import {fileURLToPath} from 'node:url'
const here=path.dirname(fileURLToPath(import.meta.url));const require=createRequire(path.join(here,'../tools/x.js'));const {chromium}=require('playwright-core')
const out=process.argv[2]||'.';const url='file://'+path.resolve(here,'../index.html')
const errs=[];const b=await chromium.launch({channel:'chrome',headless:true})
async function session(name,vp,o={}){const ctx=await b.newContext({viewport:vp,hasTouch:!!o.touch,isMobile:!!o.touch,deviceScaleFactor:o.dpr||1,locale:o.locale||'en-GB'});const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'||/NaNfish/.test(m.text()))errs.push(name+': '+m.text())});p.on('pageerror',e=>errs.push(name+': '+e.message));await p.goto(url);return{p,ctx}}
const shot=(p,n)=>p.screenshot({path:`${out}/${n}.png`});
const click=(p,txt)=>p.locator('#wizard button',{hasText:txt}).first().click()
async function wizard(p,{city='Berlin',hab='Aquarium',det='Standard',ev='Balanced'}){await p.locator('.wz').waitFor();await shot(p,'w0');await click(p,'Set up my own game');await p.fill('#wizard input[type=search]',city);await p.locator('#wizard .item').first().waitFor();await p.locator('#wizard .item').first().click();await p.locator('#wizard .card').first().waitFor();await click(p,'Next');await click(p,hab);await click(p,'Next');await click(p,det);await click(p,'Next');await click(p,ev);await click(p,'Next');await click(p,'Start');await p.waitForTimeout(800)}
const dock=(p,k)=>p.locator(`#dock button[data-k=${k}]`).click();
// desktop aquarium flow
{const{p,ctx}=await session('desktop',{width:1280,height:800});await wizard(p,{});await shot(p,'d1_shop');
 await p.locator('.p-body .item').first().waitFor();const names=await p.locator('.p-body .item .nm').allTextContents();console.log('local list:',names.slice(0,8).join(' | '));
 await p.evaluate(()=>{const st=FL.main.state();st.coins=5000;st.level=8});
 // buy neon tetras
 await p.fill('.p-body input[type=search]','neon');await p.waitForTimeout(100);await p.locator('.seg button',{hasText:'All'}).click();await p.fill('.p-body input[type=search]','Neon tetra');await p.waitForTimeout(200);await p.locator('.p-body .item').first().click();await shot(p,'d2_spec');await p.locator('.p-body button.pri').nth(1).click();await p.waitForTimeout(300);
 await dock(p,'feed');await p.waitForTimeout(200);const box=await p.locator('#cv').boundingBox();await p.mouse.click(box.x+box.width*.5,box.y+box.height*.45);await p.waitForTimeout(2500);await shot(p,'d3_feed');
 await dock(p,'water');await p.waitForTimeout(300);await shot(p,'d4_water');await dock(p,'care');await p.waitForTimeout(200);await shot(p,'d5_care');
 await dock(p,'menu');await p.locator('.tabs2 button',{hasText:'Settings'}).click();await p.waitForTimeout(150);await shot(p,'d6_settings');await dock(p,'menu');
 // high speed: 10 game days
 await p.evaluate(()=>FL.ui.setSpeed(86400));await p.waitForTimeout(10000);await p.evaluate(()=>FL.ui.setSpeed(1));await p.waitForTimeout(300);await shot(p,'d7_after');console.log('after speed:',await p.evaluate(()=>{const s=FL.main.state(),h=s.habitats[0];return JSON.stringify({day:s.stats.days,n:h.fish.length,coins:Math.round(s.coins),tan:h.w.tan,log:s.log.slice(0,4).map(x=>x.msg)})}));
 // Fish detail by clicking
 await dock(p,'fish');await p.waitForTimeout(150);await p.locator('.p-body button.item').first().click();await p.waitForTimeout(150);await shot(p,'d8_fish');
 // imaginary
 await dock(p,'shop');await p.locator('.tabs2 button',{hasText:'Imaginary'}).click();await p.waitForTimeout(150);await shot(p,'d9_imag');await p.locator('.p-body button',{hasText:'Surprise me'}).click();await p.waitForTimeout(100);await p.locator('.p-body .grid2 button.pri').last().click();await p.waitForTimeout(200);
 // reload persistence
 await p.evaluate(()=>FL.main.save());await p.reload();await p.waitForTimeout(1500);console.log('reload ok:',await p.evaluate(()=>FL.main.state()?.habitats[0].fish.length));await ctx.close()}
// phone portrait pond flow, Reykjavik
{const{p,ctx}=await session('phone',{width:390,height:844},{touch:true,dpr:3});await wizard(p,{city:'Sydney',hab:'Pond',det:'Simple',ev:'Eventful'});await shot(p,'m1_shop');await p.evaluate(()=>{const st=FL.main.state();st.coins=5000;st.level=8});await p.locator('.p-body .item').first().click();await p.waitForTimeout(200);await shot(p,'m2_spec');await p.locator('.p-body button.pri').first().click();await p.waitForTimeout(250);await shot(p,'m2b');if(await p.locator('.modal button.pri').count())await p.locator('.modal button.pri').click();await p.waitForTimeout(250);if(await p.locator('.p-x').last().isVisible())await p.locator('.p-x').last().click();await p.waitForTimeout(1500);await shot(p,'m3_stage');await dock(p,'water');await p.waitForTimeout(200);await shot(p,'m4_water');const w=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);console.log('phone overflow check',w);await ctx.close()}
// phone landscape, tablet
{const{p,ctx}=await session('land',{width:844,height:390},{touch:true,dpr:2});await wizard(p,{city:'Tokyo'});await p.waitForTimeout(300);await shot(p,'l1');await ctx.close()}
{const{p,ctx}=await session('tablet',{width:820,height:1180},{touch:true,dpr:2});await wizard(p,{city:'Rio de Janeiro',hab:'Pond'});await p.locator('.p-x').last().click();await p.waitForTimeout(1200);await shot(p,'t1');await ctx.close()}
await b.close();console.log('console errors:',errs.length);console.log([...new Set(errs)].slice(0,15).join('\n'))
