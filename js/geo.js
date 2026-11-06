// City search and climate decode. Offline list from GeoNames + WorldClim; optional online lookup for smaller towns via Open-Meteo Geocoding.
(function(g){const FL=g.FL;const Geo=FL.geo={};let rows=null;
const B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
Geo.load=async()=>{if(rows)return;if(!g.FL_CITIES)await FL.loadScript('data/cities.js');rows=g.FL_CITIES.split('\n').map(l=>{const p=l.split('|');return{name:p[0],ascii:p[1]||p[0],cc:p[2],lat:+p[3],lon:+p[4],el:+p[5],pop:+p[6],s:p[7],k:norm(p[0]+' '+(p[1]||''))}})};
Geo.decode=r=>{const a=[];for(let i=0;i<r.s.length;i+=2)a.push(B.indexOf(r.s[i])*64+B.indexOf(r.s[i+1]));const T=x=>x/20-70;return{name:r.name,cc:r.cc,lat:r.lat,lon:r.lon,el:r.el,c:{ta:a.slice(0,12).map(T),tn:a.slice(12,24).map(T),tx:a.slice(24,36).map(T),pr:a.slice(36,48).map(v=>(v/40)**2)}}};
Geo.search=async(q,n=12)=>{await Geo.load();const k=norm(q.trim());if(k.length<2)return[];const a=[],b=[];for(const r of rows){if(r.k.startsWith(k))a.push(r);else if(r.k.includes(k))b.push(r);if(a.length>n*3)break}return a.concat(b).slice(0,n)};
Geo.nearest=(lat,lon)=>{let best=null,bd=1e9;const cl=Math.cos(lat*Math.PI/180);for(const r of rows){const dy=r.lat-lat,dx=(r.lon-lon)*cl,d=dx*dx+dy*dy;if(d<bd){bd=d;best=r}}return best};
// Online: any town on Earth. Climate comes from the nearest city with climate data, corrected by the lapse rate for elevation.
Geo.searchOnline=async(q,lang)=>{const u=`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=${encodeURIComponent(lang||'en')}&format=json`;const r=await fetch(u);const j=await r.json();return(j.results||[]).map(x=>({online:1,name:x.name,cc:x.country_code,lat:x.latitude,lon:x.longitude,el:x.elevation||0,pop:x.population||0,admin:x.admin1||'',country:x.country||''}))};
Geo.resolve=async r=>{await Geo.load();if(!r.online)return Geo.decode(r);const n=Geo.nearest(r.lat,r.lon);const c=Geo.decode(n);const dT=(n.el-(r.el||0))*FL.science.LAPSE;for(const k of['ta','tn','tx'])c.c[k]=c.c[k].map(v=>v+dT);return{name:r.name,cc:r.cc,lat:r.lat,lon:r.lon,el:r.el,c:c.c,via:n.name}};
})(typeof window!=='undefined'?window:globalThis);
