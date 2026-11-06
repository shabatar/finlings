// Column-projected, retrying remote parquet reader (FishBase snapshot on Hugging Face).
// Uses curl for range requests: it copes better with slow, flaky links than fetch.
import {parquetMetadataAsync,parquetReadObjects} from 'hyparquet'
import {compressors} from 'hyparquet-compressors'
import {execFile} from 'node:child_process'
export const BASE='https://huggingface.co/datasets/cboettig/fishbase/resolve/main/data/fb/v25.04/parquet/'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const curl=(args,enc)=>new Promise((res,rej)=>execFile('curl',['-sSL','--max-time','150','--connect-timeout','20',...args],{encoding:enc,maxBuffer:1<<29},(e,o)=>e?rej(e):res(o)))
export async function retry(fn,n=12){let e;for(let i=0;i<n;i++){try{return await fn()}catch(x){e=x;await sleep(1500*(i+1))}}throw e}
export async function remote(url){
  const head=await retry(()=>curl(['-I','-r','0-0',url],'utf8'))
  const byteLength=+/content-range: bytes 0-0\/(\d+)/i.exec(head)[1]
  return {byteLength,slice:(s,e)=>retry(async()=>{const end=(e??byteLength);const b=await curl(['-r',`${s}-${end-1}`,url],'buffer');if(b.length!==end-s)throw Error('short read');return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)})}
}
export async function schema(t){const f=await remote(BASE+t+'.parquet');const m=await parquetMetadataAsync(f);return {rows:Number(m.num_rows),cols:m.schema.slice(1).map(s=>s.name)}}
export async function read(t,columns){const file=await remote(BASE+t+'.parquet');return parquetReadObjects({file,columns,compressors,utf8:true})}
