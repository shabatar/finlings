// Seasons, climate look and public holidays for the player's real location. Only affects how the scene looks and one greeting a year, never the simulation.
// Moving-feast dates are from published calendars and can differ by a day locally. Years outside the tables simply skip that holiday.
(function(g){const FL=g.FL,S=FL.seasons={};const set=s=>new Set(s.split(' '));
const XMAS=set('AD AL AM AR AT AU BA BB BE BG BO BR BS BY BZ CA CH CL CO CR CU CY CZ DE DK DM DO EC EE ES ET FI FJ FR GB GD GE GH GR GT GY HN HR HT HU IE IS IT JM KE LC LI LS LT LU LV MC MD ME MG MK MT MU MW MX MZ NA NG NI NL NO NZ PA PE PG PH PL PR PT PY RO RS RU RW SE SI SK SM SV TT TZ UA UG US UY VA VC VE WS ZA ZM ZW');
const HALLOWEEN=set('US CA IE GB');const LUNARC=set('CN TW HK MO SG VN KR MY');const DIWALIC=set('IN NP LK SG MY MU FJ TT GY');const EIDC=set('SA AE EG MA DZ TN ID MY PK BD TR IQ JO KW QA BH OM LB SY YE AF LY SD SN ML NE MR SO DJ AZ UZ KZ KG TJ TM');const HANAMIC=set('JP');
const LUNAR={2025:[0,29],2026:[1,17],2027:[1,6],2028:[0,26],2029:[1,13],2030:[1,3],2031:[0,23],2032:[1,11],2033:[0,31],2034:[1,19],2035:[1,8]};
const DIWALI={2025:[9,20],2026:[10,8],2027:[9,29],2028:[9,17],2029:[10,5],2030:[9,26],2031:[10,14],2032:[10,2],2033:[9,22],2034:[10,10],2035:[9,30]};
const EID={2025:[2,30],2026:[2,20],2027:[2,10],2028:[1,27],2029:[1,14],2030:[1,4],2031:[0,24],2032:[0,14],2033:[0,2],2034:[11,12],2035:[11,1]};
const near=(tbl,ms,y,a,b)=>{const e=tbl[y];if(!e)return false;const d=(ms-Date.UTC(y,e[0],e[1]))/864e5;return d>=a&&d<b};
S.NAMES={xmas:'Christmas',newyear:'New Year',lunar:'Lunar New Year',diwali:'Diwali',eid:'Eid al-Fitr',halloween:'Halloween',hanami:'Cherry blossom season'};
S.holiday=st=>{const ms=st.t,d=new Date(ms),y=d.getUTCFullYear(),m=d.getUTCMonth(),n=d.getUTCDate(),cc=st.city?.cc||st.country;
 if(XMAS.has(cc)&&((m===11&&n>=18)||(m===0&&n<=6)))return'xmas';if((m===11&&n===31)||(m===0&&n===1))return'newyear';
 if(LUNARC.has(cc)&&near(LUNAR,ms,y,-2,7))return'lunar';if(DIWALIC.has(cc)&&near(DIWALI,ms,y,-3,2))return'diwali';if(EIDC.has(cc)&&near(EID,ms,y,-1,3))return'eid';
 if(HALLOWEEN.has(cc)&&m===9&&n>=24)return'halloween';if(HANAMIC.has(cc)&&((m===2&&n>=24)||(m===3&&n<=10)))return'hanami';return null};
S.fireworks=st=>{const d=new Date(st.t),m=d.getUTCMonth(),n=d.getUTCDate();if((m===11&&n===31)||(m===0&&n===1))return true;const y=d.getUTCFullYear(),cc=st.city?.cc||st.country;return LUNARC.has(cc)&&near(LUNAR,st.t,y,0,1)};
// What the outdoors looks like here, now, from the WorldClim normals: snow lying, bare trees, palms or desert.
S.env=(st,cl)=>{const c=st.city.c,ta=cl.ta,s=st.season,lat=Math.abs(st.city.lat),minT=Math.min(...c.ta),rain=c.pr.reduce((a,b)=>a+b,0),h=S.holiday(st);const desert=rain<250,palms=!desert&&(!s||minT>=16||(minT>=11&&lat<33));const snow=!palms&&!desert&&ta<2.5;const foliage=h==='hanami'?'hanami':palms?'summer':s==='winter'&&ta<7?'bare':s==='autumn'&&ta<19?'autumn':s==='spring'?'spring':'summer';return{snow,desert,palms,foliage,conifers:lat>=48&&!palms&&!desert,holiday:h,cover:desert?.08:clamp01(cl.pr/95),hot:cl.air>=27}};
const clamp01=x=>Math.min(1,Math.max(.1,x));
})(typeof window!=='undefined'?window:globalThis);
