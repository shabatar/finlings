// Post-process all translations: hand glossary wins, first letter matches English capitalisation, fix-ups from i18n_overrides.json. Usage: node 06_finish_i18n.mjs <gameDir> [lang ...]
import fs from 'node:fs';import {overrides} from './glossary.mjs'
const G=process.argv[2];const en=JSON.parse(fs.readFileSync(`${G}/tools/i18n_en.json`));const man=fs.existsSync(`${G}/tools/i18n_overrides.json`)?JSON.parse(fs.readFileSync(`${G}/tools/i18n_overrides.json`)):{}
const only=process.argv.slice(3);const cov={};for(const f of fs.readdirSync(`${G}/data/i18n`)){const code=f.slice(0,-3);if(only.length&&!only.includes(code))continue;const s=fs.readFileSync(`${G}/data/i18n/${f}`,'utf8');let d;globalThis.FL_I18N_LOAD=(c,x)=>d=x;eval(s);
 for(const k of Object.keys(d)){if(!en.includes(k)){delete d[k];continue}const a=k[0];if(a>='A'&&a<='Z'&&d[k]){d[k]=d[k][0].toLocaleUpperCase(code==='tr'?'tr':'en')+d[k].slice(1)}}
 for(const k of Object.keys(d)){if(d[k]&&/[.。।]$/.test(d[k])&&!/[.!?…:]$/.test(k))d[k]=d[k].replace(/[.。।]+$/,'').trimEnd()}Object.assign(d,overrides(code),man[code]||{});const o={};for(const k of en)if(d[k])o[k]=d[k];cov[code]=Math.round(Object.keys(o).length/en.length*100);fs.writeFileSync(`${G}/data/i18n/${f}`,`FL_I18N_LOAD(${JSON.stringify(code)},${JSON.stringify(o)});\n`)}
console.log(JSON.stringify(cov))
