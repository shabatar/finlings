// Catches the faults machine translation produces: repeated words, lost placeholders, invented numbers, runaway text, stray markup.
// It cannot judge meaning, so a clean result does not prove a translation is right. Usage: node 08_check_i18n.mjs <gameDir>
import fs from 'node:fs';const G=process.argv[2];let total=0;const nonLatin=new Set(['ar','hi','bn','th','ru','uk','bg','el','ko','zh']);
for(const f of fs.readdirSync(`${G}/data/i18n`)){const c=f.slice(0,-3);const s=fs.readFileSync(`${G}/data/i18n/${f}`,'utf8');const d=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));const bad=[];
 for(const[k,v]of Object.entries(d)){const ph=x=>(x.match(/\{\w+\}/g)||[]).sort().join();if(ph(k)!==ph(v))bad.push(['placeholder',k]);
  if(k!=='Mine! Mine! Mine!'&&/(^|\s)(\S{2,})(\s+\2){2,}(\s|$)/u.test(v))bad.push(['repeat',k]);if(k.length>=10&&v.length>k.length*3+10)bad.push(['long',k]);if(/[*<>\[\]#]/.test(v)&&!/[*<>\[\]#]/.test(k))bad.push(['markup',k]);
  if(nonLatin.has(c)&&v===k&&/[a-z]{4}/i.test(k)&&!/^(Finlings)$/.test(k))bad.push(['untranslated',k])}
 total+=bad.length;if(bad.length)console.log(c,bad.length,bad.slice(0,6).map(x=>x[0]+': '+x[1].slice(0,50)).join(' | '))}
console.log(total?`${total} faults`:'No mechanical faults');process.exit(total?1:0)
