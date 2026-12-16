/* SITE-21 — Handsong's page handsong.app/play/ (Light, play.handsong.app): every feature in detail, English and Russian. Texts: tools/site/play.mjs.
   It wears the Space pages' look (/space.css, /space.js: the header, sections, tiles, reveal on scroll) plus /play.css (the hero, the
   framed loops and pictures, the chips, the effect colours). Loops are muted until the visitor turns the sound on; they play only while
   seen (space.js). The pictures are the guide's real screenshots (tools/site-guide-shots.mjs); the loops are cut from our published clips.
   The page shell comes from tools/site-pages.mjs as helpers (no import cycle). SITE-22: the guide /guide/ (texts tools/site/guide.mjs) and the
   songs /songs/ wear the same look and header — one section of three pages: features, guide, songs. */
import { PLAY_SITE } from './play.mjs';
import { GUIDE } from './guide.mjs';
import { SONGS, PUBLISHED } from '../../apps/light/songs.js';

const NL='\n';
/* the songs on the Songs page (the same rule as tools/site-pages.mjs songsPage: no lessons) */
export const playSongIds=()=>[...PUBLISHED.filter(id=>SONGS[id]).reverse(), ...Object.keys(SONGS).filter(id=>!PUBLISHED.includes(id))].filter(id=>id!=='chords' && !id.startsWith('mode-'));

export function playPage(H){
  const { head, footer, esc, pathOf, LINKS, T, langSwitch, CHEVRON, EMBLEM }=H;
  const S=l=>PLAY_SITE[l], p=(l,pg)=>pathOf(l,pg);
  const h1=a=>`${esc(a[0])}<i>${esc(a[1])}</i>`;
  const extra='<link rel="stylesheet" href="/space.css">\n<link rel="stylesheet" href="/play.css">\n<script defer src="/space.js"></script>';
  const shot=(l,name,alt,lazy=true,dir='guide')=>`<picture><source type="image/webp" srcset="/img/${dir}/${l}-${name}.webp"><img src="/img/${dir}/${l}-${name}.jpg" alt="${esc(alt)}" width="960" height="540" decoding="async"${lazy?' loading="lazy"':''}></picture>`;
  /* a muted loop: controls stay for a page without the script (space.js takes them away and plays it while seen) */
  const loop=(l,name,alt,w=960,h=540,eager=false)=>{ const X=S(l).hero;
    return `<video src="/video/play-${name}.mp4" poster="/video/play-${name}-poster.jpg" width="${w}" height="${h}" muted loop playsinline controls preload="${eager?'metadata':'none'}" data-loop aria-label="${esc(alt)}" title="${esc(alt)}"></video>
<button class="sp-sound pl-snd" type="button" hidden data-on="${esc(X.soundOff)}" data-off="${esc(X.sound)}" aria-pressed="false">${esc(X.sound)}</button>`; };
  const icon=k=>({
    hand:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M17 26V12a2.5 2.5 0 0 1 5 0v11M22 23V9a2.5 2.5 0 0 1 5 0v14M27 23V11a2.5 2.5 0 0 1 5 0v14M32 25v-8a2.5 2.5 0 0 1 5 0v13c0 8-5 13-12 13-5 0-8-2-11-6l-5-7a2.5 2.5 0 0 1 4-3l3 3"/></svg>',
    pinch:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M14 30c-2-6 0-14 7-17 4-2 9-1 11 2M21 13v13M28 14l-2 12M13 31c3 6 8 9 14 9 7 0 11-5 11-12v-4"/><circle cx="26.5" cy="27" r="3.4"/><path d="M33 9l2-3M37 13l3-1M36 5.5l1.5 1.5"/></svg>',
    open:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><rect x="7" y="10" width="34" height="23" rx="3"/><path d="M18 40h12M24 33v7"/><circle cx="24" cy="21.5" r="3"/></svg>',
    ear:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M17 19a9 9 0 0 1 18 0c0 4.4-2.7 6.2-4.7 8-1.6 1.4-2.2 2.9-2.2 4.7a4.9 4.9 0 0 1-8.8 2.9M22.5 19.5a3.5 3.5 0 0 1 7 0c0 1.8-1.2 2.7-2.5 3.4"/><path d="M11 12.5a14 14 0 0 0 0 14M6.6 9.2a20 20 0 0 0 0 20.6"/></svg>' })[k];   // LIGHT-33: the ear, from Jam's page
  const li=x=>`<li><b>${esc(x[0])}</b> <span>${esc(x[1])}</span></li>`;

  function top(l,pg){ const N=S(l).nav, cur=k=>k===pg?' aria-current="page"':'';
    return `<header class="sp-top pl-top"><div class="wrap sp-top-in">
<a class="back sp-back" href="${p(l,'home')}">${CHEVRON}<span>${esc(T[l].back)}</span></a>
<a class="pl-brand plain" href="${p(l,'light')}" aria-label="Handsong">${EMBLEM}<span class="pl-word">hand·song</span></a>
<nav class="sp-nav" aria-label="${esc(T[l].nav.label)}"><a href="${pg==='light' ? '' : p(l,'light')}#features"${cur('light')}>${esc(N.features)}</a><a href="${p(l,'guide')}"${cur('guide')}>${esc(N.guide)}</a><a href="${p(l,'songs')}"${cur('songs')}>${esc(N.songs)}</a>${langSwitch(l,pg,T[l])}<a class="btn btn-s sp-cta" href="${LINKS.light}">${esc(N.play)}</a></nav>
</div></header>
`; }

  /* LIGHT-33: a chapter of «Play along» (jam) wears Jam's teal and shows Jam's own screens (/img/jam/) */
  function chapter(l,c,i,jam=false){ const dir= jam ? 'jam' : 'guide';
    const media= c.video ? `<figure class="pl-media">${loop(l,c.video,c.alt)}</figure>` : `<figure class="pl-media"><a class="pl-zoom plain" href="/img/${dir}/${l}-${c.shot}.jpg" aria-label="${esc(c.alt)}">${shot(l,c.shot,c.alt,true,dir)}</a></figure>`;
    const groups= c.groups ? `<div class="pl-groups">${NL}${c.groups.map(([g,xs])=>`<div class="pl-group"><span class="sp-label">${esc(g)}</span><ul class="pl-chips">${xs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join(NL)}${NL}</div>` : '';
    const fxs= c.fxs ? `<ul class="pl-fx">${NL}${c.fxs.map(([k,f,n,s])=>`<li class="pl-${k}"><i aria-hidden="true"></i><b>${esc(n)}</b><span>${esc(f)} · ${esc(s)}</span></li>`).join(NL)}${NL}</ul>` : '';
    return `<section id="${c.id}" class="sp-hsec pl-ch${jam?' jm':''}"><div class="wrap sp-hgrid sp-hgrid-shot${i%2?' pl-flip':''}">
<div class="sp-htext rv"><span class="sp-kicker">${esc(c.kicker)}</span><h2 class="sp-h2">${esc(c.h)}</h2>
${(c.p||[]).map(x=>`<p class="sp-body">${esc(x)}</p>`).join(NL)}${c.li ? `${NL}<ul class="sp-list">${NL}${c.li.map(li).join(NL)}${NL}</ul>` : ''}${fxs ? NL+fxs : ''}${groups ? NL+groups : ''}${(c.after||[]).map(x=>`${NL}<p class="sp-soft">${esc(x)}</p>`).join('')}${c.more ? `${NL}<div class="btns"><a class="btn btn-ghost sp-ghost" href="${p(l,'guide')}#${c.more[1].split('#')[1]}">${esc(c.more[0])}</a></div>` : ''}
</div>
<div class="rv pl-side">${media}</div>
</div></section>`; }

  /* LIGHT-33 (Jam merged into Light): «Play along with any song» — its intro, three steps, Jam's chapters and three tiles, in Jam's teal */
  function along(l){ const A=S(l).along;
    return `<section id="along" class="sp-sec pl-steps-sec jm"><div class="wrap">
<p class="sp-kicker sp-center rv">${esc(A.kicker)}</p>
<h2 class="sp-h2 sp-center rv">${esc(A.h)}</h2>
<p class="sp-lead sp-center rv">${esc(A.lead)}</p>
<ol class="sp-steps">
${A.steps.map(([h,s],i)=>`<li class="sp-step rv"><span class="sp-step-n">${i+1}</span><span class="sp-step-ic">${icon(['open','ear','pinch'][i])}</span><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></li>`).join(NL)}
</ol>
<div class="btns sp-hero-btns pl-along-go rv"><a class="btn btn-l sp-btn" href="${LINKS.jam}">${esc(A.go)}</a></div>
</div></section>
${A.ch.map((c,i)=>chapter(l,c,i,true)).join(NL)}
<section class="sp-sec jm"><div class="wrap">
<div class="sp-tiles pl-tiles-3">
${A.more.map(([h,s])=>`<div class="sp-tile rv"><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></div>`).join(NL)}
</div>
</div></section>`; }

  function page(l){ const X=S(l), Hh=X.hero, ids=playSongIds();
    const nums=X.nums.map(([n,s],i)=>[i===4 ? String(ids.length) : n, s]);   // the songs count follows the Songs page
    const songChips=ids.map(id=>{ const e=SONGS[id], ti=e.title[l]||e.title.en; return `<li><a href="${LINKS.light}/?song=${id}">${esc(ti)}</a></li>`; }).join('');
    const body=`<section class="pl-hero"><div class="wrap pl-hero-in">
<div class="pl-hero-t">
<p class="sp-kicker">${esc(Hh.kicker)}</p>
<h1 class="sp-h1 pl-h1">${h1(Hh.h1)}</h1>
<p class="sp-lead">${esc(Hh.lead)}</p>
<div class="btns sp-hero-btns"><a class="btn btn-l sp-btn" href="${LINKS.light}">${esc(Hh.play)}</a><a class="btn btn-l btn-ghost sp-ghost" href="${p(l,'guide')}">${esc(Hh.guide)}</a></div>
<ul class="pl-facts">${Hh.facts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
</div>
<figure class="pl-media pl-hero-v">${loop(l,'hero',Hh.videoLabel,1280,720,true)}</figure>
</div></section>
<section class="sp-sec pl-steps-sec"><div class="wrap">
<h2 class="sp-h2 sp-center rv">${esc(X.stepsH)}</h2>
<ol class="sp-steps">
${X.steps.map(([h,s],i)=>`<li class="sp-step rv"><span class="sp-step-n">${i+1}</span><span class="sp-step-ic">${icon(['open','hand','pinch'][i])}</span><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></li>`).join(NL)}
</ol>
</div></section>
<section class="sp-nums-sec" aria-label="Handsong"><div class="wrap"><ul class="sp-nums pl-nums">
${nums.map(([n,s])=>`<li class="rv"><b data-count="${n}">${n}</b><span>${esc(s)}</span></li>`).join(NL)}
</ul></div></section>
<section id="features" class="sp-sec pl-toc-sec"><div class="wrap">
<h2 class="sp-h2 rv">${esc(X.tocH)}</h2>
<nav class="pl-toc rv" aria-label="${esc(X.tocH)}"><ol>
${[...X.ch.map(c=>[c.id,c.h]), ['more',X.moreH], ['along',X.along.h], ['songs',X.songsH], ['clip',X.clipH], ['anywhere',X.anyH], ['glance',X.glanceH]].map(([id,t])=>`<li><a href="#${id}">${esc(t)}</a></li>`).join(NL)}
</ol></nav>
</div></section>
${X.ch.map((c,i)=>chapter(l,c,i)).join(NL)}
<section id="more" class="sp-sec"><div class="wrap">
<h2 class="sp-h2 rv">${esc(X.moreH)}</h2>
<div class="sp-tiles pl-tiles-3">
${X.more.map(([h,s])=>`<div class="sp-tile rv"><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></div>`).join(NL)}
</div>
</div></section>
${along(l)}
<section id="songs" class="sp-sec"><div class="wrap sp-hgrid sp-hgrid-shot">
<div class="sp-htext rv"><h2 class="sp-h2">${esc(X.songsH)}</h2><p class="sp-body">${esc(X.songsP)}</p>
<ul class="sp-list">
${X.songsLi.map(li).join(NL)}
</ul>
<div class="btns"><a class="btn sp-btn" href="${p(l,'songs')}">${esc(X.songsBtn)}</a><a class="btn btn-ghost sp-ghost" href="${p(l,'guide')}#chords">${esc(X.guideBtn)}</a></div>
</div>
<div class="rv"><ul class="pl-songs">${songChips}</ul></div>
</div></section>
<section id="clip" class="sp-sec"><div class="wrap"><div class="pl-clip rv">
<span class="pl-rec" aria-hidden="true"><i></i></span>
<div><h2 class="sp-h2">${esc(X.clipH)}</h2><p class="sp-body">${esc(X.clipP)}</p></div>
</div></div></section>
<section id="anywhere" class="sp-sec"><div class="wrap">
<h2 class="sp-h2 rv">${esc(X.anyH)}</h2>
<div class="sp-tiles">
${X.any.map(([h,s])=>`<div class="sp-tile rv"><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></div>`).join(NL)}
</div>
</div></section>
<section id="privacy" class="sp-sec"><div class="wrap"><div class="sp-priv rv">
<span class="sp-priv-ic" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false"><path d="M24 5l15 6v11c0 10-6 17-15 21C15 39 9 32 9 22V11z"/><path d="M17 24l5 5 9-10"/></svg></span>
<div><h2 class="sp-h3 sp-priv-h">${esc(X.privH)}</h2><p class="sp-soft">${esc(X.privP)}</p></div>
</div></div></section>
<section id="glance" class="sp-sec"><div class="wrap">
<h2 class="sp-h2 rv">${esc(X.glanceH)}</h2>
<ul class="pl-glance rv">
${X.glance.map(x=>`<li>${esc(x)}</li>`).join(NL)}
</ul>
</div></section>
<section id="faq" class="sp-sec"><div class="wrap pl-faq-wrap">
<h2 class="sp-h2 rv">${esc(X.faqH)}</h2>
<div class="sp-faq rv">
${X.faq.map(([q,a])=>`<details class="sp-q"><summary>${esc(q)}</summary><p class="sp-soft">${esc(a)}</p></details>`).join(NL)}
</div>
</div></section>
<section id="play" class="sp-band-wrap"><div class="wrap"><div class="sp-band pl-band rv">${EMBLEM}<div class="sp-band-col"><h2 class="sp-h2">${esc(X.bandH)}</h2><p class="sp-soft">${esc(X.bandP)}</p></div>
<div class="sp-band-btns"><a class="btn btn-l sp-btn" href="${LINKS.light}">${esc(Hh.play)}</a><a class="btn btn-l btn-ghost sp-ghost" href="${p(l,'songs')}">${esc(X.bandSongs)}</a></div></div>
<div class="pl-after rv"><span class="sp-label">${esc(X.bandWatch)}</span><div class="btns">
<a class="btn btn-ghost sp-ghost" href="${LINKS.youtube}" rel="me noopener">YouTube</a>
<a class="btn btn-ghost sp-ghost" href="${LINKS.tiktok}" rel="me noopener">TikTok</a>
<a class="btn btn-ghost sp-ghost" href="${LINKS.instagram}" rel="me noopener">Instagram</a>
</div><p class="sp-fine">${esc(X.mailP)} <a class="sp-mail" href="mailto:${LINKS.email}">${LINKS.email}</a></p></div>
</div></section>
`;
    return head(l,'light',X.title,X.desc,{ extra, body:'sp pl', og:'/img/play-og.jpg' })+top(l,'light')+`<main>${NL}${body}</main>${NL}`+footer(l); }

  /* the hero of the guide and the songs */
  const subHero=(X,btns,more='')=>`<section class="pl-phero"><div class="wrap pl-phero-in">
<p class="sp-kicker">${esc(X.label)}</p>
<h1 class="sp-h1 pl-h1">${h1(X.h1)}</h1>
<p class="sp-lead">${esc(X.lead)}</p>${btns ? `${NL}<div class="btns sp-hero-btns">${btns}</div>` : ''}${more}
</div></section>
`;
  const socials=`<div class="btns">
<a class="btn btn-ghost sp-ghost" href="${LINKS.youtube}" rel="me noopener">YouTube</a>
<a class="btn btn-ghost sp-ghost" href="${LINKS.tiktok}" rel="me noopener">TikTok</a>
<a class="btn btn-ghost sp-ghost" href="${LINKS.instagram}" rel="me noopener">Instagram</a>
</div>`;
  const band=(h,txt,btns,after='')=>`<section class="sp-band-wrap"><div class="wrap"><div class="sp-band pl-band rv">${EMBLEM}<div class="sp-band-col"><h2 class="sp-h2">${esc(h)}</h2>${txt ? `<p class="sp-soft">${esc(txt)}</p>` : ''}</div>
<div class="sp-band-btns">${btns}</div></div>${after}
</div></section>
`;

  /* ---------- the guide (SITE-10's texts, SITE-22's look): a section per topic, its picture beside it when it has one ---------- */
  function guidePage(l){ const G=GUIDE[l], X=S(l); let k=0;
    const gli=x=>Array.isArray(x) ? li(x) : `<li><span>${esc(x)}</span></li>`;
    const vids=s=>s.videos ? `${NL}<div class="pl-vids">${s.videos.map(v=>`<figure class="pl-vid"><div class="pl-media"><video src="${v.src}" poster="${v.poster}" width="960" height="540" controls preload="none" playsinline aria-label="${esc(v.label)}" title="${esc(v.label)}"></video></div><figcaption class="sp-fine">${esc(v.label)}</figcaption></figure>`).join('')}</div>` : '';
    const sec=s=>{ const text=`<div class="sp-htext rv"><h2 class="sp-h2">${esc(s.h)}</h2>
${(s.p||[]).map(x=>`<p class="sp-body">${esc(x)}</p>`).join(NL)}${s.li ? `${NL}<ul class="sp-list">${NL}${s.li.map(gli).join(NL)}${NL}</ul>` : ''}${(s.after||[]).map(x=>`${NL}<p class="sp-body">${esc(x)}</p>`).join('')}${vids(s)}
</div>`;
      if(!s.shot) return `<section id="${s.id}" class="sp-hsec pl-ch pl-g"><div class="wrap pl-gtext${s.videos?' pl-gwide':''}">
${text}
</div></section>`;
      const flip=(k++)%2;
      return `<section id="${s.id}" class="sp-hsec pl-ch pl-g"><div class="wrap sp-hgrid sp-hgrid-shot${flip?' pl-flip':''}">
${text}
<div class="rv pl-side"><figure class="pl-shot"><div class="pl-media"><a class="pl-zoom plain" href="/img/guide/${l}-${s.shot}.jpg" aria-label="${esc(s.cap)}">${shot(l,s.shot,s.cap)}</a></div><figcaption class="sp-fine">${esc(s.cap)}</figcaption></figure></div>
</div></section>`; };
    const toc=`${NL}<nav class="pl-toc pl-toc-hero" aria-label="${esc(G.tocH)}"><span class="sp-label">${esc(G.tocH)}</span><ol>
${G.sections.map(s=>`<li><a href="#${s.id}">${esc(s.h)}</a></li>`).join(NL)}
</ol></nav>`;
    const body=subHero(G, `<a class="btn btn-l sp-btn" href="${LINKS.light}">${esc(G.go)}</a><a class="btn btn-l btn-ghost sp-ghost" href="${p(l,'light')}#features">${esc(X.nav.features)}</a>`, toc)+
      G.sections.map(sec).join(NL)+NL+
      band(G.band, '', `<a class="btn btn-l sp-btn" href="${LINKS.light}">${esc(G.go)}</a><a class="btn btn-l btn-ghost sp-ghost" href="${p(l,'songs')}">${esc(X.bandSongs)}</a>`,
        `${NL}<div class="pl-after rv"><p class="sp-fine">${esc(G.mail)} <a class="sp-mail" href="mailto:${LINKS.email}">${LINKS.email}</a></p></div>`);
    return head(l,'guide',G.title,G.desc,{ extra, body:'sp pl', og:'/img/play-og.jpg' })+top(l,'guide')+`<main>${NL}${body}</main>${NL}`+footer(l); }

  /* ---------- the songs (SITE-11's list, SITE-22's look): each opens Handsong set up for it ---------- */
  function songsPage(l){ const P=T[l].songs, X=S(l);
    const card=id=>{ const e=SONGS[id], ti=e.title[l]||e.title.en, by=e.by ? (e.by[l]||e.by.en) : '';
      return `<li class="pl-song rv"><span class="pl-song-t"><b>${esc(ti)}</b>${by ? `<span class="sp-fine">${esc(by)}</span>` : ''}</span><a class="btn sp-btn" href="${LINKS.light}/?song=${id}">${esc(P.play)}</a></li>`; };
    const body=subHero(P, '', `${NL}<p class="sp-fine pl-note">${esc(P.note)}</p>`)+`<section class="sp-sec pl-songs-sec"><div class="wrap"><ul class="pl-songlist">
${playSongIds().map(card).join(NL)}
</ul></div></section>
`+band(T[l].light.band, '', socials, `${NL}<div class="pl-after rv"><a class="btn btn-ghost sp-ghost" href="${p(l,'guide')}">${esc(X.nav.guide)}</a><a class="btn btn-ghost sp-ghost" href="${p(l,'light')}#features">${esc(X.nav.features)}</a></div>`);
    return head(l,'songs',P.title,P.desc,{ extra, body:'sp pl', og:'/img/play-og.jpg' })+top(l,'songs')+`<main>${NL}${body}</main>${NL}`+footer(l); }

  return { build:(l,pg)=> pg==='guide' ? guidePage(l) : pg==='songs' ? songsPage(l) : page(l) };
}
