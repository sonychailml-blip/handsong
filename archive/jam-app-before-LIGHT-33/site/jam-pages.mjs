/* SITE-24 — Handsong Jam's page handsong.app/jam/ (jam.handsong.app), English and Russian. Texts: tools/site/jam.mjs. It wears the look of
   Handsong's page /play/ (/space.css + /play.css + /space.js: the header, sections, tiles, reveal on scroll) with Jam's teal (.jm in
   /play.css). The pictures are Jam's own screens (tools/site-jam-shots.mjs → /img/jam/<lang>-<shot>). The page shell comes from
   tools/site-pages.mjs as helpers (no import cycle). */
import { JAM_SITE } from './jam.mjs';

const NL='\n';
export function jamPage(H){
  const { head, footer, esc, pathOf, LINKS, T, langSwitch, CHEVRON, EMBLEM }=H;
  const S=l=>JAM_SITE[l], p=(l,pg)=>pathOf(l,pg);
  const h1=a=>`${esc(a[0])}<i>${esc(a[1])}</i>`;
  const extra='<link rel="stylesheet" href="/space.css">\n<link rel="stylesheet" href="/play.css">\n<script defer src="/space.js"></script>';
  const shot=(l,name,alt,lazy=true)=>`<picture><source type="image/webp" srcset="/img/jam/${l}-${name}.webp"><img src="/img/jam/${l}-${name}.jpg" alt="${esc(alt)}" width="960" height="540" decoding="async"${lazy?' loading="lazy"':''}></picture>`;
  const icon=k=>({
    open:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><rect x="7" y="10" width="34" height="23" rx="3"/><path d="M18 40h12M24 33v7"/><circle cx="24" cy="21.5" r="3"/></svg>',
    ear:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M17 19a9 9 0 0 1 18 0c0 4.4-2.7 6.2-4.7 8-1.6 1.4-2.2 2.9-2.2 4.7a4.9 4.9 0 0 1-8.8 2.9M22.5 19.5a3.5 3.5 0 0 1 7 0c0 1.8-1.2 2.7-2.5 3.4"/><path d="M11 12.5a14 14 0 0 0 0 14M6.6 9.2a20 20 0 0 0 0 20.6"/></svg>',
    pinch:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M14 30c-2-6 0-14 7-17 4-2 9-1 11 2M21 13v13M28 14l-2 12M13 31c3 6 8 9 14 9 7 0 11-5 11-12v-4"/><circle cx="26.5" cy="27" r="3.4"/><path d="M33 9l2-3M37 13l3-1M36 5.5l1.5 1.5"/></svg>' })[k];
  const li=x=>`<li><b>${esc(x[0])}</b> <span>${esc(x[1])}</span></li>`;
  function top(l){ const N=S(l).nav;
    return `<header class="sp-top pl-top"><div class="wrap sp-top-in">
<a class="back sp-back" href="${p(l,'home')}">${CHEVRON}<span>${esc(T[l].back)}</span></a>
<a class="pl-brand plain" href="${p(l,'jam')}" aria-label="Handsong Jam">${EMBLEM}<span class="pl-word">hand·song <b class="jm-word">Jam</b></span></a>
<nav class="sp-nav" aria-label="${esc(T[l].nav.label)}"><a href="#how">${esc(N.how)}</a><a href="#features">${esc(N.features)}</a><a href="#faq">${esc(N.faq)}</a>${langSwitch(l,'jam',T[l])}<a class="btn btn-s sp-cta" href="${LINKS.jam}">${esc(N.play)}</a></nav>
</div></header>
`; }
  function chapter(l,c,i){
    return `<section id="${c.id}" class="sp-hsec pl-ch"><div class="wrap sp-hgrid sp-hgrid-shot${i%2?' pl-flip':''}">
<div class="sp-htext rv"><span class="sp-kicker">${esc(c.kicker)}</span><h2 class="sp-h2">${esc(c.h)}</h2>
${(c.p||[]).map(x=>`<p class="sp-body">${esc(x)}</p>`).join(NL)}${c.li ? `${NL}<ul class="sp-list">${NL}${c.li.map(li).join(NL)}${NL}</ul>` : ''}
</div>
<div class="rv pl-side"><figure class="pl-media"><a class="pl-zoom plain" href="/img/jam/${l}-${c.shot}.jpg" aria-label="${esc(c.alt)}">${shot(l,c.shot,c.alt)}</a></figure></div>
</div></section>`; }
  function page(l){ const X=S(l), Hh=X.hero;
    const body=`<section class="pl-hero"><div class="wrap pl-hero-in">
<div class="pl-hero-t">
<p class="sp-kicker">${esc(Hh.kicker)}</p>
<h1 class="sp-h1 pl-h1">${h1(Hh.h1)}</h1>
<p class="sp-lead">${esc(Hh.lead)}</p>
<div class="btns sp-hero-btns"><a class="btn btn-l sp-btn" href="${LINKS.jam}">${esc(Hh.play)}</a><a class="btn btn-l btn-ghost sp-ghost" href="#how">${esc(Hh.how)}</a></div>
<ul class="pl-facts">${Hh.facts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
</div>
<figure class="pl-media pl-hero-v">${shot(l,'field',Hh.alt,false)}</figure>
</div></section>
<section id="how" class="sp-sec pl-steps-sec"><div class="wrap">
<h2 class="sp-h2 sp-center rv">${esc(X.stepsH)}</h2>
<ol class="sp-steps">
${X.steps.map(([h,s],i)=>`<li class="sp-step rv"><span class="sp-step-n">${i+1}</span><span class="sp-step-ic">${icon(['open','ear','pinch'][i])}</span><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></li>`).join(NL)}
</ol>
</div></section>
<section class="sp-nums-sec" aria-label="Handsong Jam"><div class="wrap"><ul class="sp-nums pl-nums">
${X.nums.map(([n,s])=>`<li class="rv"><b data-count="${n}">${n}</b><span>${esc(s)}</span></li>`).join(NL)}
</ul></div></section>
<section id="features" class="sp-sec pl-toc-sec"><div class="wrap">
<h2 class="sp-h2 rv">${esc(X.tocH)}</h2>
<nav class="pl-toc rv" aria-label="${esc(X.tocH)}"><ol>
${[...X.ch.map(c=>[c.id,c.h]), ['more',X.moreH], ['privacy',X.privH], ['faq',X.faqH]].map(([id,t])=>`<li><a href="#${id}">${esc(t)}</a></li>`).join(NL)}
</ol></nav>
</div></section>
${X.ch.map((c,i)=>chapter(l,c,i)).join(NL)}
<section id="more" class="sp-sec"><div class="wrap">
<h2 class="sp-h2 rv">${esc(X.moreH)}</h2>
<div class="sp-tiles pl-tiles-3">
${X.more.map(([h,s])=>`<div class="sp-tile rv"><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></div>`).join(NL)}
</div>
</div></section>
<section id="privacy" class="sp-sec"><div class="wrap"><div class="sp-priv rv">
<span class="sp-priv-ic" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false"><path d="M24 5l15 6v11c0 10-6 17-15 21C15 39 9 32 9 22V11z"/><path d="M17 24l5 5 9-10"/></svg></span>
<div><h2 class="sp-h3 sp-priv-h">${esc(X.privH)}</h2><p class="sp-soft">${esc(X.privP)}</p></div>
</div></div></section>
<section id="faq" class="sp-sec"><div class="wrap pl-faq-wrap">
<h2 class="sp-h2 rv">${esc(X.faqH)}</h2>
<div class="sp-faq rv">
${X.faq.map(([q,a])=>`<details class="sp-q"><summary>${esc(q)}</summary><p class="sp-soft">${esc(a)}</p></details>`).join(NL)}
</div>
</div></section>
<section id="play" class="sp-band-wrap"><div class="wrap"><div class="sp-band pl-band rv">${EMBLEM}<div class="sp-band-col"><h2 class="sp-h2">${esc(X.bandH)}</h2><p class="sp-soft">${esc(X.bandP)}</p></div>
<div class="sp-band-btns"><a class="btn btn-l sp-btn" href="${LINKS.jam}">${esc(Hh.play)}</a><a class="btn btn-l btn-ghost sp-ghost" href="${p(l,'light')}">${esc(X.bandLight)}</a></div></div>
<div class="pl-after rv"><p class="sp-fine">${esc(X.mailP)} <a class="sp-mail" href="mailto:${LINKS.email}">${LINKS.email}</a></p></div>
</div></section>
`;
    return head(l,'jam',X.title,X.desc,{ extra, body:'sp pl jm', og:'/img/jam-og.jpg' })+top(l)+`<main>${NL}${body}</main>${NL}`+footer(l); }
  return { build:l=>page(l) };
}
