/* SITE-20 — a made-up weekend for the «sample report» (a science museum, 10:00–20:00), built with the stand's own counter laws
   (apps/space/pure/count.js), so the sample is exactly what the console saves. Seeded: the same file every time.
   Run directly to write apps/site/space/sample-report.csv: node tools/site/space-sample.mjs */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { countNew, countAdd, countCsv } from '../../apps/space/pure/count.js';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SAMPLE_DAYS=Object.freeze(['2026-11-20', '2026-11-21', '2026-11-22']);
export const SAMPLE_SHOWN='2026-11-21';   // the day the page draws by hour (a Saturday)
const CURVE={ 10:6, 11:9, 12:12, 13:15, 14:18, 15:22, 16:24, 17:20, 18:14, 19:8 }, SCALE=[0.7, 1.2, 1.0];

/* the counts: per player a seeded length of play (70–170 s) and its notes */
export function sampleCounts(){ let s=20261121, C=countNew(); const rnd=()=>{ s=(s*1103515245+12345)%2147483648; return s/2147483648; };
  SAMPLE_DAYS.forEach((day, i)=>{ for(const [h, n] of Object.entries(CURVE)) for(let k=0;k<Math.round(n*SCALE[i]);k++){ const ms=Math.round(70e3+rnd()*100e3);
    C=countAdd(C, { day, hour:+h, ms, notes:Math.round(ms/1000*(0.6+rnd()*0.5)) }); } });
  return C; }
export const sampleCsv=()=>countCsv(sampleCounts(), '2026-11-22 20:05');

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const f=path.join(ROOT, 'apps/site/space/sample-report.csv'); writeFileSync(f, sampleCsv()); console.log('[space-sample] wrote '+path.relative(ROOT, f)); }
