/* LIGHT-19 — SONG LINKS. play.handsong.app/?song=<id> opens Light set up as in that song's clip: the scale and key, the field, each hand's
   function, sound and octaves, the effects. Applied once at the start, after the kept choices (the song wins; afterwards they are kept as any
   other choice), then the address loses its ?song (a reload keeps what the person changed since). Only the song's id is in the address.
   Each entry equals its clip's setup (tools/perform/pieces/<id>.mjs); tools/perform checks the two agree before a post carries the link. */
export const SONGS=Object.freeze({
  carol:   { name:'Carol of the Bells',  scale:'natural-minor', key:7, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings',    R:'solo.firefly' },      oct:{ L:-1, R:1 }, fx:{ dly:0.05, vib:0.1,  trm:0, bri:0.9 } },
  jingle:  { name:'Jingle Bells',        scale:'major',         key:7, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-round', R:'solo.firefly' },      oct:{ L:-1, R:0 }, fx:{ dly:0.3,  vib:0.12, trm:0, bri:1 } },
  silent:  { name:'Silent Night',        scale:'major',         key:0, field:'rect', hands:{ L:'hold', R:'hold' }, timbre:{ L:'solo.firefly',     R:'solo.organ' }, oct:{ L:-1, R:0 }, fx:{ dly:0.12, vib:0.22, trm:0, bri:0.85 } },
  wewish:  { name:'We Wish You a Merry Christmas', scale:'major', key:7, field:'rect', hands:{ L:'note', R:'hold' }, timbre:{ L:'light/bass-round', R:'solo.reed' },     oct:{ L:-1, R:0 }, fx:{ dly:0.22, vib:0.1,  trm:0, bri:1 } },
  ode:     { name:'Ode to Joy',          scale:'major',         key:2, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings',    R:'solo.kalimba' },      oct:{ L:-1, R:0 }, fx:{ dly:0.18, vib:0.08, trm:0, bri:1 } },
  auld:    { name:'Auld Lang Syne',      scale:'major',         key:5, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-round', R:'solo.organ' },        oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.15, trm:0, bri:0.9 } },
});
/* the song asked for in the address (a known id only), or null */
export function songFromUrl(){ try{ const id=new URLSearchParams(location.search).get('song'); return id && Object.prototype.hasOwnProperty.call(SONGS, id) ? id : null; }catch(e){ return null; } }
/* the address without ?song (other parameters kept), so a reload keeps the person's own changes */
export function songUrlForget(){ try{ const u=new URL(location.href); if(!u.searchParams.has('song')) return; u.searchParams.delete('song'); history.replaceState(history.state, '', u.pathname+(u.search||'')+u.hash); }catch(e){} }
