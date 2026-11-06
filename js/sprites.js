// Procedural pixel-art fish. A gene (archetype, palette, patterns) becomes a few animation frames at any pixel length.
(function(g){const FL=g.FL,{clamp,hash,rng}=FL;
const hex=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t|0,a[1]+(b[1]-a[1])*t|0,a[2]+(b[2]-a[2])*t|0];
const dark=(c,t=.45)=>mix(c,[18,20,38],t);const light=(c,t=.3)=>mix(c,[255,250,235],t);
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
// d depth/length, p peak x, n head roundness (<1 blunt), t tail taper, ped peduncle, b belly share, mr mouth radius,
// tail [type, length, height], dorsal [start,end,height,style], anal [start,end,height], v ventral [x,len], pc pectoral len, ad adipose, eye [x,y(-1 top..1 bottom),scale]
const D=(o)=>Object.assign({d:.3,p:.36,n:.7,t:1.1,ped:.2,b:.5,mr:.18,tail:['fork',.22,1.05],dorsal:[.36,.6,.32,'round'],anal:[.62,.78,.24],v:[.46,.14],pc:.15,eye:[.14,-.25,1],wave:1},o);
const A={
 minnow:D({d:.26,dorsal:[.42,.58,.3,'tri'],anal:[.62,.76,.26]}),
 carp:D({d:.36,p:.38,n:.6,dorsal:[.36,.72,.24,'long'],anal:[.68,.78,.24],tail:['fork',.2,1],mr:.22}),
 goldfish:D({d:.56,p:.34,n:.5,t:.9,b:.58,dorsal:[.3,.68,.34,'long'],anal:[.66,.78,.3],tail:['veil',.42,1.2],v:[.42,.22],pc:.2,eye:[.13,-.22,1.25],mr:.25}),
 tetra:D({d:.38,p:.34,n:.65,dorsal:[.42,.54,.42,'tri'],anal:[.58,.82,.26],ad:.82,eye:[.14,-.18,1.35]}),
 rasbora:D({d:.34,dorsal:[.44,.56,.36,'tri'],anal:[.62,.74,.26],eye:[.14,-.2,1.25]}),
 pencil:D({d:.17,p:.4,dorsal:[.5,.6,.5,'tri'],anal:[.68,.8,.5],tail:['round',.16,1.2],eye:[.1,-.2,1.2]}),
 barb:D({d:.46,p:.38,n:.6,dorsal:[.38,.54,.4,'tri'],anal:[.66,.78,.22],eye:[.15,-.2,1.25]}),
 danio:D({d:.24,p:.38,dorsal:[.52,.64,.3,'tri'],anal:[.58,.78,.32],eye:[.13,-.2,1.3]}),
 hatchet:D({d:.6,p:.3,n:.8,b:.82,dorsal:[.62,.72,.2,'tri'],anal:[.5,.85,.14],pc:.3,ad:.82,eye:[.15,-.35,1.3]}),
 guppy:D({d:.27,p:.32,b:.6,dorsal:[.5,.62,.28,'round'],anal:[.62,.72,.2],tail:['fan',.45,1.8],eye:[.13,-.25,1.35],t:.95}),
 molly:D({d:.34,p:.34,b:.58,dorsal:[.3,.72,.62,'sail'],anal:[.62,.72,.2],tail:['round',.26,1.25],eye:[.13,-.25,1.25]}),
 platy:D({d:.44,p:.36,b:.58,dorsal:[.42,.62,.34,'round'],anal:[.62,.72,.2],tail:['trunc',.2,1.1],eye:[.14,-.22,1.35]}),
 sword:D({d:.3,p:.34,b:.56,dorsal:[.42,.62,.3,'round'],anal:[.62,.72,.2],tail:['sword',.5,1.1],eye:[.12,-.25,1.25]}),
 killi:D({d:.27,p:.36,dorsal:[.56,.78,.3,'round'],anal:[.58,.78,.3],tail:['round',.2,1.2],eye:[.11,-.3,1.3],mr:.26}),
 rainbow:D({d:.42,p:.42,n:.9,b:.52,dorsal:[.38,.78,.24,'long'],anal:[.48,.84,.26],eye:[.15,-.15,1.3]}),
 betta:D({d:.3,p:.36,b:.55,dorsal:[.42,.72,.8,'veil'],anal:[.42,.82,.95],tail:['veil',.7,2.3],v:[.34,.5],pc:.14,eye:[.13,-.22,1.3],mr:.26}),
 gourami:D({d:.5,p:.38,n:.65,b:.55,dorsal:[.5,.78,.3,'round'],anal:[.35,.84,.3],v:[.3,.85],tail:['fork',.2,.95],eye:[.14,-.2,1.25]}),
 angelfish:D({d:.72,p:.38,n:.9,t:.8,dorsal:[.3,.76,.95,'sweep'],anal:[.32,.78,1,'sweep'],v:[.32,.8],tail:['trunc',.2,1.1],eye:[.15,-.08,1.35],ped:.16}),
 discus:D({d:.9,p:.44,n:.5,t:.5,dorsal:[.2,.88,.14,'long'],anal:[.3,.88,.14],tail:['trunc',.1,.32],ped:.14,eye:[.13,-.12,1.45],pc:.1,v:[.3,.12],mr:.17}),
 discus_silver:D({d:.82,p:.42,n:.65,t:.6,dorsal:[.3,.85,.3,'sweep'],anal:[.4,.85,.3,'sweep'],tail:['trunc',.14,.5],eye:[.14,-.15,1.4]}),
 cichlid:D({d:.42,p:.36,n:.55,dorsal:[.26,.78,.3,'spike'],anal:[.64,.82,.32],tail:['round',.2,1.05],eye:[.15,-.24,1.25],mr:.26}),
 ram:D({d:.48,p:.38,n:.55,dorsal:[.26,.76,.42,'spike'],anal:[.62,.84,.34],tail:['trunc',.18,1.05],eye:[.16,-.2,1.5]}),
 oscar:D({d:.5,p:.38,n:.5,dorsal:[.26,.8,.24,'spike'],anal:[.68,.84,.22],tail:['round',.2,.8],mr:.3,eye:[.16,-.25,1.1]}),
 perch:D({d:.34,p:.36,n:.7,dorsal:[.26,.76,.38,'twin'],anal:[.68,.78,.26],tail:['fork',.18,1],eye:[.15,-.3,1.25],mr:.28}),
 zander:D({d:.24,p:.36,n:.85,dorsal:[.3,.8,.38,'twin'],anal:[.68,.8,.26],tail:['fork',.17,1.1],eye:[.15,-.3,1.1],mr:.3}),
 bass:D({d:.34,p:.36,n:.8,dorsal:[.3,.78,.3,'twin'],anal:[.68,.8,.26],tail:['trunc',.17,1],eye:[.15,-.3,1.05],mr:.34}),
 sunfish:D({d:.54,p:.38,n:.6,dorsal:[.32,.8,.3,'spike'],anal:[.62,.82,.28],tail:['fork',.14,.8],eye:[.17,-.2,1.2]}),
 grouper:D({d:.36,p:.36,n:.75,dorsal:[.26,.84,.22,'spike'],anal:[.72,.84,.22],tail:['round',.16,.9],mr:.42,eye:[.16,-.4,1],b:.54}),
 grayling:D({d:.25,p:.36,n:.9,dorsal:[.3,.68,.72,'sail'],anal:[.72,.82,.22],ad:.82,tail:['fork',.18,1.05]}),
 trout:D({d:.25,p:.4,n:.8,dorsal:[.42,.56,.32,'tri'],anal:[.68,.8,.24],ad:.8,tail:['trunc',.15,1],mr:.3,eye:[.12,-.3,1.05]}),
 salmon:D({d:.25,p:.4,n:.95,dorsal:[.42,.56,.3,'tri'],anal:[.7,.8,.22],ad:.82,tail:['fork',.17,1.05],mr:.26,eye:[.11,-.25,1]}),
 pike:D({d:.15,p:.55,n:1.35,t:.7,ped:.5,dorsal:[.72,.85,.65,'round'],anal:[.74,.86,.6],tail:['fork',.13,1.5],v:[.6,.3],pc:.25,mr:.3,eye:[.13,-.45,1.2]}),
 gar:D({d:.12,p:.55,n:1.8,t:.55,ped:.5,dorsal:[.78,.88,.65,'round'],anal:[.78,.88,.65],tail:['round',.1,1.8],mr:.12,eye:[.2,-.4,1.3],v:[.55,.3]}),
 sturgeon:D({d:.17,p:.34,n:1.2,t:.8,ped:.22,dorsal:[.72,.82,.6,'tri'],anal:[.76,.84,.4],tail:['hetero',.22,1.5],b:.42,mr:.1,eye:[.17,-.45,.9],pc:.25,v:[.62,.18],scutes:1,barbels:4,m:'sub'}),
 catfish:D({d:.2,p:.26,n:.45,t:.75,ped:.25,b:.5,dorsal:[.25,.33,.5,'tri'],anal:[.45,.92,.22],tail:['round',.12,1.2],pc:.2,mr:.5,eye:[.09,-.45,1],barbels:4,noScale:1}),
 pleco:D({d:.24,p:.3,n:.45,t:.75,b:.3,ped:.25,dorsal:[.3,.54,.85,'sail'],anal:[.72,.8,.15],ad:.86,tail:['fork',.18,1.5],pc:.3,v:[.46,.3],eye:[.14,-.5,1.05],m:'sub',mr:.3}),
 cory:D({d:.4,p:.33,n:.55,b:.36,dorsal:[.34,.48,.65,'tri'],anal:[.7,.8,.2],ad:.84,tail:['fork',.18,1],pc:.2,v:[.5,.2],eye:[.15,-.35,1.5],barbels:2,m:'sub'}),
 loach:D({d:.2,p:.4,n:.75,t:.75,ped:.45,b:.42,dorsal:[.5,.62,.36,'round'],anal:[.74,.84,.26],tail:['fork',.13,1.2],v:[.56,.15],pc:.14,eye:[.12,-.25,1.2],barbels:3,m:'sub',mr:.2,noScale:1}),
 eel:D({d:.08,p:.3,n:.9,t:.3,ped:.65,dorsal:[.32,1,.35,'long'],anal:[.45,1,.35],tail:['none',0,0],v:null,pc:.05,eye:[.07,-.3,1.3],wave:3,mr:.5,noScale:1}),
 eel_fin:D({d:.1,p:.35,n:1,t:.4,ped:.5,dorsal:[.3,1,.3,'spike'],anal:[.65,1,.3],tail:['round',.05,.9],v:null,pc:.08,eye:[.1,-.3,1.25],wave:2.5,noScale:1}),
 lamprey:D({d:.07,p:.4,n:.7,t:.4,ped:.6,dorsal:[.65,1,.4,'long'],anal:[.9,1,.25],tail:['none',0,0],v:null,pc:0,eye:[.1,-.3,.9],wave:3,noScale:1,mr:.8}),
 knife:D({d:.28,p:.25,n:.6,t:.7,ped:.05,dorsal:[.42,.5,.14,'tri'],anal:[.26,1,.4],tail:['none',.04,.3],v:null,pc:.12,eye:[.12,-.25,1.15],wave:1.5,noScale:1}),
 arowana:D({d:.25,p:.45,n:1,t:.6,ped:.55,dorsal:[.62,.9,.3,'long'],anal:[.55,.9,.34],tail:['round',.14,1.05],b:.55,v:[.4,.22],mr:.5,eye:[.11,-.4,1.3],barbels:2,m:'sup'}),
 cod:D({d:.25,p:.32,n:.65,t:.85,dorsal:[.3,.86,.2,'triple'],anal:[.5,.84,.2,'double'],tail:['trunc',.13,.95],v:[.2,.18],mr:.34,eye:[.13,-.3,1.15],barbels:1}),
 herring:D({d:.22,p:.4,n:.85,dorsal:[.44,.56,.28,'tri'],anal:[.74,.86,.14],tail:['fork',.2,1.2],mr:.2,eye:[.12,-.15,1.35]}),
 mullet:D({d:.25,p:.38,n:.6,dorsal:[.4,.72,.26,'twin'],anal:[.7,.8,.2],tail:['fork',.15,1],mr:.2,eye:[.11,-.2,1.2]}),
 tuna:D({d:.3,p:.38,n:.95,t:1.2,ped:.05,dorsal:[.34,.68,.34,'twin'],anal:[.66,.74,.3],tail:['lunate',.16,1.6],mr:.2,eye:[.12,-.2,1.15],noScale:1,finlets:1}),
 mackerel:D({d:.2,p:.38,n:.95,t:1.1,ped:.08,dorsal:[.34,.68,.28,'twin'],anal:[.66,.74,.22],tail:['lunate',.15,1.35],mr:.22,eye:[.12,-.2,1.2],noScale:1,finlets:1}),
 jack:D({d:.38,p:.38,n:.85,ped:.08,dorsal:[.4,.82,.28,'twin'],anal:[.54,.84,.24],tail:['lunate',.17,1.3],eye:[.14,-.2,1.2]}),
 bream:D({d:.48,p:.4,n:.75,t:.95,dorsal:[.4,.56,.3,'tri'],anal:[.54,.84,.2],tail:['fork',.2,.9],mr:.16,eye:[.15,-.22,1.15]}),
 flat:D({d:.3,p:.5,n:.8,t:.7,ped:.1,dorsal:[.04,.96,.12,'long'],anal:[.1,.96,.12],tail:['round',.1,.5],v:null,pc:.05,eye:[.16,-.35,1.1],twoEyes:1,noScale:1}),
 flat_angler:D({d:.42,p:.3,n:.35,t:.6,ped:.2,b:.3,dorsal:[.5,.7,.3,'round'],anal:[.75,.85,.2],tail:['trunc',.13,.7],mr:.8,eye:[.13,-.5,1.2],noScale:1,lure:1}),
 ray:D({ray:1,d:.72,eye:[.2,-.4,1.1],tail:['none',0,0]}),
 shark:D({d:.2,p:.36,n:1.1,t:1,ped:.13,dorsal:[.36,.5,.65,'fin'],anal:[.72,.78,.2],tail:['hetero',.24,1.8],v:[.6,.16],pc:.3,mr:.3,m:'sub',eye:[.13,-.2,1.2],noScale:1,gills:1}),
 shark_mini:D({d:.26,p:.36,n:.7,dorsal:[.34,.52,.62,'fin'],anal:[.68,.78,.24],tail:['fork',.22,1.1],mr:.2,m:'sub',eye:[.13,-.2,1.25]}),
 piranha:D({d:.56,p:.36,n:.5,t:.8,b:.55,dorsal:[.42,.58,.3,'tri'],anal:[.62,.84,.24],ad:.84,tail:['trunc',.15,.7],mr:.42,eye:[.14,-.25,1.2],m:'sup'}),
 snakehead:D({d:.2,p:.3,n:.55,t:.5,ped:.55,dorsal:[.3,.92,.22,'long'],anal:[.58,.92,.22],tail:['round',.13,1.1],mr:.5,eye:[.11,-.35,1.15]}),
 damsel:D({d:.5,p:.38,n:.65,dorsal:[.3,.84,.3,'spike'],anal:[.64,.84,.3],tail:['fork',.18,.9],eye:[.16,-.2,1.5]}),
 clown:D({d:.46,p:.38,n:.5,t:.85,dorsal:[.3,.84,.3,'twin'],anal:[.66,.84,.3],tail:['round',.17,.9],pc:.2,eye:[.16,-.2,1.6],mr:.3}),
 tang:D({d:.66,p:.42,n:.65,t:.6,dorsal:[.2,.88,.2,'long'],anal:[.42,.88,.2],tail:['lunate',.16,.7],pc:.16,eye:[.17,-.25,1.35],mr:.14,noScale:1,ped:.14}),
 butterfly:D({d:.72,p:.44,n:1.05,t:.65,dorsal:[.3,.86,.2,'spike'],anal:[.5,.86,.2],tail:['trunc',.12,.5],pc:.14,eye:[.2,-.08,1.35],mr:.1,ped:.16}),
 marine_angel:D({d:.68,p:.42,n:.7,t:.62,dorsal:[.3,.88,.3,'sweep'],anal:[.45,.88,.3,'sweep'],tail:['round',.14,.65],eye:[.17,-.2,1.3],ped:.16,mr:.15}),
 wrasse:D({d:.28,p:.38,n:.75,dorsal:[.28,.84,.16,'long'],anal:[.68,.84,.16],tail:['trunc',.14,.95],mr:.2,eye:[.13,-.25,1.3],noScale:1}),
 puffer:D({d:.62,p:.42,n:.5,t:.9,b:.62,ped:.16,dorsal:[.72,.82,.32,'round'],anal:[.74,.84,.26],tail:['round',.12,.5],v:null,pc:.18,mr:.2,eye:[.17,-.42,1.7],noScale:1}),
 goby:D({d:.2,p:.26,n:.5,t:.7,ped:.32,b:.42,dorsal:[.32,.48,.36,'twin'],anal:[.68,.86,.22],tail:['round',.15,1],pc:.22,v:[.27,.14],mr:.42,eye:[.13,-.55,1.25],noScale:1}),
 lion:D({d:.36,p:.36,n:.65,dorsal:[.26,.78,1.1,'spike'],anal:[.68,.8,.3],tail:['round',.17,1],pc:.55,v:[.34,.32],eye:[.15,-.3,1.2],mr:.3}),
 stickle:D({d:.27,p:.4,n:.85,ped:.1,dorsal:[.34,.74,.26,'spines'],anal:[.68,.8,.22],tail:['trunc',.13,.8],v:[.44,.18],eye:[.15,-.2,1.5],noScale:1}),
 seahorse:D({horse:1}),
};
FL.ARCHETYPES=Object.keys(A);
const noise=(x,y,s)=>{const f=(i,j)=>{const h=hash(i+'|'+j+'|'+s);return (h%1000)/1000};const xi=Math.floor(x),yi=Math.floor(y),u=x-xi,v=y-yi,a=f(xi,yi),b=f(xi+1,yi),c=f(xi,yi+1),d=f(xi+1,yi+1);const U=u*u*(3-2*u),V=v*v*(3-2*v);return (a*(1-U)+b*U)*(1-V)+(c*(1-U)+d*U)*V};
const scatter=(px,py,cell,seed,rate)=>{const cx=Math.floor(px/cell),cy=Math.floor(py/cell);const h=hash(cx+','+cy+','+seed);if((h%100)/100>rate)return false;const ox=(h>>>8)%cell,oy=(h>>>16)%cell;return (px%cell+cell)%cell===ox&&(py%cell+cell)%cell===oy};
function patternColor(gene,c,x,v,px,py,pal,seed,cell){
 for(const tok of gene.t||[]){const [k,arg]=tok.split(':');const n=+arg||0;
  switch(k){
  case 'bars':{const bc=(gene.t.includes('black_bars')?[28,26,34]:gene.t.includes('white_bars')?[244,244,236]:gene.t.includes('orange_bars')?[226,122,32]:dark(c,.55));const ph=(x-.1)/.82*n;const fr=ph-Math.floor(ph);const w=.42;if(x>.1&&x<.92&&fr<w)c=bc;break}
  case 'stripes_h':{const sc=gene.t.includes('yellow_stripes')?[232,208,64]:dark(pal[0],.25);const fr=(v+1)*2.6;if(fr-Math.floor(fr)<.42)c=sc;break}
  case 'stripe_dark':if(Math.abs(v)<.17&&x>.1)c=dark(c,.72);break;
  case 'stripe_gold':if(Math.abs(v+.05)<.14&&x>.12)c=[232,204,88];break;
  case 'stripe_pink':if(Math.abs(v)<.2&&x>.08)c=mix(c,[224,92,112],.65);break;
  case 'neon':if(v>-.25&&v<.14&&x>.12)c=pal[1];else if(v>=.14&&x>.1)c=pal[4]||[224,58,48];else if(v<=-.25)c=pal[0];break;
  case 'neon_half':if(v>-.25&&v<.12&&x>.12)c=pal[1];else if(v>=.12&&x>.55)c=pal[4]||[224,58,48];else if(v<=-.25)c=pal[0];else if(v>=.12)c=[236,236,226];break;
  case 'spots':if(scatter(px,py,3,seed,.55))c=dark(c,.65);break;
  case 'spots_fine':if(v<.5&&scatter(px,py,2,seed,.45))c=dark(c,.45);break;
  case 'spots_pale':if(scatter(px,py,3,seed,.65))c=light(c,.6);break;
  case 'spots_red':if(Math.abs(v)<.4&&scatter(px,py,4,seed+7,.5))c=[214,62,44];break;
  case 'spots_sparse':if(v<.1&&scatter(px,py,4,seed,.35))c=dark(c,.7);break;
  case 'spots_orange':if(scatter(px,py,4,seed,.6))c=[214,104,44];break;
  case 'spots_row':if(Math.abs(v)<.14&&scatter(px,0,3,seed,.9))c=dark(c,.6);break;
  case 'speckle_blue':if(v>-.4&&scatter(px,py,2,seed,.3))c=[72,152,214];break;
  case 'blotch_mid':if(Math.hypot((x-.5)*3,v*1.2)<.42)c=[28,26,34];break;
  case 'blotch_tail':if(Math.hypot((x-.88)*5,v*1.2)<.8)c=[28,26,34];break;
  case 'black_spot':if(Math.hypot((x-.4)*5,(v+.1)*1.4)<.55)c=[20,20,28];break;
  case 'opercle_spot':if(Math.hypot((x-.26)*7,(v+.1)*1.6)<.6)c=[24,24,34];break;
  case 'two_spots':if(Math.hypot((x-.5)*7,v*1.5)<.5||Math.hypot((x-.9)*7,v*1.5)<.6)c=[24,24,34];break;
  case 'ocellus_tail':{const r=Math.hypot((x-.92)*8,v*1.3);if(r<.45)c=[24,24,30];else if(r<.85)c=[234,120,40];break}
  case 'wedge':if(x>.42&&x<.92&&Math.abs(v)<(.92-x)*1.6)c=[28,24,34];break;
  case 'headlight':if(x<.22&&v<0)c=[232,70,48];else if(x>.8&&Math.abs(v)<.5)c=[232,70,48];break;
  case 'rear_dark':if(x>.56)c=dark(c,.6);break;
  case 'bar_center':if(x>.34&&x<.6)c=pal[4]||pal[3];break;
  case 'koi':{const nn=noise(px/4.6,py/4.6,seed);if(nn>.62)c=mix([222,58,24],[238,96,28],(seed%5)/4);else if(nn<.24&&seed%3==0)c=[30,30,38];break}
  case 'blotches_orange':if(noise(px/4,py/4,seed)>.6)c=[222,110,40];break;
  case 'blotches_dark':if(noise(px/3.4,py/3.4,seed)>.62)c=dark(c,.6);break;
  case 'marble':if(noise(px/3,py/3,seed)>.56)c=dark(c,.42);break;
  case 'tiger':if(v<.05&&(x*22+Math.sin(v*7)*2.6)%3<1.3)c=[24,44,54];break;
  case 'wavy':if(Math.sin(py*1.5+Math.sin(px*.6)*2)>.45)c=mix(c,[70,170,190],.7);break;
  case 'clown':{const b=[[.17,.28],[.46,.6],[.84,.95]];for(const [s,e] of b)if(x>s&&x<e)c=[246,246,240];for(const [s,e] of b)if((x>s-.024&&x<=s)||(x>=e&&x<e+.024))c=[26,24,30];break}
  case 'hepatus':{if(x>.84)c=[232,208,32];else{const bx=x-.4;if(v<-.05&&v>-.7&&x>.16&&x<.82&&!(x>.45&&x<.72&&v>-.5&&v<-.22))c=[20,24,50];if(v>=-.06&&v<.2&&x>.5)c=[20,24,50]}break}
  case 'stripes_belly':if(v>.05&&((v*10)|0)%2===0)c=dark(c,.45);break;
  }}
 return c}
// Paints an eye. gx,gy shift the pupil, so a fish can look at things.
function paintEye(put,ex,ey,er,iris,gx,gy){
 if(er<1.2){put(ex,ey,[22,20,34]);put(ex+1,ey,[22,20,34]);put(ex,ey+1,[22,20,34]);put(ex+1,ey+1,[22,20,34]);put(ex,ey,[255,255,255]);return}
 if(er<1.9){for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)put(ex+x,ey+y,x&&y?null:[22,20,34]);put(ex-1,ey-1,[255,255,255]);return}
 const R=Math.ceil(er),pr=Math.max(1.5,er*.68);for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const r=Math.hypot(x,y);if(r>er+(er<2.6?.45:.2))continue;const pu=Math.hypot(x-gx,y-gy);put(ex+x,ey+y,pu<=pr+.3?[20,18,32]:r>er-.55&&er>=3?mix(iris,[30,26,36],.55):iris)}
 const hr=Math.max(0,Math.round(er*.32));put(ex-hr+gx,ey-hr+gy,[255,255,255]);if(er>=4.2)put(ex+hr+gx,ey+hr+gy,[92,100,128])}
function buildGrid(gene,len,o={}){
 const arch=A[gene.a]||A.bass;const seed=(o.seed??1)>>>0;
 // Real fish wash out when asleep or unwell, so the pale version only fades the pigment and keeps the pattern.
 const pal=gene.p.map(hex).map(c=>o.pale?mix(c,[206,208,198],.4):c);
 const juv=clamp(o.juv||0,0,1);
 const a=Object.assign({},arch);a.n*=1-juv*.2;
 if(gene.c&&!['veil','fan','sword','none'].includes(a.tail[0]))a.tail=[({fork:'fork',trunc:'trunc',point:'point',hetero:'hetero'})[gene.c]||a.tail[0],a.tail[1],a.tail[2]];
 if(a.horse)return drawSeahorse(gene,len,pal,seed);
 if(a.ray)return drawRay(gene,len,pal,seed);
 const depth=a.d*(1+juv*.15);const bw=Math.max(8,Math.round(len/(1+a.tail[1])));const tailW=Math.round(a.tail[1]*bw);
 const bh=Math.max(3,depth*bw);const maxFin=Math.max(a.dorsal?a.dorsal[2]:0,a.anal?a.anal[2]:0,(a.tail[2]||0)/2,a.v?a.v[1]*.9:0);
 const padTop=Math.ceil(bh*(1-a.b)*0+(a.dorsal?a.dorsal[2]*bh:0))+3;const padBot=Math.ceil(Math.max(a.anal?a.anal[2]*bh:0,a.v?a.v[1]*bw*.8:0))+3;
 const tailHalf=(a.tail[2]||0)*bh*.56;const W=bw+tailW+5;const upper=bh*(1-a.b),lower=bh*a.b;
 const H=Math.ceil(Math.max(upper+padTop,tailHalf+2)+Math.max(lower+padBot,tailHalf+2))+2;const cy=Math.ceil(Math.max(upper+padTop,tailHalf+2))+1;const ox=2;
 const G=Array.from({length:H},()=>new Array(W).fill(null));
 const profile=x=>{x=clamp(x,0,1);if(x<a.p){const u=x/a.p;return a.mr+(1-a.mr)*Math.pow(Math.sin(u*Math.PI/2),a.n)}const u=(x-a.p)/(1-a.p);return a.ped+(1-a.ped)*Math.pow(Math.cos(u*Math.PI/2),a.t)};
 const up=x=>upper*profile(x),dn=x=>lower*profile(x);
 const put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(y>=0&&y<H&&x>=0&&x<W)G[y][x]=c};
 const finBase=pal[3],finDk=dark(finBase,.3),finLt=light(finBase,.32);
 const paleFin=Math.min(finBase[0],finBase[1],finBase[2])>=200;
 // Fins are thin membranes held up by rays: they grow out of the body colour and turn see-through towards the tip.
 const memb=(c,t,ray)=>paleFin?c:[c[0],c[1],c[2],Math.round((ray?250:240)-t*(ray?36:58))];
 const finRoot=mix(finBase,pal[1],.45);
 const finPx=(x,y,t,ray)=>{let c=(t>.82)?finLt:(ray?finDk:(t<.22&&!paleFin?finRoot:finBase));if((gene.t||[]).includes('fin_white_edge')&&t>.82)return[244,244,240];return memb(c,t,ray)};
 // ---- median fins behind the body
 const fin=(spec,dir)=>{if(!spec)return;const [s,e,hr,style='round']=spec;const fh=hr*bh;for(let x=s;x<=e;x+=1/bw){const u=(x-s)/Math.max(e-s,.01);let h;
   switch(style){case 'tri':h=fh*(u<.3?u/.3:1-(u-.3)/.7*.75);break;case 'sail':h=fh*Math.pow(Math.sin(Math.min(1,u*1.05+.1)*Math.PI),.5);break;case 'veil':h=fh*(.55+.65*u);break;case 'sweep':h=fh*(u<.55?Math.pow(u/.55,1.3):1-(u-.55)*.7);break;
    case 'twin':h=fh*(u<.48?Math.sin(u/.48*Math.PI)*.95+.04:u<.56?.12:Math.sin((u-.5)/.5*Math.PI)*.85+.08);break;case 'triple':{const k=(u*3)%1;h=fh*(Math.sin(k*Math.PI)*.95+.04);break}case 'double':{const k=(u*2)%1;h=fh*(Math.sin(k*Math.PI)*.95+.04);break}
    case 'fin':h=fh*(u<.6?u/.6:(1-u)/.4);break;case 'spike':h=fh*(.55+.45*Math.sin(u*Math.PI))*(Math.round(x*bw)%2?1:.72);break;case 'spines':h=(Math.round(x*bw)%5===0)?fh*1.2:fh*.1;break;case 'long':h=fh*(.55+.45*Math.sin(u*Math.PI));break;default:h=fh*Math.sin(u*Math.PI)**.6}
   const px=ox+x*bw;const base=dir<0?cy-up(x):cy+dn(x);for(let t=0;t<h;t++){const ray=Math.round(px+t*.6)%3===0;put(px,base+dir*(t+1),finPx(px,0,t/Math.max(h,1),ray))}}};
 fin(a.dorsal,-1);fin(a.anal,1);
 if(a.ad)for(let t=0;t<Math.max(1,bh*.12);t++)put(ox+a.ad*bw,cy-up(a.ad)-t-1,finBase);
 if(a.finlets)for(let x=.72;x<.97;x+=.05){put(ox+x*bw,cy-up(x)-1,pal[4]);put(ox+x*bw,cy+dn(x)+1,pal[4])}
 // ---- caudal fin
 const tc=(gene.t||[]).includes('tail_color')||(gene.t||[]).includes('tail_red')?(gene.t.includes('tail_red')?[226,52,38]:pal[3]):finBase;const tcL=light(tc,.32),tcD=dark(tc,.28);
 // Pale fins are clear membranes on real fish, so they let the water show through and get no hard outline.
 const glass=paleFin?new Set([finBase,finDk,finLt,tcL,tcD].map(c=>c.join())):null;
 const ty=a.tail[0],tH=tailHalf,tailX=ox+bw-1;const pedH=Math.max(1,a.ped*bh*.5);
 for(let i=0;i<=tailW;i++){const u=tailW?i/tailW:0;let hu=0,hd=0,gap=0;
  switch(ty){case 'fork':hu=hd=pedH+(tH-pedH)*Math.pow(u,.8);gap=tH*Math.pow(u,1.5)*.78;break;case 'lunate':hu=hd=pedH*.6+(tH)*Math.pow(u,.9);gap=tH*Math.pow(u,1.1)*.9;break;
   case 'trunc':hu=hd=pedH+(tH-pedH)*Math.pow(u,.75);break;case 'round':hu=hd=pedH+(tH-pedH)*Math.sin(Math.min(1,u*1.15)*Math.PI/2)*(u>.75?Math.cos((u-.75)/.25*Math.PI/2)**.6:1);break;
   case 'point':hu=hd=tH*Math.sin(u*Math.PI)**.8*.8+pedH*(1-u);break;case 'hetero':hu=pedH+tH*1.1*u;hd=Math.max(0,pedH+(tH*.55)*Math.sin(u*Math.PI)-u*pedH);gap=u>.45?tH*.2*(u-.45):0;break;
   case 'veil':hu=pedH+(tH*.95)*Math.pow(u,.6);hd=pedH+tH*Math.pow(u,.55);if(u>.85){const r=(u-.85)/.15;hu*=1-r*.35;hd*=1-r*.25}break;
   case 'fan':hu=hd=pedH+tH*Math.pow(u,.7);if(u>.92){hu*=.86;hd*=.86}break;
   case 'sword':hu=pedH+tH*.6*Math.pow(Math.min(u*2.4,1),.8)*(u>.45?Math.max(0,1-(u-.42)*4):1);hd=pedH+tH*.7*Math.pow(Math.min(u*2.4,1),.8)*(u>.45?.25:1);break;
   default:hu=hd=0}
  for(let y=-Math.round(hu);y<=Math.round(hd);y++){if(gap&&Math.abs(y)<gap)continue;const ed=y/Math.max(y<0?hu:hd,1);const nr=Math.max(2,Math.round(Math.max(hu,hd)/1.7));const rr=(ed+1)*nr;const ray=tH>=3&&rr-Math.floor(rr)<.34&&u>.12;let c=ray?tcD:tc;if(u<.2&&!paleFin)c=mix(tc,pal[1],.45);if(u>.82)c=tcL;if(ty==='sword'&&y>hd-2&&u>.42)c=[34,30,36];else c=memb(c,u,ray);put(tailX+i,cy+y,c)}
  if(ty==='sword'&&u>.3)put(tailX+i,cy+Math.round(hd),(gene.t||[]).length?[34,30,36]:[30,30,36]);
 }
 // ---- ventral fin behind body
 if(a.v){const vx=ox+a.v[0]*bw,vl=a.v[1]*bw;for(let t=0;t<vl;t++){const x=vx+t*.55;const yb=cy+dn(a.v[0]+t*.55/bw);const w=Math.max(1,(a.v[1]>.4?1:2)-(t>vl*.6?1:0));for(let k=0;k<w;k++)put(x+k,yb+t*.75+.5,t>vl*.7?finLt:finBase)}}
 // ---- body
 const scaled=!a.noScale&&bw>=20;
 for(let i=0;i<bw;i++){const x=(i+.5)/bw;const u=up(x),d=dn(x);for(let y=-Math.round(u);y<=Math.round(d);y++){if(y<-u-.3||y>d+.3)continue;const v=y<0?y/Math.max(u,.6):y/Math.max(d,.6);
   const bay=BAYER[(cy+y)&3][(ox+i)&3]/16;let c;
   const tb=v+bay*.22-.11;
   if(tb<-.3)c=pal[0];else if(tb<.42)c=pal[1];else c=pal[2];
   c=patternColor(gene,c,x,v,ox+i,cy+y,pal,seed);
   if(scaled&&v>-.7&&v<.5&&x>.22&&((i+(y&1)*2)%4===0)&&((y+64)%2===0))c=dark(c,.1);
   if(v<-.45&&v>-.72&&x>.14&&x<.7&&(gene.t||[]).length<2)c=light(c,.1);
   if(bw>=12){const ck=Math.hypot((x-a.eye[0]-.055)*bw/Math.max(bh*.42,2),(v-.32)*1.5);if(ck<.62&&bay<.7)c=mix(c,[255,132,112],.2); // the warm flush that real gills show through the skin
    if(v>-.52&&v<-.16&&x>.2&&x<.74&&bay<.56)c=light(c,.15);if(v>.56&&x>.14&&x<.62)c=light(c,.1);if(v<-.84)c=dark(c,.12);if(bw>=30&&x>.26&&x<.9&&Math.abs(v+.16-x*.12)<.05&&i%2===0)c=dark(c,.14)}
   if(a.scutes&&(Math.abs(v+.55)<.1||Math.abs(v-.1)<.09)&&i%4<2)c=light(c,.4);
   G[cy+y][ox+i]=c}}
 // gill arc
 const gx=Math.round((a.gills?.22:Math.max(.2,a.eye[0]+.12))*bw);for(let y=-up(gx/bw)*.7;y<dn(gx/bw)*.7;y+=1){const r=y/Math.max(bh*.5,1);const X=ox+gx-Math.round(r*r*bw*.09);if(G[Math.round(cy+y)]&&G[Math.round(cy+y)][X])G[Math.round(cy+y)][X]=dark(G[Math.round(cy+y)][X],.15)}
 if(a.gills)for(let k=1;k<4;k++)for(let y=-1;y<=2;y++)put(ox+gx+k*2,cy+y,dark(pal[1],.3));
 // pectoral (front of body, flaps per frame via meta)
 const pcx=ox+(Math.max(.24,a.eye[0]+.14))*bw,pcy=cy+dn(.25)*.35;
 const pec=a.pc&&bw>=10?{x:Math.round(pcx),y:Math.round(pcy),l:Math.max(2,a.pc*bw),c:light(mix(finBase,pal[1],.25),.16),t:finLt,sh:dark(pal[1],.35),al:paleFin?.5:.94}:null;
 // ---- snout tip & mouth
 const mouthY=Math.round(cy+(gene.m||a.m)==='sub'?cy+dn(0)*.8:(gene.m||a.m)==='sup'?cy-up(0)*.6:cy+dn(0)*.15);const mY=(gene.m||a.m)==='sub'?Math.round(cy+Math.max(1,dn(.02))*.8):(gene.m||a.m)==='sup'?Math.round(cy-Math.max(1,up(.02))*.6):Math.round(cy+Math.max(.5,dn(0))*.25);
 const mw=Math.max(1,Math.round(bw*.035+ (a.mr>.3?1:0)));for(let k=0;k<mw;k++)if(G[mY]&&G[mY][ox+k])G[mY][ox+k]=dark(pal[1],.72);if(bw>=18&&G[mY-1]&&G[mY-1][ox+mw])G[mY-1][ox+mw]=dark(pal[1],.5);
 // barbels
 const nb=Math.min(gene.b??a.barbels??0,4);if(nb&&bw>=14){for(let k=0;k<Math.max(1,nb/2);k++){const ln=Math.max(2,bw*.07+k);for(let t=0;t<ln;t++){put(ox-1+t*.15+k,mY+1+t*.9,dark(pal[1],.45))}}}
 if(a.lure){for(let t=0;t<4;t++)put(ox+bw*.15-t*.5,cy-up(.15)-t-1,finDk);put(ox+bw*.15-2,cy-up(.15)-5,[240,220,120])}
 // ---- eye: a large, wet, round eye with a real iris. No cartoon whites, since fish have none.
 const es=(a.eye[2]||1)*(1+juv*.35);let er=clamp(bw*.068*es,1,Math.max(2.6,bw*.11));let ex=ox+Math.round(a.eye[0]*bw);const ex0=ex+bw*.05;
 const fit=px=>{const q=(px-ox+.5)/bw;return up(q)+dn(q)};while(ex<ex0&&fit(ex)<er*2+1)ex++;ex=Math.max(ex,ox+Math.ceil(er));er=Math.max(1,Math.min(er,fit(ex)/2+.6));
 const q=(ex-ox+.5)/bw;const ey=clamp(Math.round(cy+(a.eye[1]<0?up(q):dn(q))*a.eye[1]),Math.round(cy-up(q)+Math.min(er,up(q))),Math.round(cy+dn(q)-Math.min(er,dn(q))));
 const iris=light(mix(pal[1],[228,194,104],.62),.18);
 const drawEye=(ex,ey,er)=>paintEye((x,y,c)=>{if(G[y]&&x>=0&&x<W)G[y][x]=c===null?dark(G[y][x]||pal[1],.82):c},ex,ey,er,iris,0,0);
 drawEye(ex,ey,er);if(a.twoEyes)drawEye(ex+Math.round(er*2.4),ey+1,er*.9);
 const gq=Math.max(.2,a.eye[0]+.12);const gill={x:ox+Math.round((a.gills?.22:gq)*bw)+1,y0:Math.round(cy-up(gq)*.55),y1:Math.round(cy+dn(gq)*.55)};
 return finish(G,W,H,{ex,ey,er,iris,cy,ox,bw,wave:a.wave,mx:ox,my:mY,glass,pec,gill,tailX:a.wave<2&&tailW>=3?tailX:null,flow:['veil','fan'].includes(ty)?1.5:1});
}
function drawRay(gene,len,pal,seed){const w=Math.max(12,Math.round(len*.72)),tail=Math.round(len*.45),H=Math.round(w*.62)+6,W=w+tail+4,G=Array.from({length:H},()=>new Array(W).fill(null));const cy=H>>1;
 for(let i=0;i<w;i++){const u=i/w;const hh=Math.sin(Math.min(1,u*1.05+.02)*Math.PI)**.6*(H/2-2)*(1-.12*u);for(let y=-Math.round(hh);y<=Math.round(hh*.25);y++){const v=y/Math.max(hh,1);let c=v<-.55?pal[0]:v<.1?pal[1]:pal[2];c=patternColor(gene,c,u,v,i,cy+y,pal,seed);G[cy+y][i+2]=c}}
 for(let i=0;i<tail;i++){const y=cy+(i>tail*.7?1:0);if(G[y])G[y][w+1+i]=pal[0]}
 const ex=2+Math.round(w*.26);for(const d of[0,3]){if(G[cy-Math.round(H*.24)])G[cy-Math.round(H*.24)][ex+d]=[20,20,30]}
 return finish(G,W,H,{ex,ey:cy-Math.round(H*.24),cy,ox:2,bw:w,wave:.7,mx:2,my:cy})}
function drawSeahorse(gene,len,pal,seed){const h=Math.max(16,Math.round(len*.95));const W=Math.round(h*.8)+4,H=h+4,G=Array.from({length:H},()=>new Array(W).fill(null));
 const cx=W*.55;const put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(G[y]&&x>=0&&x<W)G[y][x]=c};
 for(let i=0;i<h;i++){const u=i/h;let x,r;if(u<.28){x=cx-h*.06-Math.sin(u/.28*Math.PI)*h*.05;r=h*.1*(.8+Math.sin(u/.28*Math.PI)*.3)}else if(u<.68){x=cx+Math.sin((u-.28)/.4*Math.PI)*h*.07;r=h*.1*(1.05-(u-.28)*.5)}else{const k=(u-.68)/.32;x=cx+h*.02-Math.sin(k*Math.PI*1.3)*h*.11*(1+k);r=Math.max(.8,h*.06*(1-k))}
  for(let dx=-r;dx<=r;dx++){const v=dx/r;let c=v<-.35?pal[2]:v>.4?pal[0]:pal[1];if(i%3===0&&u>.2)c=dark(c,.18);put(x+dx,i+2,c)}}
 const fy=h*.25;for(let t=0;t<h*.11;t++)put(cx-h*.14-t,fy*.46+2,pal[1]);for(let t=0;t<h*.1;t++)put(cx-h*.14-t,fy*.46+3,pal[1]);
 for(let i=0;i<h*.17;i++){const l=h*.09*Math.sin(i/(h*.17)*Math.PI);for(let t=0;t<l;t++)put(cx+h*.12+t,h*.36+i,t>l*.7?light(pal[3]):pal[3])}
 for(let k=0;k<3;k++)put(cx-h*.02+k*2,1+(k%2),pal[3]);const ex=Math.round(cx-h*.075),ey=Math.round(h*.1+2);
 for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)if(Math.abs(x)+Math.abs(y)<2)put(ex+x,ey+y,[22,20,34]);put(ex-0,ey-1,[255,255,255]);
 return finish(G,W,H,{ex,ey,cy:H>>1,ox:0,bw:W,wave:.25,mx:cx-h*.25,my:fy*.46+2,upright:1})}
function finish(G,W,H,meta){const O=[];const gl=meta.glass,isG=c=>c&&gl&&gl.has(c.slice(0,3).join());// outline
 for(let y=0;y<H;y++){O[y]=G[y].slice();for(let x=0;x<W;x++){const k=G[y][x];if(k){if(isG(k))O[y][x]=[k[0],k[1],k[2],135];continue}const ns=[G[y-1]&&G[y-1][x],G[y+1]&&G[y+1][x],G[y][x-1],G[y][x+1]].filter(c=>c&&!isG(c));if(!ns.length)continue;const b=ns.find(c=>c.length<4);if(b)O[y][x]=dark(b,.58);else{const d=dark(ns[0],.5);O[y][x]=[d[0],d[1],d[2],150]}}}
 return{grid:O,W,H,meta}}
const cache=new Map;
const mkC=(w,h)=>typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h});
const FR=6;FL.SPRITE_FRAMES=FR;
// Three pectoral poses: folded along the flank, half open, fanned out.
function pecPoses(p){const L=Math.ceil(p.l)+2,S=L*2+3;return[.32,.82,1.3].map(th=>{const c=mkC(S,S),X=c.getContext('2d');const dot=(x,y,col,al)=>{X.fillStyle=`rgba(${col[0]},${col[1]},${col[2]},${al})`;X.fillRect(Math.round(L+1+x),Math.round(L+1+y),1,1)};const cs=Math.cos(th),sn=Math.sin(th);
  if(p.al>.6)for(let t=0;t<p.l;t++){dot(t*cs,t*sn+1,p.sh,.3)}for(let t=0;t<p.l;t++){const w=t<p.l*.6?1:0;const tip=t>p.l*.65;for(let k=0;k<=w;k++)dot(t*cs+k*sn*.8,t*sn-k*cs*.8,tip?p.t:p.c,tip?p.al*.76:p.al)}return c})}
FL.sprite=function(gene,lenPx,o={}){const key=JSON.stringify([gene.a,gene.p,gene.t,gene.c,gene.b,lenPx|0,o.seed||0,Math.round((o.juv||0)*2),o.pale?1:0]);let s=cache.get(key);if(s)return s;
 const r=buildGrid(gene,lenPx,o);const{grid,W,H,meta}=r;const bwv=meta.bw||W;const amp=(meta.wave||1)*Math.max(1,(meta.upright?H*.035:meta.wave>=2?bwv*.022:bwv*.045));const frames=[];
 const pad=Math.ceil(amp*(meta.flow||1))+1;
 for(let f=0;f<FR;f++){const c=mkC(W,H+pad*2);const X=c.getContext('2d');const img=X.createImageData(W,H+pad*2);const ph=f/FR*Math.PI*2;
  // The tail sweeps sideways, towards and away from us, so from the side it narrows at each end of the stroke.
  const fs=1-.3*Math.sin(ph)**2;const tx=meta.tailX;
  for(let x=0;x<W;x++){const u=x/W;const xs=tx!=null&&x>tx?Math.round(tx+(x-tx)/fs):x;if(xs>=W)continue;const fl=tx!=null&&x>tx?(meta.flow||1):1;const w=meta.wave>=2?Math.sin(ph+u*(Math.PI*2.6))*amp*(.1+u*.9):Math.sin(ph+u*3.2)*amp*fl*Math.pow(Math.max(0,u-.34)/.66,1.5);const dy=Math.round(w);for(let y=0;y<H;y++){const k=grid[y][xs];if(!k)continue;const Y=y+dy+pad;if(Y<0||Y>=H+pad*2)continue;const i=(Y*W+x)*4;img.data[i]=k[0];img.data[i+1]=k[1];img.data[i+2]=k[2];img.data[i+3]=k[3]??255}}
  X.putImageData(img,0,0);frames.push(c)}
 s={W,H:H+pad*2,frames,meta:Object.assign({},meta,{pad}),pec:meta.pec?pecPoses(meta.pec):null,eyes:{}};cache.set(key,s);if(cache.size>1200)cache.delete(cache.keys().next().value);return s};
// Draws a frame with its pectoral fin. pose: 0 folded, 1 half open, 2 fanned.
FL.spriteDraw=(ctx,s,fr,x,y,pose=1)=>{const n=s.frames.length;ctx.drawImage(s.frames[((fr%n)+n)%n||0],x,y);if(s.pec){const p=s.meta.pec,c=s.pec[pose],L=(c.width-3)/2;ctx.drawImage(c,x+p.x-L-1,y+p.y+s.meta.pad-L-1)}};
// Redraws the eye with the pupil moved by up to one pixel. Only eyes large enough to show an iris can do this.
FL.spriteEye=(ctx,s,gx,gy,x,y)=>{const m=s.meta;if(!(m.er>=1.9)||(!gx&&!gy))return;const k=gx+','+gy;let c=s.eyes[k];const R=Math.ceil(m.er)+1;if(!c){c=mkC(R*2+1,R*2+1);const X=c.getContext('2d');paintEye((px,py,col)=>{if(!col)return;X.fillStyle=`rgb(${col[0]},${col[1]},${col[2]})`;X.fillRect(px,py,1,1)},R,R,m.er,m.iris,gx,gy);s.eyes[k]=c}ctx.drawImage(c,x+m.ex-R,y+m.ey+m.pad-R)};
FL.spriteCacheClear=()=>cache.clear();
})(typeof window!=='undefined'?window:globalThis);
