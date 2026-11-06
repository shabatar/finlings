// Headless harness: loads game scripts into a sandbox with no browser.
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';import {fileURLToPath} from 'node:url'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
export function load(){const g={console,Math,Date,JSON,setTimeout,clearTimeout};g.window=g;g.globalThis=g;vm.createContext(g)
 for(const f of['js/core.js','js/science.js','js/catalog.js','js/sim.js','js/events.js','js/coach.js','js/sprites.js','data/fish.js','data/cities.js','js/geo.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),g,{filename:f})
 const FL=g.FL;FL.sim.loadSpecies(g.FL_FISH);return{FL,g}}
export function byName(FL,n){const[g_,s]=n.split(' ');for(const sp of FL.species.values())if(sp.g===g_&&sp.s===s)return sp;throw Error('no '+n)}
export async function city(FL,n){const r=(await FL.geo.search(n,5)).find(x=>x.name===n);return FL.geo.decode(r)}
