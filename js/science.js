// Peer-reviewed / textbook relationships used by the simulation. Pure functions, unit tested in tests/science.test.mjs.
(function(g){const FL=g.FL,{clamp}=FL;
const S=FL.science={};
// Un-ionised ammonia fraction. Emerson, Russo, Lund & Thurston (1975), J. Fish. Res. Board Can. 32:2379.
S.nh3Fraction=(pH,T)=>1/(1+Math.pow(10,(0.09018+2729.92/(T+273.15))-pH));
// Dissolved-oxygen saturation in mg/L. Benson & Krause (1984) as given in APHA Standard Methods 4500-O; salinity term included.
S.doSat=(T,sal=0)=>{const K=T+273.15;
 let ln=-139.34411+1.575701e5/K-6.642308e7/K**2+1.2438e10/K**3-8.621949e11/K**4;
 ln-=sal*(0.017674-10.754/K+2140.7/K**2);return Math.exp(ln)};
// TAN produced from feed: P_TAN = F x PC x 0.092 (Timmons & Ebeling, Recirculating Aquaculture).
S.tanFromFeed=(feedG,protein)=>feedG*protein*0.092*1000; // mg TAN
// Length-weight W = a L^b (FishBase poplw).
S.weight=(sp,L)=>sp.a*Math.pow(L,sp.b);
// von Bertalanffy growth: dL/dt = K (Linf - L).
S.vbgfRate=(Linf,K,L)=>K*Math.max(0,Linf-L);
// Metabolic Q10 scaling, Q10 ~ 2-3 for ectotherms (Clarke & Johnston 1999, J. Anim. Ecol. 68:893).
S.q10=(T,Tref=20,Q=2.3)=>Math.pow(Q,(T-Tref)/10);
// Routine oxygen use, mg O2 per hour. Mass exponent 0.8 (Clarke & Johnston 1999). a is about 0.25 at 20C.
S.mo2=(W,T,a=0.25)=>a*Math.pow(Math.max(W,0.01),0.8)*S.q10(T);
// Maximum daily ration as a fraction of body mass, declining with size (allometric consumption, Kitchell et al. 1977 form).
S.cmax=(W,T,Topt)=>0.22*Math.pow(Math.max(W,0.05),-0.25)*S.thermal(T,Topt,9);
S.thermal=(T,Topt,w)=>Math.exp(-(((T-Topt)/w)**2));
// Carbonate equilibrium commonly used in aquatics: CO2 mg/L = 3 x KH x 10^(7-pH), hence pH from KH and CO2.
S.pH=(kh,co2)=>clamp(7-Math.log10(Math.max(co2,0.2)/(3*Math.max(kh,0.05))),4.0,9.6);
// Nitrification stoichiometry: 4.57 g O2 and 7.14 g CaCO3 per g TAN oxidised. 1 dKH = 17.86 mg/L CaCO3.
S.NITRIF_O2=4.57;S.NITRIF_KH=7.14/17.86;
// Monod kinetics for nitrifiers. Half-saturation ~1 mg/L TAN and ~1 mg/L NO2-N in biofilters (Chen et al. 2006).
S.monod=(c,k=1)=>c/(k+c);
// Nitrifier activity vs temperature (Q10 about 2, near zero below 4C) and pH (optimum ~7.5-8, sharply lower below 6.5).
S.nitrifT=T=>T<4?0.03:clamp(Math.pow(2,(T-25)/10),0,1.2);
S.nitrifPH=pH=>clamp(1-Math.abs(pH-7.8)/2.2,0.03,1);
// Stefan's ice law: thickness (cm) = alpha x sqrt(freezing degree days). alpha ~1.7 for a sheltered, snowy small lake, 2.7 max.
S.stefanIce=fdd=>1.7*Math.sqrt(Math.max(0,fdd));
// Photoperiod in hours. CBM model, Forsythe et al. (1995), Ecological Modelling 80:87.
S.dayLength=(lat,doy)=>{const th=0.2163108+2*Math.atan(0.9671396*Math.tan(0.0086*(doy-186)));const ph=Math.asin(0.39795*Math.cos(th));
 const r=Math.PI/180,x=(Math.sin(0.8333*r)+Math.sin(lat*r)*Math.sin(ph))/(Math.cos(lat*r)*Math.cos(ph));
 return 24-(24/Math.PI)*Math.acos(clamp(x,-1,1))};
// Environmental lapse rate for adjusting a geocoded town to the nearest climate station.
S.LAPSE=6.5/1000;
// Gape limitation: predators swallow prey up to about a third of their length (Mittelbach & Persson 1998, CJFAS).
S.canSwallow=(predL,preyL)=>preyL<predL*0.34;
// Heritability of animal personality, h2 about 0.3 on average (Dochtermann et al. 2015, Proc. R. Soc. B 282:20142201).
S.PERSONALITY_H2=0.3;
})(typeof window!=='undefined'?window:globalThis);
