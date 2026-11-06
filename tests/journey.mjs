// A new player's real first session, plus the ways a long-running save can go wrong. Usage: node journey.mjs <outDir>
import {createRequire} from 'node:module';import path from 'node:path';import fs from 'node:fs';import {fileURLToPath} from 'node:url'
const here=path.dirname(fileURLToPath(import.meta.url));const require=createRequire(path.join(here,'../tools/x.js'));const {chromium}=require('playwright-core')
const out=process.argv[2]||'.';const url='file://'+path.resolve(here,'../index.html');const errs=[];let fails=0;
const check=(n,ok,extra='')=>{console.log((ok?'PASS ':'FAIL ')+n+(extra?'  ['+extra+']':''));if(!ok)fails++};
const b=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=user-gesture-required']});
const wire=(p,n,allow404)=>{p.on('console',m=>{if(m.type()==='error'&&!(allow404&&/ERR_FILE_NOT_FOUND/.test(m.text())))errs.push(n+': '+m.text())});p.on('pageerror',e=>errs.push(n+': '+e.message))};
const click=(p,txt)=>p.locator('#wizard button',{hasText:txt}).first().click();
async function wizard(p,{city='Berlin',hab='Aquarium',det='Standard'}={}){await p.locator('.wz').waitFor();await click(p,'Set up my own game');await p.fill('#wizard input[type=search]',city);await p.locator('#wizard .item').first().click();await p.locator('#wizard .card').first().waitFor();await click(p,'Next');await click(p,hab);await click(p,'Next');await click(p,det);await click(p,'Next');await click(p,'Next');await click(p,'Start');await p.waitForTimeout(700)}
const coachText=p=>p.locator('#coach .go').textContent({timeout:2500}).catch(()=>'');
for(const [label,vp,opt,w] of [['phone',{width:390,height:844},{hasTouch:true,isMobile:true,deviceScaleFactor:3},{hab:'Aquarium'}],['desktop',{width:1280,height:800},{deviceScaleFactor:1},{hab:'Pond',city:'Oslo'}]]){
 const ctx=await b.newContext({viewport:vp,locale:'en-GB',acceptDownloads:true,...opt});const p=await ctx.newPage();wire(p,label);await p.goto(url);await wizard(p,w);
 await p.screenshot({path:`${out}/${label}_1_shop.png`});
 const rows=await p.locator('.p-body button.item').count();const red=await p.locator('.p-body button.item .dn').count();check(label+': starter list has fish, none unsuitable',rows>=2&&red===0,`rows=${rows} red=${red}`);
 console.log('  starters:',(await p.locator('.p-body button.item .nm').allTextContents()).slice(0,8).join(' | '));
 const coins0=await p.evaluate(()=>FL.main.state().coins);
 await p.locator('.p-body button.item').first().click();await p.waitForTimeout(150);await p.screenshot({path:`${out}/${label}_2_spec.png`});
 await p.locator('.p-body button.pri').last().click();await p.waitForTimeout(500);
 if(await p.locator('.modal button.pri').count())await p.locator('.modal button.pri').click();
 const owned=await p.evaluate(()=>FL.main.state().habitats[0].fish.length);check(label+': bought starter fish',owned>0,`fish=${owned}, spent ${coins0-await p.evaluate(()=>FL.main.state().coins)}`);
 check(label+': sound started by tapping',await p.evaluate(()=>FL.audio.running()));
 if(label==='phone')check('phone: sheet closes so the first fish is seen',await p.locator('#panel').isHidden());else await p.keyboard.press('Escape');
 await p.waitForTimeout(1300);let c=await coachText(p);check(label+': coach says to feed',/feed/i.test(c),c);await p.screenshot({path:`${out}/${label}_3_coach.png`});
 await p.locator('#coach .go').click();await p.waitForTimeout(200);check(label+': coach opens the feed panel',await p.locator('.p-head h2',{hasText:'Feed'}).count()===1);await p.screenshot({path:`${out}/${label}_4_feed.png`});
 await p.locator('.p-body button',{hasText:'Drop food now'}).click();await p.waitForTimeout(300);check(label+': drop-food button feeds',await p.evaluate(()=>FL.main.state().stats.feeds)===1);
 if(await p.locator('#panel').isVisible())await p.locator('.p-head .p-x').last().click();await p.waitForTimeout(1600);c=await coachText(p);if(w.hab==='Pond'){check(label+': coach warns about pond predators first',/net/i.test(c),c);await p.locator('#coach .x').click();await p.waitForTimeout(200);c=await coachText(p)}check(label+': coach moves on to teaching the cycle',/bacteria/i.test(c),c);
 await p.locator('#coach .x').click();await p.waitForTimeout(200);c=await coachText(p);check(label+': dismissed tip is gone',!/bacteria/i.test(c),c);
 await p.locator('#dock button[data-k=menu]').click();await p.locator('.tabs2 button',{hasText:'Fish book'}).click();await p.waitForTimeout(200);check(label+': fish book has a local collection',await p.locator('.book .unk').count()>=5&&await p.locator('.book .got').count()>=0,`unkept=${await p.locator('.book .unk').count()} kept=${await p.locator('.book .got').count()}`);await p.screenshot({path:`${out}/${label}_5_book.png`});
 await p.locator('.tabs2 button',{hasText:'Settings'}).click();await p.waitForTimeout(200);await p.screenshot({path:`${out}/${label}_6_settings.png`});
 await p.locator('#hSnd').click();check(label+': mute button',await p.evaluate(()=>FL.main.state().cfg.muted===true&&FL.audio.isMuted()));await p.locator('#hSnd').click();
 await p.locator('#dock button[data-k=fish]').click();await p.waitForTimeout(150);const [dl]=await Promise.all([p.waitForEvent('download',{timeout:4000}).catch(()=>null),p.locator('.p-body button',{hasText:'Save a picture'}).click()]);check(label+': picture downloads',!!dl&&/\.png$/.test(dl.suggestedFilename()),dl?.suggestedFilename());if(dl){const f=await dl.path();const sz=fs.statSync(f).size;check(label+': picture is real',sz>2000,sz+' bytes')}
 const ov=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);check(label+': no horizontal overflow',ov[0]<=ov[1],ov.join('/'));
 // Away report on return
 await p.evaluate(()=>{const s=FL.main.state();FL.main.save();const d=JSON.parse(localStorage.getItem('finlings.save.v2'));d.lastSeen=Date.now()-5*864e5;localStorage.setItem('finlings.save.v2',JSON.stringify(d));Storage.prototype.setItem=function(){}});
 await p.reload();await p.waitForTimeout(1800);check(label+': away report appears',await p.locator('.modal.away').count()===1);await p.screenshot({path:`${out}/${label}_7_away.png`});
 if(await p.locator('.modal.away').count()){await p.keyboard.press('Escape');await p.waitForTimeout(100);check(label+': Escape closes the report',await p.locator('.modal.away').count()===0)}
 await ctx.close()}
// What the player asked for directly: test mode, earnings, explanations, fish book previews
{const ctx=await b.newContext({viewport:{width:1280,height:800},locale:'en-GB'});const p=await ctx.newPage();wire(p,'features');await p.goto(url+'?test=1');await wizard(p);
 check('test mode from the address bar',await p.evaluate(()=>FL.main.state().cfg.test===true));const hc=await p.locator('#hCoin').textContent();check('HUD shows unlimited coins',/∞/.test(hc),hc);
 const fish0=await p.evaluate(()=>{const s=FL.main.state();return s.coins});await p.locator('#dock button[data-k=shop]').click().catch(()=>{});
 await p.evaluate(()=>FL.ui.open('shop',{tab:'hab'}));await p.waitForTimeout(150);const locked=await p.locator('.p-body',{hasText:'Unlocks at level'}).count();check('all habitats unlocked in test mode',locked===0);await p.locator('.p-body button.pri').last().click();await p.waitForTimeout(400);check('can buy the most expensive habitat',await p.evaluate(()=>FL.main.state().habitats.length)===2);await p.waitForTimeout(400);check('coins stay unlimited after buying',await p.evaluate(()=>FL.main.state().coins)===1e9);
 await p.evaluate(()=>{const s=FL.main.state();s.active=0;FL.ui.tabs();FL.ui.setSpeed(1);FL.sim.setTestMode(s,false);s.coins=500;FL.sim.setTestMode(s,true);FL.sim.setTestMode(s,false)});check('leaving test mode restores real coins',await p.evaluate(()=>FL.main.state().coins)===500);await p.waitForTimeout(300);
 // earnings: raise a fish and watch rewards appear
 const earn=await p.evaluate(()=>{const s=FL.main.state(),h=s.habitats[0];const sp=[...FL.species.values()].find(x=>x.g==='Poecilia');const f=FL.sim.newFish(sp,{born:s.t,t:s.t});f.L=.3*(sp.Lm||3);h.fish.push(f);FL.sim.careRewards(s);const c0=s.coins;f.L=sp.Lm*1.01;f.health=100;f.dis=null;FL.sim.careRewards(s);const paid=s.coins-c0;const again=s.coins;FL.sim.careRewards(s);const twice=s.coins-again;f.ms=0;f.health=30;const c1=s.coins;FL.sim.careRewards(s);return{paid,twice,sick:s.coins-c1}});check('growth pays once, and only for healthy fish',earn.paid>0&&earn.twice===0&&earn.sick===0,JSON.stringify(earn));
 await p.locator('#hCoin').click();await p.waitForTimeout(200);check('tapping coins opens the earnings page',await p.locator('.p-body',{hasText:'Care streak'}).count()>0);await p.screenshot({path:`${out}/feat_earn.png`});
 // explanations
 await p.evaluate(()=>FL.ui.open('water'));await p.waitForTimeout(200);const q=await p.locator('.p-body .ti').count();check('water panel has ? buttons',q>=6,'buttons='+q);await p.screenshot({path:`${out}/feat_water.png`});await p.locator('.p-body .ti').nth(1).click();await p.waitForTimeout(150);const txt=await p.locator('#tip').textContent();check('? explains the term in a tooltip, not a window',txt.length>80&&await p.locator('.modal').count()===0,txt.slice(0,70));await p.screenshot({path:`${out}/feat_explain.png`});await p.waitForTimeout(100);
 await p.evaluate(()=>FL.ui.open('menu',{tab:'gloss'}));await p.waitForTimeout(150);const gl=await p.locator('.p-body .card').count();check('glossary lists terms',gl>=30,'terms='+gl);await p.fill('.p-body input[type=search]','osmoreg');await p.waitForTimeout(100);check('glossary search works',await p.locator('.p-body .card').count()===1);
 await p.evaluate(()=>{const s=FL.main.state();s.cfg.scientific=false;s.cfg.facts=false;FL.ui.open('water')});await p.waitForTimeout(150);check('no ? buttons when science is switched off',await p.locator('.p-body .ti').count()===0);await p.evaluate(()=>{const s=FL.main.state();s.cfg.scientific=true;s.cfg.facts=true});
 // fish book shows the real fish, in colour, and comes back
 await p.evaluate(()=>FL.ui.open('menu',{tab:'book'}));await p.waitForTimeout(250);const px=await p.evaluate(()=>{const c=document.querySelector('.book .unk canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const cols=new Set;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>0){n++;cols.add(d[i]+','+d[i+1]+','+d[i+2])}return{n,colors:cols.size,filter:getComputedStyle(c).filter}});check('fish book previews are real, coloured sprites',px.n>30&&px.colors>=3&&px.filter==='none',JSON.stringify(px));await p.screenshot({path:`${out}/feat_book.png`});await p.locator('.book button').first().click();await p.waitForTimeout(150);await p.screenshot({path:`${out}/feat_book_spec.png`});await p.locator('.p-head .p-x').first().click();check('back returns to the fish book',await p.locator('.book').first().waitFor({timeout:3000}).then(()=>true,()=>false));
 await ctx.close()}
// Language: a choice must visibly change the game, or say why it cannot.
{const ctx=await b.newContext({viewport:{width:1100,height:760},locale:'en-GB'});const p=await ctx.newPage();wire(p,'lang',true);await p.goto(url);await p.locator('.wz').waitFor();const en=await p.locator('#wizard p').first().textContent();const miss=[];
 for(const code of await p.evaluate(()=>Object.keys(FL.LANGS).filter(c=>c!=='en'))){await p.locator('#wizard select').selectOption(code);await p.waitForTimeout(160);const x=await p.locator('#wizard p').first().textContent();const notice=await p.locator('.wz .card.wn').count();if(x===en&&!notice)check('language '+code+' changes the text or explains why',false);if(x===en)miss.push(code)}
 check('every language responds',true,miss.length?'still untranslated, with a notice: '+miss.join(' '):'all translated');await ctx.close()}
// Save safety
{const ctx=await b.newContext({viewport:{width:1100,height:760},locale:'en-GB'});const p=await ctx.newPage();wire(p,'safety');await p.goto(url);await wizard(p);
 await p.evaluate(()=>{FL.main.state().coins=4242;FL.main.save()});
 const p2=await ctx.newPage();wire(p2,'tab2');await p2.goto(url);await p2.waitForTimeout(1500);
 check('second tab loads the newest save',await p2.evaluate(()=>FL.main.state()?.coins)>=4242);check('first tab is paused with a notice',await p.locator('.modal',{hasText:'another tab'}).count()===1);await p.screenshot({path:`${out}/safety_tab.png`});
 await p2.evaluate(()=>{FL.main.state().coins=7000;FL.main.save()});await p.waitForTimeout(100);const before=await p2.evaluate(()=>JSON.parse(localStorage.getItem('finlings.save.v2')).coins);await p.evaluate(()=>FL.main.save());const after=await p2.evaluate(()=>JSON.parse(localStorage.getItem('finlings.save.v2')).coins);check('paused tab cannot overwrite the save',before===after,`${before}->${after}`);await p.close();
 // corrupted save falls back to the backup
 await p2.evaluate(()=>{FL.main.save();localStorage.setItem('finlings.save.v2.bak',localStorage.getItem('finlings.save.v2'));localStorage.setItem('finlings.save.v2','{"broken":');Storage.prototype.setItem=function(){}});await p2.reload();await p2.waitForTimeout(1500);check('corrupt save restored from backup',await p2.evaluate(()=>FL.main.state()?.coins)>=7000);const toast=await p2.locator('.toast').allTextContents();check('player is told about the restore',toast.some(x=>/backup/.test(x)),toast.join(' | ').slice(0,90));
 // bad import is refused, game untouched
 const r=await p2.evaluate(()=>[FL.main.parseSave('{"not":"a save"}'),FL.main.parseSave('garbage'),!!FL.main.parseSave(JSON.stringify(FL.main.state()))]);check('save-file validation',r[0]===null&&r[1]===null&&r[2]===true);
 await ctx.close()}
await b.close();check('no console errors',errs.length===0,[...new Set(errs)].slice(0,8).join(' || '));console.log(fails?`${fails} FAILED`:'ALL PASSED');process.exit(fails?1:0)
