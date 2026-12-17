/* SPACE-31 — THE STAND'S LICENCE, its laws (pure: no DOM, no network, no crypto; shared by the stand and api/licence.mjs).
   A KEY («ABCD-EFGH-JKMN») is made by the founder on the admin page for one firm: a kind (demo, pilot, year, event), a number of days counted
   from its first start, a number of computers. A stand that starts with it gets a TICKET from our server: a signed note «this key, this computer,
   valid until …» (ECDSA P-256 over the payload text). The stand keeps it and plays offline until it runs out (at most LIC.ticketDays), then
   quietly asks for a new one when online. Here: the key's form, the kinds, the payload and the judge of a ticket the stand holds. */
export const LIC=Object.freeze({ alpha:'ABCDEFGHJKMNPQRSTUVWXYZ23456789', groups:3, group:4, ticketDays:30, renewH:24, hours:720, clockSlackMin:30,
  devRe:/^[a-z0-9]{16,40}$/, os:Object.freeze(['Windows','macOS','Linux','Android','iOS','ChromeOS','other']), moveDays:30, maxDays:3650, maxDevs:10 });
/* the kinds: days from the first start, computers, and whether the screen says «Demo» (the others carry the firm's name) */
export const LIC_KINDS=Object.freeze({ demo:Object.freeze({ days:14, devs:3, demo:true }), pilot:Object.freeze({ days:30, devs:1, demo:false }),
  year:Object.freeze({ days:365, devs:1, demo:false }), event:Object.freeze({ days:3, devs:1, demo:false }) });
const KEY_RE=new RegExp(`^[${LIC.alpha}]{${LIC.group}}(-[${LIC.alpha}]{${LIC.group}}){${LIC.groups-1}}$`);
/* what a person typed or a link carried → the key's own form, or '' (spaces, dashes and case forgiven; O and I read as 0/1 are not in the alphabet) */
export function keyNorm(s){ const c=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g, ''); if(c.length!==LIC.group*LIC.groups) return '';
  const k=c.match(new RegExp(`.{${LIC.group}}`, 'g')).join('-'); return KEY_RE.test(k) ? k : ''; }
export const keyOk=k=>KEY_RE.test(String(k||''));
/* a new key from random numbers 0..1 (the caller gives a strong source: node's randomInt, the browser's getRandomValues) */
export function keyMake(rnd){ let s=''; for(let i=0;i<LIC.group*LIC.groups;i++){ if(i && !(i%LIC.group)) s+='-'; s+=LIC.alpha[Math.floor(rnd()*LIC.alpha.length)%LIC.alpha.length]; } return s; }
export const kindOf=k=>Object.prototype.hasOwnProperty.call(LIC_KINDS, k) ? LIC_KINDS[k] : null;
/* the word for a computer's system, from a user-agent string (nothing else of it is kept) */
export function osOf(ua){ const u=String(ua||''); return /Windows/i.test(u) ? 'Windows' : /CrOS/i.test(u) ? 'ChromeOS' : /Android/i.test(u) ? 'Android'
  : /iPhone|iPad|iPod/i.test(u) ? 'iOS' : /Mac OS X|Macintosh/i.test(u) ? 'macOS' : /Linux/i.test(u) ? 'Linux' : 'other'; }
/* SPACE-43: a phone or a tablet (the stand runs only on a computer). e: { ua, mobile (userAgentData.mobile), touch (maxTouchPoints),
   fine (any-pointer: fine), w, h (screen, CSS px) }. Windows and ChromeOS are computers even with a touch screen; a messenger's own browser
   still names Android or iPhone; an iPad says Macintosh with touch points; a phone asking for the «desktop site» says Linux — then a touch-only,
   phone-sized screen decides. */
export function handheldOf(e={}){ const u=String(e.ua||''), touch=+e.touch||0, side=Math.min(+e.w||0, +e.h||0);
  if(e.mobile===true) return true;
  if(/Windows|CrOS/i.test(u)) return false;
  if(/Android|iPhone|iPod|iPad|Mobile|FBAN|FBAV|Instagram|Telegram|WhatsApp|Opera Mini|webOS|BlackBerry/i.test(u)) return true;
  if(/Macintosh|Mac OS X/i.test(u)) return touch>1;
  return touch>0 && !e.fine && side>0 && side<=1100; }
/* base64url of UTF-8 text and back (the payload travels as text inside the ticket) */
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function b64uOf(bytes){ let s=''; for(let i=0;i<bytes.length;i+=3){ const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);
  s+=B64[n>>18&63]+B64[n>>12&63]+(i+1<bytes.length ? B64[n>>6&63] : '')+(i+2<bytes.length ? B64[n&63] : ''); } return s; }
export function bytesOfB64u(s){ const out=[]; let n=0, bits=0; for(const ch of String(s)){ const v=B64.indexOf(ch); if(v<0) return null; n=(n<<6)|v; bits+=6;
  if(bits>=8){ bits-=8; out.push((n>>bits)&255); } } return new Uint8Array(out); }
const utf8=s=>new TextEncoder().encode(s), text=b=>new TextDecoder().decode(b);
/* the payload the server signs: v, key, device, the firm's name, kind, issued, valid until (the ticket), the key's own end, the hours cap */
export function ticketPayload(rec, dev, now){ const exp=Math.min(rec.end, now+LIC.ticketDays*864e5);
  return { v:1, k:rec.key, d:dev, n:String(rec.who||'').slice(0, 40), t:rec.kind, iat:now, exp, end:rec.end, hrs:LIC.hours }; }
export const payloadText=p=>b64uOf(utf8(JSON.stringify(p)));
/* a ticket «payload.signature» → its two parts and the payload read, or null */
export function ticketSplit(t){ const m=/^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(t||'')); if(!m) return null;
  let p=null; try{ const b=bytesOfB64u(m[1]); p=b && JSON.parse(text(b)); }catch(e){ return null; } const sig=bytesOfB64u(m[2]);
  return p && sig && p.v===1 ? { body:m[1], sig, p } : null; }
/* the judge of a ticket whose signature was proved: this computer, the clock never went back, not run out, not run too long offline.
   why: 'device' | 'clock' | 'ended' (the key itself is over) | 'renew' (the ticket is over; a new one online) | 'hours' | '' (good) */
export function ticketJudge(p, { now, dev, seenMax=0, runMin=0 }){ const slack=LIC.clockSlackMin*60e3;
  if(!p || p.v!==1 || !keyOk(p.k)) return 'sig';
  if(p.d!==dev) return 'device';
  if(now<p.iat-slack || now<seenMax-slack) return 'clock';
  if(now>p.end) return 'ended';
  if(now>p.exp) return 'renew';
  if(runMin>(p.hrs||LIC.hours)*60) return 'hours';
  return ''; }
/* a stand asks for a new ticket when online once its ticket is older than LIC.renewH hours (or it has a reason) */
export const ticketStale=(p, now)=>!p || now-p.iat>LIC.renewH*3600e3;
