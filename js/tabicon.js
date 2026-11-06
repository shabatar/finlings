// The browser tab shows a tiny fish swimming in its bowl, with a red dot when something needs you and the count in the tab title.
(function(g){const FL=g.FL;const I=FL.tabIcon={};let bad=0,all=0,f=0;
const link=()=>{let l=document.querySelector('link[rel="icon"]');if(!l){l=document.createElement('link');l.rel='icon';document.head.append(l)}return l};
const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const P=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};
const FISH=['..........','.111...2..','11111.22..','130111222.','1111112222','11111.22..','.111...2..'];
function draw(){x.clearRect(0,0,32,32);const WARM='#f7d08a';P(3,5,26,24,'#5a3a26');P(2,7,28,20,'#5a3a26');P(4,6,24,22,'#8fdcd6');P(3,8,26,18,'#8fdcd6');P(4,18,24,10,'#57b3c4');P(3,18,26,8,'#57b3c4');P(4,26,24,2,WARM);P(4,24,24,2,WARM);P(4,6,24,2,'#d8f4ee');
 const t=f/48,sweep=Math.sin(t*6.283),px=Math.round(11+sweep*6),dir=Math.cos(t*6.283)>=0,py=Math.round(13+Math.sin(t*6.283*3)*1.5),flap=f%4<2;
 FISH.forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch==='.')return;if(ch==='2'&&flap&&(j===1||j===6))return;P(dir?px+9-i:px+i,py+j,1,1,ch==='1'?'#ff9a3c':ch==='2'?'#ffd060':'#2a1a14')}));
 const b=(f*2)%22;P(dir?7:24,25-b,2,2,'#ffffff');P(dir?10:21,25-((b+11)%22),1,1,'#ffffff');if(all){const on=bad?f%6<4:1;if(on){P(21,0,11,11,bad?'#ff4a3a':'#ffc030');P(25,2,3,5,'#fff');P(25,8,3,2,'#fff')}}}
const push=()=>{f=(f+1)%48;draw();try{link().type='image/png';link().href=c.toDataURL('image/png')}catch(e){}};
I.count=(b,a)=>{if(b===bad&&a===all)return;bad=b;all=a;document.title=(a?'('+a+') ':'')+'Finlings'};
if(g.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches){push()}else{push();setInterval(push,160)}
})(window);
