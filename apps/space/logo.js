/* SPACE-10 — THE CLIENT'S LOGO: a picture the operator chooses on this device (the operator's panel), shown in the top-right corner — large on
   the waiting screen, smaller while someone plays. It is read and scaled here (at most LOGO.maxW × LOGO.maxH; PNG keeps transparency) and
   stored in this app's localStorage as a data URL. It never leaves the device (no upload, no network: rule #33). */
import { nsKey } from '../../core/storens.js';

export const LOGO=Object.freeze({ key:'handsong.standLogo', maxW:800, maxH:400, maxChars:2000000 });
const $=id=>document.getElementById(id);
const load=()=>{ try{ return localStorage.getItem(nsKey(LOGO.key)); }catch(e){ return null; } };
const save=v=>{ try{ localStorage.setItem(nsKey(LOGO.key), v); return true; }catch(e){ return false; } };
export const logoOf=()=>load();
/* the stored picture on screen (or none) */
export function logoApply(){ const el=$('spaceLogo'); if(!el) return; const u=load();
  if(u){ if(el.getAttribute('src')!==u) el.setAttribute('src', u); el.hidden=false; } else { el.removeAttribute('src'); el.hidden=true; } }
/* a file the operator picked → scaled, stored, shown; resolves false when it is not a picture this browser can read (nothing changes then) */
export function logoFromFile(file){
  return new Promise(res=>{ if(!file || !/^image\//.test(file.type||'')) return res(false);
    const url=URL.createObjectURL(file), im=new Image();
    im.onerror=()=>{ URL.revokeObjectURL(url); res(false); };
    im.onload=()=>{ URL.revokeObjectURL(url);
      const nw=im.naturalWidth||LOGO.maxW, nh=im.naturalHeight||LOGO.maxH/2, k=Math.min(1, LOGO.maxW/nw, LOGO.maxH/nh);
      const w=Math.max(1, Math.round(nw*k)), h=Math.max(1, Math.round(nh*k)), c=document.createElement('canvas'); c.width=w; c.height=h;
      let d=null; try{ c.getContext('2d').drawImage(im, 0, 0, w, h); d=c.toDataURL('image/png'); if(d.length>LOGO.maxChars) d=c.toDataURL('image/webp', 0.9); }catch(e){ d=null; }
      if(!d || d.length>LOGO.maxChars || !save(d)) return res(false);
      logoApply(); res(true); };
    im.src=url; }); }
export function logoClear(){ try{ localStorage.removeItem(nsKey(LOGO.key)); }catch(e){} logoApply(); }
