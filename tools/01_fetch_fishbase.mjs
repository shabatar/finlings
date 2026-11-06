// Downloads only the FishBase columns the game uses. Usage: node 01_fetch_fishbase.mjs <rawDir>
import {read} from './lib_parquet.mjs'
import fs from 'node:fs'
const out=process.argv[2]
const T={
 species:'SpecCode,Genus,Species,FBname,FamCode,BodyShapeI,Fresh,Brack,Saltwater,DemersPelag,AirBreathing,AnaCat,DepthRangeShallow,DepthRangeDeep,LongevityWild,LongevityCaptive,Vulnerability,Length,LTypeMaxM,CommonLength,Weight,Importance,PriceCateg,UsedforAquaculture,Aquarium,GameFish,Dangerous,Electrogenic',
 families:'FamCode,Family,CommonName,Order,Class,SwimMode,ReprGuild,Activity,Aquarium',
 stocks:'SpecCode,IUCN_Code,TempMin,TempMax,TempPreferred,EnvTemp,Resilience,pHMin,pHMax,dHMin,dHMax,CITES_Code',
 ecology:'SpecCode,Herbivory2,FeedingType,DietTroph,FoodTroph,Schooling,SchoolingFrequency,Shoaling,Solitary,Stream,Lakes,Macrophyte,Burrows,Crevices,CoralReefs,Benthic,Circadian1,Sand,Rocky,Mud,Vegetation',
 countref:'C_Code,PAESE,ISO2Alpha,Continent',
 country:'C_Code,SpecCode,Status,CurrentPresence,Freshwater,Brackish,Saltwater,Abundance,Importance,Aquaculture,Game',
 popgrowth:'SpecCode,Loo,K,to,Type,tmax,tm,Lm,Temperature',
 poplw:'SpecCode,a,b,Type',
 morphdat:'Speccode,BodyShapeI,Forehead,TypeofMouth,PosofMouth,HorStripesTTI,VerStripesTTI,SpotsTTI,DorsalFinI,CaudalFinI,CaudalFinII,CShape,Adifin,BarbelsNo,BarbelsType,Dfinno,AddChars,SexColors,StrikingFeatures,SexMorphology,MaximumDepth,HeadLength,EyeLength,Totallength,StandardLengthCm,Scutes',
 spawning:'SpecCode,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec,TempLow,TempHigh,FecundityMin,FecundityMax',
 fooditems:'SpecCode,FoodI,FoodII,FoodIII,Foodname,PredatorStage',
 diseases:'SpecCode,DisCode,Mortality,WaterTemp',
 oxygen:'SpecCode,Weight,Temp,Oxygenmgl,OxygenCons,MetabolicLevel',
 comnames:'SpecCode,ComName,Language,Script,UnicodeText,PreferredName,NameType,Misspelling',
}
const extra={reproduc:null,disref:null,ration:null,speed:null,maturity:null}
import {schema} from './lib_parquet.mjs'
for(const t of Object.keys(extra)){const s=await schema(t);console.log(t,s.rows,s.cols.join(','));T[t]=s.cols.filter(c=>!/^(Entered|Date|Modified|Expert|TS$|autoctr|AutoCtr)/.test(c)&&!/Ref(No)?$|Remark|Comment/i.test(c)).join(',')}
const j=(k,v)=>typeof v==='bigint'?Number(v):v
for(const [t,c] of Object.entries(T)){const f=`${out}/${t}.json`;if(fs.existsSync(f)&&fs.statSync(f).size>10)continue
 const t0=Date.now();const rows=await read(t,c.split(','));fs.writeFileSync(f,JSON.stringify(rows,j));console.log(t,rows.length,((Date.now()-t0)/1000|0)+'s')}
console.log('DONE')
