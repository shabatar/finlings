// All sound is synthesised live with Web Audio: no sample files. Ambience follows the real scene: filter, air pump, rain, wind, and for ponds birds by day, crickets on warm nights and frogs in spring.
(function(g){const FL=g.FL;const A=FL.audio={};let ac=null,master=null,amb=null,fx=null,buses={},vol=.5,ambOn=true,muted=false,nextB=0,nextBird=0,nextCricket=0,nextFrog=0,lastSfx={};
const noiseBuf=(sec,brown)=>{const b=ac.createBuffer(1,ac.sampleRate*sec,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.5}else d[i]=w}return b};
function loop(buf,type,freq,q){const s=ac.createBufferSource();s.buffer=buf;s.loop=true;const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q||.7;const v=ac.createGain();v.gain.value=0;s.connect(f);f.connect(v);v.connect(amb);s.start();return{v,f}}
A.init=()=>{if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}const AC=g.AudioContext||g.webkitAudioContext;if(!AC)return;try{ac=new AC()}catch(e){ac=null;return}master=ac.createGain();const comp=ac.createDynamicsCompressor();master.connect(comp);comp.connect(ac.destination);amb=ac.createGain();amb.connect(master);fx=ac.createGain();fx.gain.value=3;fx.connect(master);apply();const white=noiseBuf(2),brown=noiseBuf(4,true);buses={water:loop(brown,'lowpass',520),rain:loop(white,'bandpass',2600,.4),wind:loop(brown,'bandpass',340,.6)};if(ac.state==='suspended')ac.resume().catch(()=>{})};
function apply(){if(!master)return;const on=muted?0:vol;master.gain.setTargetAtTime(on*.9,ac.currentTime,.05);amb.gain.setTargetAtTime(ambOn?.7:0,ac.currentTime,.2)}
A.config=(o)=>{if(o.vol!=null)vol=o.vol;if(o.ambient!=null)ambOn=o.ambient;if(o.muted!=null)muted=o.muted;apply()};A.isMuted=()=>muted;A.running=()=>!!ac&&ac.state==='running';A.ctx=()=>ac;
A.suspend=()=>{if(ac&&ac.state==='running')ac.suspend().catch(()=>{})};A.resume=()=>{if(ac&&ac.state==='suspended')ac.resume().catch(()=>{})};
// One short shaped tone. All one-shots are built from this.
function tone(at,{f0,f1,dur=.1,type='sine',gain=.2,to=null}){const o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,at);if(f1)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),at+dur);v.gain.setValueAtTime(.0001,at);v.gain.exponentialRampToValueAtTime(gain,at+Math.min(.015,dur/3));v.gain.exponentialRampToValueAtTime(.0001,at+dur);o.connect(v);v.connect(to||fx);o.start(at);o.stop(at+dur+.02)}
const bubble=(at,size,to)=>tone(at,{f0:300+900*(1-size),f1:(300+900*(1-size))*2.2,dur:.05+size*.09,gain:.025+size*.05,to});
const SFX={
 plop(n){bubble(n,.9);tone(n+.03,{f0:190,f1:520,dur:.09,gain:.12})},
 tap(n){tone(n,{f0:1700,f1:1100,dur:.05,type:'triangle',gain:.07});tone(n+.05,{f0:1500,f1:1000,dur:.05,type:'triangle',gain:.05})},
 coin(n){tone(n,{f0:988,dur:.07,type:'square',gain:.05});tone(n+.07,{f0:1319,dur:.16,type:'square',gain:.05})},
 splash(n){const s=ac.createBufferSource();s.buffer=noiseBuf(.4);const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(900,n);f.frequency.exponentialRampToValueAtTime(3000,n+.3);const v=ac.createGain();v.gain.setValueAtTime(.2,n);v.gain.exponentialRampToValueAtTime(.001,n+.38);s.connect(f);f.connect(v);v.connect(fx);s.start(n);for(let i=0;i<5;i++)bubble(n+.06+i*.05,Math.random())},
 good(n){[659,784,988].forEach((f,i)=>tone(n+i*.09,{f0:f,dur:.14,type:'triangle',gain:.09}))},
 level(n){[523,659,784,1047,1319].forEach((f,i)=>tone(n+i*.1,{f0:f,dur:.22,type:'square',gain:.05}))},
 warn(n){tone(n,{f0:520,dur:.1,type:'triangle',gain:.1});tone(n+.13,{f0:440,dur:.14,type:'triangle',gain:.1})},
 bad(n){tone(n,{f0:330,f1:260,dur:.22,type:'sawtooth',gain:.07});tone(n+.26,{f0:262,f1:200,dur:.32,type:'sawtooth',gain:.07})}
};
A.sfx=(name,minGap=.12)=>{if(!ac||ac.state!=='running'||muted||!vol)return;const n=ac.currentTime;if(lastSfx[name]&&n-lastSfx[name]<minGap)return;lastSfx[name]=n;try{SFX[name]&&SFX[name](n)}catch(e){}};
// Called a few times a second with what is on screen. Pure mixing: it never touches the game state.
A.scene=(h,cl,season)=>{if(!ac||ac.state!=='running'||!ambOn||muted)return;const n=ac.currentTime,pond=h.kind==='pond',wt=(bus,x)=>bus.v.gain.setTargetAtTime(x,n,.8);const fil=!!(h.eq&&h.eq.filter&&!(h.failures&&h.failures.filter));const air=!!(h.eq&&h.eq.air&&!(h.failures&&h.failures.air));
 wt(buses.water,(fil?.12:.03)+(air?.06:0)+(pond?.05:0));wt(buses.rain,cl.rain?(pond?.05:.012)*Math.min(1,.4+cl.rain):0);wt(buses.wind,pond?.05+.05*Math.abs(Math.sin(n/9)):0);
 const ice=pond&&h.w&&h.w.ice>.5;if(n>nextB&&!ice){nextB=n+(air?.12:fil?.45:2.4)*(.4+Math.random()*1.4);bubble(n,Math.random(),amb)}
 if(!pond)return;const warm=cl.air>10,day=cl.sun>.15,spring=season==='spring'||season==='summer'||!season;
 if(day&&warm&&!cl.rain&&n>nextBird){nextBird=n+2.5+Math.random()*9;const base=2300+Math.random()*2100,cnt=2+Math.floor(Math.random()*5);for(let i=0;i<cnt;i++){const at=n+i*(.11+Math.random()*.05);tone(at,{f0:base*(1+Math.random()*.25),f1:base*(.85+Math.random()*.5),dur:.07+Math.random()*.05,gain:.012,to:amb})}}
 if(!day&&cl.air>15&&n>nextCricket){nextCricket=n+1.1+Math.random()*.9;for(let i=0;i<3;i++)tone(n+i*.055,{f0:4600,dur:.035,gain:.006,to:amb})}
 if(spring&&cl.sun<.35&&cl.air>10&&n>nextFrog){nextFrog=n+4+Math.random()*12;for(let i=0;i<4+Math.random()*4;i++)tone(n+i*.13,{f0:150+Math.random()*30,f1:110,dur:.09,type:'sawtooth',gain:.016,to:amb})}};
})(window);
