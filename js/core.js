// Finlings core helpers. Classic script (no modules) so index.html also runs from file://
(function(g){
const FL=g.FL=g.FL||{};
FL.clamp=(x,a,b)=>x<a?a:x>b?b:x;
FL.lerp=(a,b,t)=>a+(b-a)*t;
FL.hash=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
FL.rng=seed=>{let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
FL.gauss=r=>{let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
FL.pick=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
FL.HOUR=3600e3;FL.DAY=86400e3;
FL.doy=ms=>{const d=new Date(ms);return Math.floor((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/864e5)};
FL.uid=()=>Math.random().toString(36).slice(2,10);
// ---- gettext style i18n: the English sentence is the key, so a missing translation falls back to readable English.
let dict={},lang='en';
FL.LANGS={en:'English',es:'Español',fr:'Français',de:'Deutsch',it:'Italiano',pt:'Português',nl:'Nederlands',pl:'Polski',ro:'Română',sv:'Svenska',da:'Dansk',fi:'Suomi',el:'Ελληνικά',cs:'Čeština',sk:'Slovenčina',hu:'Magyar',bg:'Български',sl:'Slovenščina',et:'Eesti',lv:'Latviešu',lt:'Lietuvių',ga:'Gaeilge',ru:'Русский',uk:'Українська',tr:'Türkçe',ar:'العربية',hi:'हिन्दी',bn:'বাংলা',zh:'中文',ja:'日本語',ko:'한국어',id:'Bahasa Indonesia',vi:'Tiếng Việt',th:'ไทย'};
FL.RTL={ar:1};
FL.t=(s,p)=>{let o=dict[s];if(o===undefined)o=s;if(p)for(const k in p)o=o.split('{'+k+'}').join(p[k]);return o};
FL.getLang=()=>lang;
g.FL_I18N_LOAD=(code,d)=>{FL._loaded=FL._loaded||{};FL._loaded[code]=d};
FL.loadScript=src=>new Promise((res,rej)=>{if(typeof document==='undefined')return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('load '+src));document.head.appendChild(s)});
FL.countryName=cc=>{const fb=(g.FL_COUNTRIES?.[cc]?.n)||cc;try{return new Intl.DisplayNames([lang],{type:'region'}).of(cc)||fb}catch(e){return fb}};
FL.setLang=async code=>{lang=code;dict={};FL.names=null;
 if(typeof document!=='undefined'){document.documentElement.lang=code;document.documentElement.dir=FL.RTL[code]?'rtl':'ltr'}
 if(code==='en')return true;let ok=false;
 try{if(!(FL._loaded&&FL._loaded[code]))await FL.loadScript('data/i18n/'+code+'.js');dict=FL._loaded[code]||{};ok=Object.keys(dict).length>0}catch(e){console.warn(e)}
 try{await FL.loadScript('data/names/'+code+'.js');FL.names=(g.FL_NAMES||{})[code]||null}catch(e){FL.names=null}
 if(typeof document!=='undefined')document.getElementById('cv')?.setAttribute('aria-label',FL.t('Habitat'));return ok};
})(typeof window!=='undefined'?window:globalThis);
