/* LIGHT-3 — LIGHT'S HANDS: core/gestures/hands.js and roles.js COPIED and cut to what Light offers (option B, the founder 2026-11-27): one role,
   the solo; each hand's function note / hold / theremin / effects (handFn.ld); the effects hand drives its finger's chain entries (core captureFx);
   the playing hand's horizontal is the note's volume, its depth drives the chain's play:z values (reverb). Removed with their branches: chords
   and their palette, bass, drums, the looper hand, the expression hand, split halves, the register band (no Light mode shows one), the
   tutorial taps, calibration (LIGHT-4). Every kept line keeps core's arithmetic and order — the probe compares this machine's note calls with
   core's on the same synthetic hands. Notes go to apps/light/engine.js (no recorder). */
import { FINGER_TIPS, PINCH_HOLD, REV_NEAR, REV_RANGE, WATCHDOG_MS, volAmp } from '../../core/config.js';
import { fxChainOf, chainKeyOf, trackChainKeyOf, FX_VOL, flipX, leadIdx, handFn, handFnOf, playsNotes, isLeadMode, pinchFingers, sx, sy, handSide, rectOctReg, volFloor } from '../../core/state.js';
import { IVX, rectGrid, rectLayout, rectBase, rectNoteAt, thereminHz, periodOf, CUR } from '../../core/scales.js';
import { fxSnapshot, FX_GLIDE_KEY, fxInstance, fxHandRange, setTrackRouteOf } from '../../core/audio.js';
import { canvas } from '../../core/vision.js';
import { clamp01, clamp, dist, pinchRatios, minFinger, touchedFingers, emaS, degHyst } from '../../core/gestures/features.js';
import { fxParamsOf, captureFx } from '../../core/gestures/fxhand.js';
import { lightNoteOn, lightNoteOff } from './engine.js';

const ROLE='ld', HANDS={}, monoOwner={ ld:null };
/* the effects sensitivity (LIGHT-4 sets it; 1 = core's own law, and 1*x is exactly x) */
let fxSens=1;
export const setLightFxSens=v=>{ fxSens= v>0 ? +v : 1; };
/* LIGHT-3b, the menus: the hand travel (the depth law's range × this; 1 = core's law) and each hand's octave shift (whole periods; 0 = core's) */
let travel=1, depthLaw=null; const octShift={ L:0, R:0 };
/* LIGHT-4: the hand setup's calibrated law (apps/light/calib.js), or null = the plain law below */
export const setLightDepthLaw=f=>{ depthLaw= typeof f==="function" ? f : null; };
export const setLightTravel=v=>{ travel= v>0 ? +v : 1; };
export const setLightOctShift=(hand,n)=>{ if(hand==='L'||hand==='R') octShift[hand]=Math.max(-3, Math.min(3, Math.round(+n||0))); };
export const lightOctShift=hand=>octShift[hand]||0;
/* LIGHT-6b (the founder): EACH PLAYING HAND ITS OWN REVERB. The engine's second solo head (its «track» head — Light has no tracks) takes the LEFT
   hand's voices (the router at each attack, core setTrackRouteOf); its chain holds the same bus effects (boot.js lightTrackChain). Each hand's depth
   drives the play:z values of ITS chain; every other value of the live chain (the effects hand's delay, the fixed tail) is mirrored into the second
   one each frame (lightMirrorFx). Off = core's single reverb (the comparison row turns it off). */
let perHand=true;
const TRACK_SOLO=trackChainKeyOf(chainKeyOf(ROLE));
export const lightTrackKey=()=>TRACK_SOLO;
const routeLeft=owner=> perHand && typeof owner==='string' && /^lead:L(:|$)/.test(owner);
export function setLightPerHandReverb(on){ perHand=!!on; setTrackRouteOf(routeLeft); }
export const lightChainOfHand=key=>chainOfHand(key);
/* LIGHT-6c (the founder): THE VOLUME BY HAND. Only the right hand plays: as core (quiet at the left edge, loud at the right). Only the left hand plays:
   mirrored (loud at the left edge, quiet at the right). Both play: the right hand loudest at the right edge, the left at the left, each quietest
   toward the centre. Off = core's law for every hand (the comparison row turns it off). x is the screen position (mirroring already in sx). */
let mirrorVol=true;
export const setLightMirrorVolume=on=>{ mirrorVol=!!on; };
/* LIGHT-11: a timbre per hand — side ('L'|'R') → the engine's timbre position; none set: the live solo timbre, exactly core's payload */
/* LIGHT-13 (the founder: «hard to bring all four fingers to the thumb — one ends a little too far»): Light's own pinch distances — wider than core's
   PINCH_ON 0.20 / PINCH_OFF 0.25 (thumb tip → finger tip over wrist → index base), wider still for the ring and little fingers; core's law
   otherwise (in strictly below `on`, out above `off`). Probe only: setLightCoreLaws(true) = core's distances and core's frozen hold (row «LIGHT hands = core hands»).
   LIGHT-15 (the founder): in hold, a finger pinched later takes the note under the hand NOW, the held fingers keep theirs. */
export const LIGHT_PINCH=Object.freeze({ on:Object.freeze([0.25, 0.25, 0.27, 0.29]), off:Object.freeze([0.31, 0.31, 0.33, 0.35]) });
let corePinch=false;
export const setLightCoreLaws=v=>{ corePinch=!!v; };
function lightTouched(r, prev){
  if(corePinch) return touchedFingers(r, prev);
  const now=new Set();
  for(let i=0;i<FINGER_TIPS.length;i++){ const v=r[FINGER_TIPS[i]]; if(prev.has(i) ? v<=LIGHT_PINCH.off[i] : v<LIGHT_PINCH.on[i]) now.add(i); }
  return now;
}
let instOf=null;
export const setLightInstOf=f=>{ instOf= typeof f==='function' ? f : null; };
export function volX(key, x, rx0, rx1){
  const plain=clamp01((x-rx0)/(rx1-rx0)); if(!mirrorVol) return plain;
  const both=playsNotes(handFn.ld.L) && playsNotes(handFn.ld.R), left=handSide(key)==='L', mid=(rx0+rx1)/2;
  if(both) return left ? clamp01((mid-x)/(mid-rx0)) : clamp01((x-mid)/(rx1-mid));
  return left ? 1-plain : plain; }   // the shell's REV bar shows the playing hand's own reverb
setTrackRouteOf(routeLeft);
const chainOfHand=key=> perHand && handSide(key)==='L' ? TRACK_SOLO : chainKeyOf(ROLE);
const mirrored=new Map(); let trackFx=[];
export const setLightTrackFx=ids=>{ trackFx=[...ids]; mirrored.clear(); };   // boot.js: the bus effects the second chain was built with
export function lightMirrorFx(){ const live=chainKeyOf(ROLE);
  for(const eff of fxChainOf(live)){ if(!trackFx.includes(eff.fxId)) continue; const L=fxParamsOf(live,eff.fxId), T=fxParamsOf(TRACK_SOLO,eff.fxId);
    eff.params.forEach((pa,i)=>{ if(pa.mode==='drive' && pa.hand==='play' && pa.axis==='z') return; const a=L[i], b=T[i]; if(!a||!b) return; const v=a.get(), k=eff.fxId+':'+i; if(mirrored.get(k)!==v){ mirrored.set(k,v); b.set(v); } }); } }

/* ── roles.js, cut to the solo ── */
function depthOf(S,lm){ if(S.hsF==null) S.hsF=emaS(S,'hs',dist(lm[0],lm[9]),0.15); return S.hsF; }   // ONE smoothing step per hand per frame
const depthN=(S,lm)=>{ if(depthLaw){ if(S.calF==null) S.calF=depthLaw(S,lm); if(S.calF!=null) return S.calF; } return clamp01((REV_NEAR-depthOf(S,lm))/(travel===1 ? REV_RANGE : REV_RANGE*travel)); };   // calibrated: one step per hand per frame (S.calF memo)
const polyZone=z=> z===ROLE && !isLeadMode(z), leadZone=z=> z===ROLE && isLeadMode(z);
const liveKey=(key,finger=null)=> 'lead:'+handSide(key)+(finger==null?'':':'+finger), monoKey=()=>'lead:M';
const wOn=(own,p,live)=>lightNoteOn(own,p,live), wOff=own=>lightNoteOff(own);
const noteHand=key=> playsNotes(handFnOf(key,ROLE));
function noteVolOf(zk,xn,zOf){
  const eff=fxChainOf(zk).find(e=>e&&e.fxId===FX_VOL), pa=eff&&eff.params[0];
  if(pa && pa.mode==='fixed' && pa.v01!=null) return pa.v01;
  const [lo,hi]=fxHandRange(FX_VOL,'amt');
  if(pa && pa.mode==='drive' && pa.hand==='fx'){ const inst=fxInstance(zk,FX_VOL), c=inst ? inst.params[0].cur : null; if(c!=null) return lo+(hi-lo)*c; }
  const z = pa && pa.mode==='drive' && pa.hand==='play' && pa.axis==='z' && zOf;
  const a = z ? zOf() : xn;
  const v = (pa&&pa.inv) ? 1-a : a, r=lo+(hi-lo)*v;
  if(volFloor==null) return r;
  return Math.sqrt(volFloor+(1-volFloor)*volAmp(r));
}

/* LIGHT-28 (the founder): every finger touching the thumb drives its effect — one capture over all of them (core's captureFx per finger, the
   entries joined), made again whenever the set changes: the bases are the values now and the thumb's place now, so a finger joining or leaving
   never makes a value jump */
function captureFxSet(S, fingers, lm, H){ const ent=[]; for(const f of fingers){ captureFx(S,f,lm,H); if(S.adj) ent.push(...S.adj.ent); }
  S.fxSet=fingers.join(); S.fxF=[...fingers];
  S.adj= ent.length ? { finger:fingers[0], fingers:[...fingers], p0:{ x:lm[4].x, y:lm[4].y*H, z:null }, ent } : null; }
function otherPinched(key){ for(const k in HANDS){ if(k!==key){ const S=HANDS[k]; if(S.pinch&&S.zone===ROLE) return k; } } return null; }
function endPinch(key,S){
  if(S.pinch){
    if(polyZone(S.zone)){ for(const kk of (S.snd||[])) wOff(kk); }
    else if(leadZone(S.zone) && monoOwner.ld===key){ const nx=otherPinched(key); if(nx) monoOwner.ld=nx; else{ wOff(monoKey()); monoOwner.ld=null; } }
  }
  S.pinch=false; S.adj=null; S.deg=-1; S.slot=-1; S.rect=null;
  S.snd=[]; S.fing={}; S.order=[]; S.touch=new Set();
  S.fn=null; S.fxSet=null; S.fxF=null;
}
/* a voice mode changed (the hands menu, LIGHT-3 later): the solo hands' state follows it, as core's voiceModeReset */
export function lightVoiceModeReset(){
  monoOwner.ld=null;
  for(const k in HANDS){ const S=HANDS[k]; if(!S.pinch||S.zone!==ROLE) continue; S.snd=[]; S.fing={}; if(isLeadMode(ROLE)) monoOwner.ld=k; }
}
/* every hand forgotten (a scale, key or hand-function change: the notes were silenced by the caller) */
export function lightHandsReset(){ for(const k of Object.keys(HANDS)) delete HANDS[k]; monoOwner.ld=null; }

/* HAND1-style probe clock: while set, the machine takes its time and play-field size from it and the app loop's calls are ignored */
let PRB=null, prbCall=false, prbKeep=null;
const nowMs=()=> PRB ? PRB.t : performance.now();
export function lightHandsProbe(clk){
  if(clk && !PRB){ prbKeep={ hands:{ ...HANDS }, mono:monoOwner.ld }; for(const k in HANDS) delete HANDS[k]; monoOwner.ld=null; }
  else if(!clk && PRB && prbKeep){ for(const k in HANDS) delete HANDS[k]; Object.assign(HANDS, prbKeep.hands); monoOwner.ld=prbKeep.mono; prbKeep=null; }
  PRB=clk||null;
}
export function lightProcessHandsProbe(res){ prbCall=true; try{ lightProcessHands(res); } finally { prbCall=false; } }

export function lightProcessHands(res){
  if(PRB && !prbCall) return;
  const W=PRB?PRB.W:canvas.width, H=PRB?PRB.H:canvas.height, now=nowMs();
  const seen=new Set(), hands=(res&&res.landmarks)?res.landmarks:[], heads=(res&&(res.handednesses||res.handedness))||[];
  for(let i=0;i<hands.length;i++){
    const lm=hands[i];
    let key=(heads[i]&&heads[i][0]&&heads[i][0].categoryName)||('H'+i);
    if(seen.has(key)) key+=i;
    seen.add(key);
    const S=HANDS[key]||(HANDS[key]={ pinch:false, deg:-1, oct:0, regOct:0, slot:-1, zone:null, vol:.6, adj:null, sm:{}, fn:null, touch:new Set(), order:[], fing:{}, snd:[] });
    S.seen=now; S.lm=lm; S.hsF=null; S.calF=null;
    const rx0=0, rx1=W;
    const r=pinchRatios(lm), [mf0,mv]=minFinger(r);
    const prevTouch=S.touch||new Set(), touch=lightTouched(r,prevTouch);
    S.order=(S.order||[]).filter(f=>touch.has(f));
    for(let f=0;f<FINGER_TIPS.length;f++) if(touch.has(f)&&!S.order.includes(f)) S.order.push(f);
    S.touch=touch;
    const multi=pinchFingers>1;
    const pf = multi ? (S.order.length?S.order[0]:FINGER_TIPS.indexOf(mf0)) : FINGER_TIPS.indexOf(mf0);
    const mf = FINGER_TIPS[pf];

    if(!S.pinch&&touch.size){
      S.pinch=true; S.oct=pf; S.deg=-1; S.sm={}; S.fing={}; S.rect=null;
      S.role=ROLE; S.rx0=rx0; S.rx1=rx1;
      S.zone = handFnOf(key,ROLE)==='fx' ? 'fx' : noteHand(key) ? ROLE : null;   // Light offers fx / note / hold / therm only
      S.fn = S.zone===ROLE ? handFnOf(key,ROLE) : null;
      if(multi && leadZone(S.zone)) S.oct=FINGER_TIPS.indexOf(mf0);
      if(S.zone==='fx'){ if(multi) captureFxSet(S, S.order.length ? [...S.order] : [pf], lm, H); else captureFx(S,FINGER_TIPS.indexOf(mf),lm,H); }   // LIGHT-28
      else if(S.zone===ROLE && leadZone(S.zone)) monoOwner.ld=key;
    }else if(S.pinch){
      if(!touch.size){ endPinch(key,S); }
      else if(multi && S.zone==='fx'){ if(S.order.join()!==S.fxSet){ S.oct=S.order[0]; captureFxSet(S, [...S.order], lm, H); } }   // LIGHT-28: a finger joined or left
      else if(!(multi&&polyZone(S.zone))&&mv<PINCH_HOLD&&FINGER_TIPS.indexOf(mf0)!==S.oct&&S.fn!=='hold'){
        S.oct=FINGER_TIPS.indexOf(mf0);
        if(S.zone==='fx'&&S.adj) captureFx(S,FINGER_TIPS.indexOf(mf0),lm,H);
      }
      else if(multi&&polyZone(S.zone)&&touch.size&&S.oct!==pf) S.oct=pf;
    }

    if(S.pinch){
      const tip=lm[FINGER_TIPS[S.oct]];
      const x=emaS(S,'x',sx(tip.x,W),0.4), y=emaS(S,'y',sy(tip.y,H),0.4);
      S.x=x; S.y=y;
      if(S.zone==='fx'){
        const A=S.adj;
        if(A){
          const hs=depthOf(S,lm);
          if(A.p0.z==null) A.p0.z=hs;
          const off={ x:(flipX(lm[4].x)-flipX(A.p0.x))/0.7, y:(A.p0.y-lm[4].y*H)/(H*0.7), z:(hs-A.p0.z)/REV_RANGE };
          for(const e of A.ent){ const pa=e.pa;
            if(pa.mode!=='drive' || pa.hand!=='fx') continue;
            const d=off[pa.axis]||0;
            e.set(clamp01(e.base+fxSens*(pa.inv?-d:d))); }
        }
      }else if(S.zone===ROLE){
        const rectPlay=rectGrid(), thereminOn=S.fn==='therm', holdOn=S.fn==='hold';
        const RL = rectPlay?rectLayout():null;
        const base = rectPlay ? rectBase(rectOctReg(ROLE)) : S.oct;
        const poly=polyZone(S.zone);
        const act = !poly ? [] : thereminOn ? [S.oct] : (multi ? S.order : [S.oct]).filter(f=>!rectPlay||f<RL.k).slice(0,pinchFingers);
        const idle = poly ? act.length===0 : (rectPlay && !thereminOn && S.oct>=RL.k);
        if(idle){ S.deg=-1; S.slot=-1; }
        else if(thereminOn){ const th=thereminHz(y,H,base); S.deg=th.deg; S.regOct=th.oct; S.slot=rectPlay?th.slot:-1; S.hz=th.hz; }
        else if(holdOn && S.deg>=0 && (corePinch || !poly)){ /* core's hold: the place frozen from the first frame */ }   // LIGHT-15: poly hold follows the hand; each held finger keeps its note (S.fing)
        else if(rectPlay){
          S.rect=degHyst(y,RL.bands,H,S.rect==null?-1:S.rect);
          const rr=clamp(S.rect-RL.regBands,0,RL.rects-1), g=clamp(rr*RL.k+S.oct, 0, RL.notes-1), n=rectNoteAt(g,base);
          S.deg=n.deg; S.regOct=n.oct; S.slot=g;
        }else{ S.deg=degHyst(y,IVX().length,H,S.deg); S.regOct=S.oct; S.slot=-1; }
        if(poly&&!idle){
          for(const f of act){
            if(holdOn && S.fing[f]) continue;
            if(rectPlay){ const g=clamp(Math.floor(S.slot/RL.k)*RL.k+f, 0, RL.notes-1), n=rectNoteAt(g,base); S.fing[f]={ deg:n.deg, oct:n.oct, slot:g }; }
            else if(thereminOn) S.fing[f]={ deg:S.deg, oct:S.regOct, slot:S.slot };
            else S.fing[f]={ deg:S.deg, oct:f, slot:-1 };
          }
          for(const f of Object.keys(S.fing)) if(!act.includes(+f)) delete S.fing[f];
        }
        const xn=volX(key,x,rx0,rx1), zk=chainKeyOf(ROLE);   // LIGHT-6c: the mirrored volume (off = core's law)
        S.vol=noteVolOf(zk,xn,()=>depthN(S,lm));
        for(const eff of fxChainOf(zk)){
          if(!eff||eff.fxId===FX_VOL) continue;
          let ps=null;
          eff.params.forEach((pa,i)=>{ if(pa.mode!=='drive' || pa.hand!=='play' || pa.axis!=='x') return; if(!ps) ps=fxParamsOf(zk,eff.fxId); const p=ps[i]; if(p) p.set(pa.inv ? 1-xn : xn); });
        }
        const noteFx=m=> thereminOn && m && m[FX_GLIDE_KEY]!=null ? (({[FX_GLIDE_KEY]:_g, ...rest})=>rest)(m) : m;
        const sh=octShift[handSide(key)]||0, liveHz= thereminOn ? (sh ? S.hz*Math.pow(periodOf(CUR()), sh) : S.hz) : null;   // the hand's octave shift (0: exactly core's values)
        const inst= instOf ? (instOf(handSide(key)) ?? leadIdx) : leadIdx;   // LIGHT-11: the hand's own timbre
        const payload=(deg,oct,fxSnap)=>({ deg, oct:sh ? oct+sh : oct, vol:S.vol, fx:fxSnap, inst });
        if(poly){
          const noteKey=f=> (multi&&!thereminOn) ? liveKey(key,f) : liveKey(key);
          const keys=act.map(noteKey), prevSnd=S.snd||[];
          for(const kk of prevSnd) if(!keys.includes(kk)) wOff(kk);
          S.snd=keys;
          if(!idle){ const fxSnap=noteFx(fxSnapshot(zk));
            for(const f of act){ const n=S.fing[f]; if(!n) continue; wOn(noteKey(f), payload(n.deg,n.oct,fxSnap), liveHz); } }
        }else if(idle){ if(monoOwner.ld===key) wOff(monoKey()); }
        else if(monoOwner.ld===key){ const fxSnap=noteFx(fxSnapshot(zk)); wOn(monoKey(), payload(S.deg,S.regOct,fxSnap), liveHz); }
      }
    }
    /* the playing hand's depth → the chain's play:z values (absolute: nearer 0 … farther 1); nothing written while no playing hand is seen */
    if(noteHand(key)){
      const vD=depthN(S,lm), ck=chainOfHand(key);   // LIGHT-6b: written into this hand's own chain; the entries are the live chain's (the second chain has no list of its own in the state)
      for(const eff of fxChainOf(chainKeyOf(ROLE))){
        if(!eff||eff.fxId===FX_VOL) continue;
        if(ck!==chainKeyOf(ROLE) && !trackFx.includes(eff.fxId)) continue;   // LIGHT-14: after the empty-entry check
        let ps=null;
        eff.params.forEach((pa,i)=>{ if(pa.mode!=='drive' || pa.hand!=='play' || pa.axis!=='z') return; if(!ps) ps=fxParamsOf(ck,eff.fxId); const p=ps[i]; if(p) p.set(pa.inv ? 1-vD : vD); });
      }
    }
  }
  /* the watchdog: a hand gone mid-pinch is released after WATCHDOG_MS (forgives a tracking blink) */
  for(const k of Object.keys(HANDS)){ const S=HANDS[k]; if(!seen.has(k)&&now-S.seen>WATCHDOG_MS){ endPinch(k,S); delete HANDS[k]; } }
  if(monoOwner.ld&&!HANDS[monoOwner.ld]){ wOff(monoKey()); monoOwner.ld=null; }
  if(perHand && !PRB) lightMirrorFx();   // the effects hand's values reach the second hand's chain too
}

/* what the drawing and the bars need of each hand in view (canvas px; read-only) */
/* LIGHT-13b: the reverb mix a playing hand drives now (0…1, its own chain) — the rings show it */
const revOf=key=>{ const ps=fxParamsOf(chainOfHand(key),'reverb')||[], p=ps.find(q=>q && q.key==='mix')||ps[2]; return p ? Math.max(0, Math.min(1, p.get())) : 0; };
/* LIGHT-27: the value the effects hand's finger f drives now (0…1; the effect whose parameter the chain gives to that finger — what its bar shows) */
const fxAmtOf=f=>{ const ck=chainKeyOf('ld');
  for(const e of fxChainOf(ck)){ const i=e.params.findIndex(q=>q.mode==='drive' && q.hand==='fx' && q.finger===f); if(i<0) continue; const p=(fxParamsOf(ck, e.fxId)||[])[i]; return p ? Math.max(0, Math.min(1, +p.get()||0)) : 0; }
  return 0; };
export function lightHandsView(){
  const now=nowMs(), W=canvas.width, H=canvas.height, out=[];
  for(const k in HANDS){ const S=HANDS[k], lm=S.lm; if(!lm || now-S.seen>WATCHDOG_MS) continue;
    const tip=FINGER_TIPS[S.pinch && S.oct>=0 ? S.oct : 0]||8;
    out.push({ key:k, x:sx((lm[4].x+lm[tip].x)/2, W), y:sy((lm[4].y+lm[tip].y)/2, H), pinch:!!S.pinch, play:noteHand(k), finger: S.pinch && S.oct>=0 ? S.oct : -1,
      zone:S.zone, fn:S.fn, vol:S.vol, slot:S.slot, deg:S.deg, oct:S.regOct, fing:{ ...(S.fing||{}) }, lm, rev: S.pinch && noteHand(k) ? revOf(k) : 0, touch:[...(S.touch||[])],
      amt: S.pinch && !noteHand(k) && S.oct>=0 ? fxAmtOf(S.oct) : 0, fxf: S.pinch && !noteHand(k) ? (S.fxF ? [...S.fxF] : S.oct>=0 ? [S.oct] : []) : [], amts: S.pinch && !noteHand(k) && S.fxF ? S.fxF.map(fxAmtOf) : null, across: sx(lm[5].x, W)-sx(lm[17].x, W) }); }   // LIGHT-27: amt = the pinched effect's value; across > 0 = the index knuckle right of the little finger's on screen
  return out;
}
