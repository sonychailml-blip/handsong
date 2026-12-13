/* LIGHT-19 / LIGHT-21 — SONG LINKS. play.handsong.app/?song=<id> opens Light set up as in that song's clip. The links live in published posts for
   good, so the format is built to survive changes to Light (the founder, 2026-11-30: «nothing must break later»):
   · a song starts from SONG_BASE (Light's start values of format 1, fixed here — not read from the profile, so a later default never changes an old
     song), then its own fields; a setting added later gets its value in SONG_BASE, so old songs get a known one, never the person's last;
   · ALIASES redirect an old id to a new one — a song, a sound (timbre) or a scale — chains allowed, cycles refused;
   · a sound or scale that is gone (and has no alias) falls back: a sound to the first available of its group (each song names its hands' groups),
     a scale to the song's own fallback, else the first scale Light offers — a link never opens broken;
   · PUBLISHED lists every song id that has been in a post: never removed, never reused (a retired one keeps an alias);
   · validateSongs(...) is pure and checks all of it (row «LIGHT song links», with CONTROLS); the site's «Songs» page is generated from this file.
   Only the song's id is in the address. Each entry equals its clip's setup (tools/perform checks it before a post carries the link). */
export const SONG_FORMAT=1;
export const SONG_BASE=Object.freeze({ a4:440, field:'rect', hands:{ L:'fx', R:'note' }, timbre:{ L:'solo.supersaw', R:'solo.supersaw' }, oct:{ L:0, R:0 }, fx:{ dly:0.25, vib:0.2, trm:0, bri:1 } });
const S=(o)=>Object.freeze(o);
export const SONGS=Object.freeze({
  carol:  S({ v:1, title:{ en:'Carol of the Bells', ru:'Щедрик' }, by:{ en:'Mykola Leontovych, 1916', ru:'Микола Леонтович, 1916' },
    scale:'natural-minor', key:7, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.firefly' }, group:{ L:'strings', R:'keys' }, oct:{ L:-1, R:1 }, fx:{ dly:0.05, vib:0.1, trm:0, bri:0.9 } }),
  jingle: S({ v:1, title:{ en:'Jingle Bells', ru:'Jingle Bells' }, by:{ en:'James Lord Pierpont, 1857', ru:'Джеймс Лорд Пирпонт, 1857' },
    scale:'major', key:7, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-round', R:'solo.firefly' }, group:{ L:'bass', R:'keys' }, oct:{ L:-1, R:0 }, fx:{ dly:0.3, vib:0.12, trm:0, bri:1 } }),
  silent: S({ v:1, title:{ en:'Silent Night', ru:'Тихая ночь' }, by:{ en:'Franz Xaver Gruber, 1818', ru:'Франц Ксавер Грубер, 1818' },
    scale:'major', key:0, field:'rect', hands:{ L:'hold', R:'hold' }, timbre:{ L:'solo.firefly', R:'solo.organ' }, group:{ L:'keys', R:'keys' }, oct:{ L:-1, R:0 }, fx:{ dly:0.12, vib:0.22, trm:0, bri:0.85 } }),
  wewish: S({ v:1, title:{ en:'We Wish You a Merry Christmas', ru:'We Wish You a Merry Christmas' }, by:{ en:'English traditional', ru:'английская народная' },
    scale:'major', key:7, field:'rect', hands:{ L:'note', R:'hold' }, timbre:{ L:'light/bass-round', R:'solo.reed' }, group:{ L:'bass', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.22, vib:0.1, trm:0, bri:1 } }),
  ode:    S({ v:1, title:{ en:'Ode to Joy', ru:'Ода к радости' }, by:{ en:'Ludwig van Beethoven, 1824', ru:'Людвиг ван Бетховен, 1824' },
    scale:'major', key:2, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.kalimba' }, group:{ L:'strings', R:'other' }, oct:{ L:-1, R:0 }, fx:{ dly:0.18, vib:0.08, trm:0, bri:1 } }),
  auld:   S({ v:1, title:{ en:'Auld Lang Syne', ru:'Auld Lang Syne' }, by:{ en:'Scottish traditional', ru:'шотландская народная' },
    scale:'major', key:5, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-round', R:'solo.organ' }, group:{ L:'bass', R:'keys' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.15, trm:0, bri:0.9 } }),
  chords: S({ v:1, title:{ en:'Chords in C (a lesson)', ru:'Аккорды в до (урок)' }, by:{ en:'Handsong lesson', ru:'урок Handsong' },
    scale:'chromatic', key:0, field:'rect', hands:{ L:'hold', R:'hold' }, timbre:{ L:'solo.organ', R:'solo.organ' }, group:{ L:'keys', R:'keys' }, oct:{ L:0, R:0 }, fx:{ dly:0, vib:0.08, trm:0, bri:0.9 } }),
  joy: S({ v:1, title:{ en:'Joy to the World', ru:'Joy to the World' }, by:{ en:'Lowell Mason, 1839', ru:'Лоуэлл Мейсон, 1839' },
    scale:'major', key:2, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-synth', R:'light/brass' }, group:{ L:'bass', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.06, vib:0.1, trm:0, bri:0.95 } }),
  deck: S({ v:1, title:{ en:'Deck the Halls', ru:'Deck the Halls' }, by:{ en:'Welsh traditional', ru:'валлийская народная' },
    scale:'chromatic', key:5, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-round', R:'solo.reed' }, group:{ L:'bass', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.1, trm:0, bri:1 } }),
  tannenbaum: S({ v:1, title:{ en:'O Christmas Tree', ru:'О, ёлочка (O Tannenbaum)' }, by:{ en:'German traditional', ru:'немецкая народная' },
    scale:'major', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'solo.firefly', R:'solo.breath-flute' }, group:{ L:'keys', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.1, vib:0.2, trm:0, bri:0.95 } }),
  hark: S({ v:1, title:{ en:'Hark! The Herald Angels Sing', ru:'Hark! The Herald Angels Sing' }, by:{ en:'Felix Mendelssohn, 1840', ru:'Феликс Мендельсон, 1840' },
    scale:'major', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.organ' }, group:{ L:'strings', R:'keys' }, oct:{ L:-1, R:0 }, fx:{ dly:0.06, vib:0.12, trm:0, bri:0.95 } }),
  birthday: S({ v:1, title:{ en:'Happy Birthday to You', ru:'Happy Birthday to You' }, by:{ en:'Patty and Mildred Hill, 1893', ru:'Патти и Милдред Хилл, 1893' },
    scale:'major', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'solo.organ', R:'solo.kalimba' }, group:{ L:'keys', R:'other' }, oct:{ L:-1, R:0 }, fx:{ dly:0.12, vib:0.08, trm:0, bri:0.95 } }),
  lullaby: S({ v:1, title:{ en:"Brahms' Lullaby", ru:'Колыбельная Брамса' }, by:{ en:'Johannes Brahms, 1868', ru:'Иоганнес Брамс, 1868' },
    scale:'major', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.firefly' }, group:{ L:'strings', R:'keys' }, oct:{ L:-1, R:0 }, fx:{ dly:0.14, vib:0.08, trm:0, bri:0.9 } }),
  elise: S({ v:1, title:{ en:'Für Elise', ru:'К Элизе' }, by:{ en:'Ludwig van Beethoven, 1810', ru:'Людвиг ван Бетховен, 1810' },
    scale:'chromatic', key:11, field:'rect', hands:{ L:'hold', R:'hold' }, timbre:{ L:'solo.firefly', R:'solo.firefly' }, group:{ L:'keys', R:'keys' }, oct:{ L:-2, R:0 }, fx:{ dly:0.06, vib:0.04, trm:0, bri:0.95 } }),
  together: S({ v:1, title:{ en:'Together', ru:'Вместе (Together)' }, by:{ en:'Handsong original', ru:'Handsong' },
    scale:'minor-penta', key:9, field:'rect', hands:{ L:'fx', R:'note' }, timbre:{ L:'solo.supersaw', R:'solo.supersaw' }, group:{ L:'lead', R:'lead' }, oct:{ L:0, R:0 }, fx:{ dly:0.05, vib:0.05, trm:0, bri:0.6 } }),
  'mode-dorian': S({ v:1, title:{ en:'Dorian mode (a lesson)', ru:'Дорийский лад (урок)' }, by:{ en:'Handsong lesson', ru:'урок Handsong' },
    scale:'dorian', key:2, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.reed' }, group:{ L:'strings', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.12, trm:0, bri:0.95 } }),
  'mode-phrygian': S({ v:1, title:{ en:'Phrygian mode (a lesson)', ru:'Фригийский лад (урок)' }, by:{ en:'Handsong lesson', ru:'урок Handsong' },
    scale:'phrygian', key:4, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.reed' }, group:{ L:'strings', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.12, trm:0, bri:0.95 } }),
  'mode-lydian': S({ v:1, title:{ en:'Lydian mode (a lesson)', ru:'Лидийский лад (урок)' }, by:{ en:'Handsong lesson', ru:'урок Handsong' },
    scale:'lydian', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.reed' }, group:{ L:'strings', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.12, trm:0, bri:0.95 } }),
  'mode-mixolydian': S({ v:1, title:{ en:'Mixolydian mode (a lesson)', ru:'Миксолидийский лад (урок)' }, by:{ en:'Handsong lesson', ru:'урок Handsong' },
    scale:'mixolydian', key:7, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.reed' }, group:{ L:'strings', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.12, trm:0, bri:0.95 } }),
  'mode-harmonic-minor': S({ v:1, title:{ en:'Harmonic minor (a lesson)', ru:'Гармонический минор (урок)' }, by:{ en:'Handsong lesson', ru:'урок Handsong' },
    scale:'harmonic-minor', key:9, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.reed' }, group:{ L:'strings', R:'winds' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.12, trm:0, bri:0.95 } }),
});
/* ids that have been in a post (VIDEO-LOG / post.md): never removed or reused; a retired one is redirected in ALIASES.song */
export const PUBLISHED=Object.freeze(['carol','jingle','silent','wewish','ode','auld','chords','joy','deck','tannenbaum','hark','birthday','lullaby','elise','together',
  'mode-dorian','mode-phrygian','mode-lydian','mode-mixolydian','mode-harmonic-minor']);   // chords: the guide's chord lessons (SITE-13)
/* old id → new id (e.g. a sound replaced by a better one: 'light/strings':'light/strings2'); empty today */
export const ALIASES=Object.freeze({ song:Object.freeze({}), timbre:Object.freeze({}), scale:Object.freeze({}) });
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
/* follow an alias chain; null on a cycle */
export function aliasOf(kind, id, table=ALIASES){ const t=table[kind]||{}, seen=new Set(); let x=id; while(own(t,x)){ if(seen.has(x)) return null; seen.add(x); x=t[x]; } return x; }
/* the song a raw id names (through ALIASES.song), or null */
export function songIdOf(raw, songs=SONGS, table=ALIASES){ if(typeof raw!=='string' || !raw) return null; const id=aliasOf('song', raw, table); return id && own(songs, id) ? id : null; }
/* the song asked for in the address, or null */
export function songFromUrl(){ try{ return songIdOf(new URLSearchParams(location.search).get('song')); }catch(e){ return null; } }
/* the address without ?song (other parameters kept), so a reload keeps the person's own changes */
export function songUrlForget(){ try{ const u=new URL(location.href); if(!u.searchParams.has('song')) return; u.searchParams.delete('song'); history.replaceState(history.state, '', u.pathname+(u.search||'')+u.hash); }catch(e){} }
/* a song's title in a language (English when it has none) */
export const songTitle=(id, lang)=>{ const s=own(SONGS, id) ? SONGS[id] : null; return s ? (s.title[lang]||s.title.en) : ''; };
/* the setup a song asks for, resolved against what Light offers now: sounds { id, group } and scale ids. Every alias followed; a gone sound → the
   first of its group; a gone scale → the song's fallback, else Light's first. Returns { setup, notes } (notes: what was redirected or replaced) */
export function resolveSong(entry, offer, table=ALIASES){
  const notes=[], hasT=id=>offer.timbres.some(t=>t.id===id), hasS=id=>offer.scales.includes(id);
  const timbre={}, base=SONG_BASE;
  for(const h of ['L','R']){ let id=aliasOf('timbre', entry.timbre[h], table);
    if(id!==entry.timbre[h]) notes.push(`${h} sound ${entry.timbre[h]} → ${id}`);
    if(!id || !hasT(id)){ const g=entry.group && entry.group[h], alt=offer.timbres.find(t=>t.group===g); notes.push(`${h} sound ${id} not offered → ${alt ? alt.id : base.timbre[h]}`); id= alt ? alt.id : base.timbre[h]; }
    timbre[h]=id; }
  let scale=aliasOf('scale', entry.scale, table); if(scale!==entry.scale) notes.push(`scale ${entry.scale} → ${scale}`);
  if(!scale || !hasS(scale)){ const alt= entry.fallback && hasS(entry.fallback) ? entry.fallback : offer.scales[0]; notes.push(`scale ${scale} not offered → ${alt}`); scale=alt; }
  return { setup:{ scale, key:entry.key, a4:entry.a4||base.a4, field:entry.field||base.field, hands:{ ...base.hands, ...entry.hands }, timbre, oct:{ ...base.oct, ...entry.oct }, fx:{ ...base.fx, ...entry.fx } }, notes };
}
/* every rule of the format, against what Light offers (pure; the probe row runs it and its CONTROLS): a list of problems, empty when sound */
export function validateSongs(offer, songs=SONGS, published=PUBLISHED, table=ALIASES){
  const bad=[], fns=['fx','note','hold','therm'];
  for(const kind of ['song','timbre','scale']) for(const k of Object.keys(table[kind]||{})) if(aliasOf(kind, k, table)===null) bad.push(`alias cycle: ${kind} ${k}`);
  for(const k of Object.keys(table.song||{})) if(own(songs,k)) bad.push(`song ${k} is both a song and an alias`);
  for(const id of published) if(!songIdOf(id, songs, table)) bad.push(`published song ${id} no longer opens`);
  for(const [id,e] of Object.entries(songs)){
    if(e.v!==SONG_FORMAT) bad.push(`${id}: format ${e.v}, not ${SONG_FORMAT}`);
    if(!e.title || !e.title.en) bad.push(`${id}: no English title`);
    if(!Number.isInteger(e.key) || e.key<0 || e.key>11) bad.push(`${id}: key ${e.key}`);
    for(const h of ['L','R']){ if(!fns.includes(e.hands[h])) bad.push(`${id}: ${h} function ${e.hands[h]}`); if(!e.group || !offer.timbres.some(t=>t.group===e.group[h])) bad.push(`${id}: ${h} group ${e.group && e.group[h]} not offered`); }
    const r=resolveSong(e, offer, table); for(const n of r.notes) if(/not offered/.test(n)) bad.push(`${id}: ${n}`); }
  return bad;
}
