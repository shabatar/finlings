import {schema} from './lib_parquet.mjs'
for(const t of process.argv.slice(2)){const s=await schema(t);console.log('##',t,s.rows,s.cols.join(','))}
