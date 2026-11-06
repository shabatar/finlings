// Independent fish behaviour. Each fish chooses a goal with utility scores driven by its personality, physiology, species ecology and memories,
// then steers. Evidence base in DATA_SOURCES.md: diel patterns and shoaling from FishBase, food anticipation and fear learning from the behavioural literature.
(function(g){const FL=g.FL,{clamp,lerp,pick}=FL,S=FL.science,Sim=FL.sim,SP=FL.species;
const AI=FL.ai={};const R=Math.random;
AI.zoneOf=sp=>{const z=sp.z||'';if(/^bathy|^demersal/.test(z))return[.72,.985];if(/benthopelagic/.test(z))return[.28,.96];if(/reef/.test(z))return[.2,.92];if(/pelagic|neritic|oceanic/.test(z))return[.04,.66];return[.2,.9]};
const BOTTOM=/flat|ray|pleco|cory|loach|catfish|goby|flat_angler/;
AI.init=(f,sp,W,H)=>{if(f.x==null||f.x<=1)f.x=(f.x??R())*W;if(f.y==null||f.y<=1){const z=AI.zoneOf(sp);f.y=(z[0]+R()*(z[1]-z[0]))*H}f.vx=f.vx||0;f.vy=f.vy||0;f.dir=f.dir||(R()<.5?-1:1);f.goal=f.goal||'cruise';f.gt=0;f.wx=f.x;f.wy=f.y;f.phase=R()*10;f._init=1};
const near=(fish,f,r)=>{const o=[];for(const q of fish){if(q===f)continue;const dx=q.x-f.x,dy=q.y-f.y;if(dx*dx+dy*dy<r*r)o.push(q)}return o};
function choose(f,sp,view){const{h,W,H,cl,fish,food,now}=view;const p=f.pers,w=h.w;const nocturnal=!!sp.nc||/Ictaluridae|Siluridae|Anguillidae|Loricariidae|Clariidae|Mochokidae|Gymnotidae|Apteronotidae|Lotidae|Mormyridae/.test(sp.f);
 const light=(h.lightLvl||0);const dark=light<.12&&!view.noNight;const T=f.Texp??w.T;const hunger=clamp(1-f.gut*1.3,0,1);const fear=f.learn.fear||0;const sc={};
 sc.cruise=.28+p.active*.25;
 sc.explore=.1+p.curious*.3;
 if(nocturnal){sc.rest=dark?.05:.45+(1-p.bold)*.25}else sc.rest=dark?.8-p.active*.15:.02;
 if(T<sp.t0-1||T<7)sc.rest=Math.max(sc.rest,.85); // winter torpor near the bottom
 // Food in the water gets attention even from fish that are not starving, unless they are full, chilled or the food does not suit them.
 sc.forage=0;if(food.length&&f.gut<.95&&T>=Math.min(sp.t0-6,6)&&food.some(q=>Sim.acceptance(sp,q.fd,f.L)>=.08))sc.forage=(hunger*1.4+.2*p.bold+.75)*(dark?.8:1)*(f.health<25?.4:1);
 sc.graze=(sp.d[0]+sp.d[1]+(BOTTOM.test(sp.ge.a)?.5:0))*.42*(.35+hunger);
 const l=f.learn;if(l.n>6&&l.feedHour!=null){const hr=cl.hour;const dh=Math.min(Math.abs(hr-l.feedHour),24-Math.abs(hr-l.feedHour));if(dh<1.2)sc.anticipate=.45+hunger*.3+Math.min(.2,l.n*.004)}
 const kin=fish.filter(q=>q!==f&&q.sp===f.sp).length;if(kin)sc.school=(sp.sc===2?.75:sp.sc===1?.45:.05)*(.3+p.social)+fear*.3;
 sc.hide=(f.stress/110)*(1.1-p.bold)+fear*(1.2-p.bold)+(f.harass?.5:0);if(!Sim.hides(h))sc.hide*=.6;if(f.fry)sc.hide+=.45;
 const nb=near(fish,f,W*.28);
 if(!f.fry&&p.aggr>.42&&nb.length&&light>=.05){const t=nb.filter(o=>o.L<f.L*1.3);if(t.length)sc.chase=(p.aggr-.35)*1.1*(1+(sp.f==='Cichlidae'?.4:0))*(f.gut>.7?.75:1)}
 const threats=nb.filter(o=>o.pers.aggr>.5&&o.L>f.L*.8&&o.goal==='chase'&&o.target===f.id);if(threats.length)sc.flee=1.4;
 if(sp.tr>=3.6&&nb.some(o=>S.canSwallow(f.L,o.L)))sc.hunt=hunger*(.6+p.aggr*.4);
 const sat=w.o2;if(sat<(sp.air?1.2:3.5))sc.gasp=1.6;if(sp.air&&R()<.002)sc.gasp=.8;
 if(view.poke){const d=Math.hypot(view.poke.x-f.x,view.poke.y-f.y);if(d<W*.35)sc[p.bold>.45?'inspect':'flee2']=.7+Math.abs(p.bold-.45)}
 if(f.dis&&f.dis.sev>.3){sc.rest=Math.max(sc.rest||0,.6+f.dis.sev*.5);sc.flash=(C_flash(f)?.3+f.dis.sev*.4:0)}
 if(f.dis?.id==='swim')sc.tumble=1.6;
 if(f.health<25)sc.rest=Math.max(sc.rest||0,1);
 const courtM=(f.L>=(sp.Lm||6)*.9&&f.cond>.8&&f.stress<40&&T>=sp.tp-3&&T<=sp.t1+1&&light>.1);if(courtM&&f.sex==='m'&&R()<.3){const mate=nb.find(o=>o.sp===f.sp&&o.sex==='f'&&o.L>=(sp.Lm||6)*.9);if(mate)sc.court=.4}
 let best='cruise',bv=-1;for(const k in sc){const v=sc[k]*(.82+R()*.36);if(v>bv){bv=v;best=k}}return best}
const C_flash=f=>['ich','velvet','flukes','lice','marineich','anchor'].includes(f.dis.id);
// Per frame update. dt in real seconds; timeScale only slightly affects animation so high speed stays readable.
AI.update=(f,sp,view,dt)=>{const{h,W,H,cl,fish,food}=view;if(!f._init)AI.init(f,sp,W,H);
 const zone=AI.zoneOf(sp);const lenPx=view.pxLen(f);const T=f.Texp??h.w.T;const tempF=clamp(S.q10(T,sp.tp||20,1.9),.2,1.5);
 const bl=lenPx*(sp.sp?clamp(sp.sp/3,.5,1.3):1);
 if(!isFinite(f.vx)||!isFinite(f.vy)||!isFinite(f.phase)){f.vx=0;f.vy=0;f.phase=0}
 if(f._lastW&&(f._lastW!==W||f._lastH!==H)){f.wx=null}f._lastW=W;f._lastH=H;
 f.gt-=dt;if(f.gt<=0){const prev=f.goal;f.goal=choose(f,sp,view);f.gt=(.7+R()*1.6)*(f.goal==='rest'?2.6:1)*(f.goal==='school'?1.6:1);f.goalChanged=prev!==f.goal;f.target=null;if(f.goal!=='cruise'&&f.goal!=='explore'&&f.goalChanged)f.wx=null}
 let ax=0,ay=0,sp_=Math.max(3.5,(.34+.55*f.pers.active)*tempF*bl);const goal=f.goal;const benth=BOTTOM.test(sp.ge.a);
 const setWay=(x,y)=>{f.wx=x;f.wy=y};
 const needWay=(f.wx==null)||Math.hypot(f.wx-f.x,f.wy-f.y)<Math.max(5,lenPx*.3);
 const inZone=()=>clamp(lerp(zone[0],zone[1],R())*H,4,H-5);
 switch(goal){
  case 'cruise':if(needWay)setWay(8+R()*(W-16),inZone());break;
  case 'explore':if(needWay){const dec=view.decorPts;if(dec.length&&R()<.7){const d=pick(dec);setWay(d.x+(R()-.5)*20,clamp(d.y-5-R()*10,4,H-4))}else setWay(R()*W,inZone())}sp_*=.75;break;
  case 'rest':{if(needWay||f.wy<H*.3){f.restBob=R()<.5?-1:1;const dec=view.decorPts;const n=dec.length?pick(dec):null;setWay(n&&!benth&&R()<.5?n.x:clamp(f.x+(f.x<lenPx+22?1:f.x>W-lenPx-22?-1:R()<.5?-1:1)*(14+R()*24),8,W-8),benth?H-6-R()*3:clamp(H*(sp.nc?.9:(zone[0]+zone[1])/2+.2),6,H-6))}sp_*=.32;break}
  case 'forage':{const mx=f.x+f.dir*lenPx*.42;let best=null,bd=1e9;for(const p of food){if(p.dead||p.y<0)continue;const acc=Sim.acceptance(sp,p.fd,f.L);if(acc<.08)continue;const d=Math.hypot(p.x-mx,p.y-f.y)*(1.2-acc*.4);if(d<bd){bd=d;best=p}}
    if(best&&f.gut<.97){setWay(best.x-f.dir*lenPx*.3,best.y);sp_=Math.max(sp_,7)*(1.7+f.pers.bold*.6);if(Math.hypot(best.x-mx,best.y-f.y)<Math.max(3.5,lenPx*.3)&&(f.biteCd||0)<=0&&view.eat){f.biteCd=.3+R()*.3;f.chomp=.3;view.eat(f,best)}}else{f.gt=0;f.goal='cruise';f.wx=null}break}
  case 'graze':if(needWay){if(benth||R()<.5)setWay(R()*W,H-5-R()*5);else{const pp=view.plantPts;if(pp.length){const q=pick(pp);setWay(q.x+(R()-.5)*6,q.y)}else setWay(R()*W,H-6)}}sp_*=.42;if(R()<.03)f.chomp=.25;break;
  case 'anticipate':{if(needWay){const fx=f.learn.feedX??view.feedX??W/2;setWay(clamp(fx+(R()-.5)*40*f.pers.curious,6,W-6),H*.1+R()*H*.1)}sp_*=1.25;break}
  case 'school':{let cx=0,cy=0,vx=0,vy=0,n=0;for(const q of fish){if(q===f||q.sp!==f.sp||q.x==null)continue;const d=Math.hypot(q.x-f.x,q.y-f.y);if(d>W*.5)continue;cx+=q.x;cy+=q.y;vx+=q.vx||0;vy+=q.vy||0;n++;if(d<lenPx*.9&&d>0.01){ax+=(f.x-q.x)/d*bl*1.3;ay+=(f.y-q.y)/d*bl*1.3}}
    if(n){cx/=n;cy/=n;setWay(cx+vx/n*1.8,clamp(cy+vy/n*1.2,zone[0]*H,zone[1]*H));sp_*=1.08}break}
  case 'hide':{if(needWay){const pts=view.plantPts.concat(view.decorPts);if(pts.length){const q=pick(pts);setWay(q.x+(R()-.5)*7,clamp(q.y+4,4,H-4))}else setWay(f.x<W/2?7:W-7,H-8)}sp_*=f.learn.fear>.4?1.25:.48;break}
  case 'chase':{let t=f.target&&fish.find(o=>o.id===f.target);if(!t){const c=near(fish,f,W*.35).filter(o=>o.L<f.L*1.3&&(o.sp===f.sp||f.pers.aggr>.7));t=c.length?pick(c):null;if(t)f.target=t.id}if(t){setWay(t.x,t.y);sp_*=2.1;if(Math.hypot(t.x-f.x,t.y-f.y)<lenPx*.5){f.chomp=.3;t.scared=.5}}else{f.gt=0;f.wx=null}break}
  case 'hunt':{let t=f.target&&fish.find(o=>o.id===f.target);if(!t){const c=near(fish,f,W*.5).filter(o=>S.canSwallow(f.L,o.L));t=c.length?pick(c):null;if(t)f.target=t.id}if(t){setWay(t.x,t.y);sp_*=(Math.hypot(t.x-f.x,t.y-f.y)<lenPx*2?3.1:.5)}else{f.gt=0;f.wx=null}break}
  case 'flee':{let tx=0,ty=0;const nearb=near(fish,f,W*.3).filter(o=>o.target===f.id);for(const q of nearb){tx+=f.x-q.x;ty+=f.y-q.y}const m=Math.hypot(tx,ty)||1;setWay(clamp(f.x+tx/m*70,6,W-6),clamp(f.y+ty/m*40,6,H-6));sp_*=2.4;break}
  case 'flee2':setWay(clamp(f.x+(f.x<view.poke?.x?-80:80),6,W-6),clamp(f.y+30,6,H-6));sp_*=2.3;break;
  case 'inspect':if(view.poke)setWay(view.poke.x,view.poke.y);else{f.gt=0;f.wx=null}sp_*=1.15;break;
  case 'gasp':if(needWay)setWay(clamp(f.x+(R()-.5)*50,6,W-6),3+R()*2);sp_*=1.15;break;
  case 'flash':if(needWay)setWay(clamp(f.x+(R()-.5)*60,6,W-6),H-5);sp_*=2;f.tilt=(R()-.5)*1.2;break;
  case 'court':{const m=fish.find(o=>o.sp===f.sp&&o.sex==='f'&&Math.hypot(o.x-f.x,o.y-f.y)<W*.28);if(m){setWay(m.x+Math.sin(f.phase*3)*lenPx*.8,m.y-lenPx*.25);sp_*=1.35}else{f.gt=0;f.wx=null}break}
  case 'tumble':f.tilt=Math.sin(f.phase*.8)*1.4;if(needWay)setWay(clamp(f.x+(R()-.5)*30,6,W-6),clamp(f.y+(R()-.3)*20,6,H-6));sp_*=.3;break;
 }
 if(f.scared>0){f.scared-=dt;sp_*=1.9}
 // Fish rarely swim at one steady speed: they kick, glide, and now and then stop briefly to look around.
 if(goal==='cruise'||goal==='explore'||goal==='school'){f.kick=(f.kick||0)-dt;if(f.kick<-(.9+(1-f.pers.active)*2.2)-(f.seed%5)*.1&&R()<dt*2.5)f.kick=.3+R()*.28;if(f.kick>0)sp_*=1.75;else sp_*=clamp(.86+f.kick*.08,.68,.86);
  f.lookT=(f.lookT||0)-dt;if(f.lookT<=0&&goal!=='school'&&R()<dt*.05)f.lookT=.8+R()*.6;if(f.lookT>0&&goal!=='school')sp_*=.2}
 // Waypoints must be somewhere the fish can actually reach. A wall or the gravel used to trap them: the fish pushed against it and looked frozen.
 const floor=H-(view.floorH||0),mar0=Math.max(4,lenPx*.52),topY=Math.max((view.dipPx||0)+lenPx*.3,(h.kind==='pond'&&h.w.ice>.5)?Math.min(H*.6,h.w.ice*.55+2):3,lenPx*.22),botY=Math.max(topY+1,floor-Math.max(2,lenPx*.2));
 if(f.wx!=null){f.wx=clamp(f.wx,mar0,Math.max(mar0,W-mar0));f.wy=clamp(f.wy,topY,botY)}
 // Stuck check: anything that has barely moved for a while gets somewhere new to go. Sleeping fish simply take longer to shift.
 f._sT=(f._sT||0)+dt;if(f._sT>(goal==='rest'?2.5:1.6)){const moved=Math.hypot(f.x-(f._sX??f.x),f.y-(f._sY??f.y));if(moved<Math.max(2,lenPx*.12)&&goal!=='forage'){setWay(clamp(f.x+(f.x<W/3?1:f.x>W*2/3?-1:R()<.5?-1:1)*(25+R()*Math.max(20,W*.3)),mar0,Math.max(mar0,W-mar0)),goal==='rest'?clamp(f.y+(R()-.5)*14,topY,botY):clamp(inZone(),topY,botY));if(goal!=='rest'){f.gt=Math.max(f.gt,1.5);f.goal='cruise'}}f._sT=0;f._sX=f.x;f._sY=f.y}
 if(f.wx==null)setWay(clamp(8+R()*(W-16),mar0,Math.max(mar0,W-mar0)),clamp(inZone(),topY,botY));
 if(f.wx!=null){const dx=f.wx-f.x,dy=f.wy-f.y,d=Math.hypot(dx,dy)||1;const slow=Math.max(goal==='rest'?.55:0,Math.min(1,d/Math.max(6,lenPx*.5)));ax+=dx/d*sp_*slow*3;ay+=dy/d*sp_*slow*3}
 // separation so fish do not stack
 for(const q of fish){if(q===f||q.x==null)continue;const dx=f.x-q.x;if(Math.abs(dx)>lenPx)continue;const dy=f.y-q.y;const d2=dx*dx+dy*dy;if(d2<lenPx*lenPx*.2&&d2>.01){const d=Math.sqrt(d2);ax+=dx/d*bl*.45;ay+=dy/d*bl*.45}}
 // integrate
 f.vx+=(ax-f.vx*2.2)*dt;f.vy+=(ay-f.vy*3.2)*dt;const max=Math.max(sp_*1.2,6);const v=Math.hypot(f.vx,f.vy);if(v>max){f.vx*=max/v;f.vy*=max/v}
 f.x+=f.vx*dt;f.y+=f.vy*dt;const mar=Math.max(4,lenPx*.52);
 if(f.x<mar){f.x=mar;f.vx=Math.abs(f.vx)*.3}if(f.x>W-mar){f.x=W-mar;f.vx=-Math.abs(f.vx)*.3}
 if(f.y<topY){f.y=topY;f.vy=Math.abs(f.vy)*.2}if(f.y>botY){f.y=botY;f.vy=-Math.abs(f.vy)*.2}
 if(Math.abs(f.vx)>1.2){const nd=f.vx<0?-1:1;if(nd!==f.dir&&(f.turnCd||0)<=0){f.dir=nd;f.turnCd=.25}}f.turnCd=(f.turnCd||0)-dt;
 f.tilt=(f.tilt||0)*(1-dt*2)+clamp(f.vy/(Math.abs(f.vx)+6),-.45,.45)*dt*2;
 f.phase+=dt*(1.2+Math.hypot(f.vx,f.vy)/Math.max(bl,1)*5);if(f.chomp>0)f.chomp-=dt;if(f.biteCd>0)f.biteCd-=dt;
 f.learn.fear=Math.max(0,(f.learn.fear||0)-dt*.002*view.timeScale);
};
})(typeof window!=='undefined'?window:globalThis);
