/* SPACE-31 — how the checks open a locked Space stand: their servers answer apps/space/pure/lickey.js with the TEST public key (testKeyJs), and
   a Space page's context starts with a ticket signed by the TEST private key in its storage (spaceTicketInit). No build trusts the test key: the
   shipped stand trusts only the real one, whose private half lives in Vercel. */
import { readFileSync } from 'node:fs';
import { createPrivateKey, sign } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE=path.dirname(fileURLToPath(import.meta.url));
const TK=JSON.parse(readFileSync(path.join(HERE, 'test-key.json'), 'utf8'));
export const TEST_KEY='PRBE-TEST-ZZZZ', TEST_DEV='probe0device0test00';
export const LICKEY_PATH=/\/apps\/space\/pure\/lickey\.js$/;
export const testKeyJs=()=>'export const LIC_PUB=Object.freeze('+JSON.stringify({ kty:TK.pub.kty, crv:TK.pub.crv, x:TK.pub.x, y:TK.pub.y })+');\n';
const b64u=b=>Buffer.from(b).toString('base64url');
/* a ticket for the test computer, signed by the test key; fields as the server writes them (apps/space/pure/licence.js ticketPayload) */
export function testTicket(o={}){ const now=Date.now(), p={ v:1, k:TEST_KEY, d:TEST_DEV, n:'', t:'year', iat:now, exp:now+20*365*864e5, end:now+20*365*864e5, hrs:720, ...o };
  const body=b64u(JSON.stringify(p)); return body+'.'+b64u(sign('sha256', Buffer.from(body), { key:createPrivateKey({ key:TK.priv, format:'jwk' }), dsaEncoding:'ieee-p1363' })); }
/* the init script and its argument for context.addInitScript: the stand's licence record in Space's own storage name, unless one is there */
export function spaceTicketInit(o){ return [rec=>{ try{ if(!localStorage.getItem('handsong.space.standLic')) localStorage.setItem('handsong.space.standLic', JSON.stringify(rec)); }catch(e){} },
  { key:TEST_KEY, dev:TEST_DEV, ticket:testTicket(o), seenMax:0, runMin:0 }]; }
/* probe only: the test private key, to sign tickets inside a probe page (only the runner hands it over; production has no tools/) */
export const testPrivJwk=()=>({ ...TK.priv });
