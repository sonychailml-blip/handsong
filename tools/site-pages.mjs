/* SITE-1 — THE BRAND SITE'S PAGES from one template: apps/site/{,play/,night/,demo/,space/}index.html (SITE-4: + play/, Handsong) in English, the same under ru/, the
   bilingual 404.html, sitemap.xml and robots.txt. The texts live in tools/site/texts.mjs. The written files are plain static HTML (no
   build step on the host); tools/site-check.mjs fails when a page differs from what this tool makes.
     node tools/site-pages.mjs           report which files are out of date (exit 1 if any)
     node tools/site-pages.mjs --write   write them */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { T, LINKS, ORIGIN } from './site/texts.mjs';
import { GUIDE } from './site/guide.mjs';
import { SONGS, PUBLISHED } from '../apps/light/songs.js';   // SITE-11: the «Songs» page is made from Light's own list (one source)

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE=path.join(ROOT,'apps/site');
export const CSP="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";
export const PAGES=['home','light','night','demo','space','guide','songs'];   // SITE-10: + the guide to Handsong   // SITE-4: + Handsong (play.handsong.app), first   // SITE-2: «Install» renamed «Space» (/install redirects: apps/site/vercel.json)
const SLUG={ home:'/', light:'/play/', night:'/night/', demo:'/demo/', space:'/space/', guide:'/guide/', songs:'/songs/' };
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export const pathOf=(lang,page)=>T[lang].prefix+SLUG[page];
const other=l=>l==='en'?'ru':'en';

const CHEVRON='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 6l-6 6 6 6"/></svg>';
const EMBLEM='<span class="emblem" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
const pic=(name,w,h,alt,lazy)=>`<picture><source type="image/webp" srcset="/img/${name}.webp"><img src="/img/${name}.jpg" alt="${esc(alt)}" width="${w}" height="${h}" decoding="async"${lazy?' loading="lazy"':''}></picture>`;
/* the Space picture: the stand's own screen on a projected wall (SITE-16: its waiting screen with the ring mark, in the page's language), a visitor in front */
const wall=(lang,alt,lazy)=>`<span class="wall"${alt?` role="img" aria-label="${esc(alt)}"`:''}><span class="wall-proj">${pic('space-wall-'+lang,720,405,'',lazy)}</span><span class="wall-beam"></span><span class="wall-person"></span></span>`;

function langSwitch(lang,page,t){
  const a=l=>l===lang ? `<span class="on" aria-current="page" lang="${l}">${l.toUpperCase()}</span>` : `<a href="${pathOf(l,page)}" lang="${l}" hreflang="${l}" data-lang="${l}" title="${esc(T[l].name)}">${l.toUpperCase()}</a>`;
  return `<span class="lang" role="group" aria-label="${esc(t.nav.lang)}">${a('ru')}${a('en')}</span>`;
}
function head(lang,page,title,desc){
  const t=T[lang], url=ORIGIN+pathOf(lang,page);
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${ORIGIN+pathOf('en',page)}">
<link rel="alternate" hreflang="ru" href="${ORIGIN+pathOf('ru',page)}">
<link rel="alternate" hreflang="x-default" href="${ORIGIN+pathOf('en',page)}">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0f1012">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/img/icon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Handsong">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${t.ogLocale}">
<meta property="og:locale:alternate" content="${T[other(lang)].ogLocale}">
<meta property="og:image" content="${ORIGIN}/img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="hand·song">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${ORIGIN}/img/og.jpg">
<link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/literata-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">
<script src="/site.js"></script>
<script src="/va.js"></script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
`;
}
function footer(lang,id){
  const t=T[lang].footer;
  return `<footer class="foot"${id?` id="${id}"`:''}>
<div class="wrap foot-in">
<div class="foot-col"><span class="wordmark wordmark-s">hand·song</span><span class="fine">${esc(t.tag)}</span></div>
<div class="foot-col"><span class="kicker">${esc(t.contact)}</span><span class="email">${LINKS.email}</span></div>
<div class="foot-col"><span class="kicker">${esc(t.social)}</span><div class="btns">
<a class="btn btn-ghost btn-s" href="${LINKS.youtube}" rel="me noopener">YouTube</a>
<a class="btn btn-ghost btn-s" href="${LINKS.instagram}" rel="me noopener">Instagram</a>
<a class="btn btn-ghost btn-s" href="${LINKS.tiktok}" rel="me noopener">TikTok</a>
</div></div>
</div>
</footer>
</body>
</html>
`;
}
function appHeader(lang,page){
  const t=T[lang];
  return `<header class="wrap top">
<a class="back" href="${pathOf(lang,'home')}">${CHEVRON}${esc(t.back)}</a>
<div class="top-r"><a class="wordmark wordmark-s plain" href="${pathOf(lang,'home')}" aria-label="${esc(t.brandHome)}">hand·song</a>${langSwitch(lang,page,t)}</div>
</header>
`;
}
const h1=(a)=>`${esc(a[0])}<i>${esc(a[1])}</i>`;
/* a video block is left out until the video exists: pass { src, poster } in a page's text (videoSrc) and the layout's slot takes it */
const video=(h,v,label)=>{ if(!v) return ''; const el=`<video class="video" src="${v.src}" poster="${v.poster}" controls preload="none" playsinline${label ? ` aria-label="${esc(label)}" title="${esc(label)}"` : ''}></video>`;
  return h ? `<div class="col"><h2 class="h2">${esc(h)}</h2>${el}</div>` : el; };

const socials=cls=>`<div class="btns${cls?' '+cls:''}">
<a class="btn btn-ghost" href="${LINKS.youtube}" rel="me noopener">YouTube</a>
<a class="btn btn-ghost" href="${LINKS.tiktok}" rel="me noopener">TikTok</a>
<a class="btn btn-ghost" href="${LINKS.instagram}" rel="me noopener">Instagram</a>
</div>`;   // SITE-8: the clips' channels
function home(lang){
  const t=T[lang], H=t.home, C=H.cards, p=l=>pathOf(lang,l);
  const card=(k,picHtml,go,goHref,more,moreHref)=>`<article class="app app-${k}">
<a class="app-pic" href="${p(k)}" aria-label="${esc(C[k].aria)}">${picHtml}<span class="app-cap"><span class="badge">${esc(C[k].badge)}</span><span class="app-name">${esc(C[k].name)}</span></span></a>
<p class="app-text">${esc(C[k].text)}</p>
<div class="btns app-btns"><a class="btn" href="${goHref}">${esc(go)}</a><a class="btn btn-ghost" href="${moreHref}">${esc(more)}</a></div>
</article>`;
  return head(lang,'home',H.title,H.desc)+`<header class="wrap top">
<a class="brand plain" href="${p('home')}" aria-label="${esc(t.brandHome)}">${EMBLEM}<span class="wordmark">hand·song</span></a>
<nav class="nav" aria-label="${esc(t.nav.label)}"><a href="#apps">${esc(t.nav.apps)}</a><a href="#about">${esc(t.nav.about)}</a><a href="#contact">${esc(t.nav.contact)}</a>${langSwitch(lang,'home',t)}</nav>
</header>
<main>
<section id="apps" class="wrap hero-home">
<div class="intro"><h1 class="h1">${h1(H.h1)}</h1><p class="sub">${esc(H.sub)}</p><div class="btns"><a class="btn btn-l" href="${LINKS.light}">${esc(H.play)}</a></div></div>
<div class="apps">
${card('light', `<span class="screen">${pic('light-card',740,1151,'')}</span>`, C.light.go, LINKS.light, C.light.more, p('light'))}
${card('night', pic('night-card',740,1151,''), C.night.go, LINKS.night, C.night.more, p('night'))}
${card('demo', `<span class="screen">${pic('demo-card',740,1151,'',true)}</span>`, C.demo.go, LINKS.demo, C.demo.more, p('demo'))}
${card('space', wall(lang,'',true), C.space.go, p('space')+'#contact', C.space.more, p('space'))}
</div>
</section>
${H.watch ? `<section id="watch" class="rule"><div class="wrap watch">
<div class="col"><h2 class="h2">${esc(H.watch.h)}</h2><p class="body">${esc(H.watch.p)}</p>${socials()}<div class="btns"><a class="btn" href="${p('songs')}">${esc(t.songs.link)}</a></div></div>
${video('',H.watch.video,H.watch.label)}
</div></section>` : ''}
<section id="about" class="rule">
<div class="wrap about">
<div class="col"><h2 class="h2">${esc(H.aboutH)}</h2><p class="body">${esc(H.aboutP)}</p>${video('',H.videoSrc)}</div>
<ul class="list list-diff" aria-label="${esc(H.diffLabel)}">
${H.diff.map(([b,s])=>`<li><b>${esc(b)}</b> <span>${esc(s)}</span></li>`).join('\n')}
</ul>
</div>
</section>
</main>
`+footer(lang,'contact');
}
function appPage(lang,page){
  const t=T[lang], P=t[page], heroPic= page==='night' ? `<div class="hero-pic hero-night">${pic('night-card',740,1151,P.picAlt)}</div>`
    : page==='demo' ? `<div class="hero-pic hero-demo"><span class="screen">${pic('demo-card',740,1151,P.picAlt)}</span></div>`
    : page==='light' ? `<div class="hero-pic hero-light"><span class="screen">${pic('light-card',740,1151,P.picAlt)}</span></div>` : `<div class="hero-pic hero-space">${wall(lang,P.picAlt)}</div>`;
  const goHref= page==='night' ? LINKS.night : page==='demo' ? LINKS.demo : page==='light' ? LINKS.light : page==='space' ? '#contact' : '#contact';   // SITE-15: the stand itself; SITE-18: it opens with a key now — the button asks for a demo
  let body=`<section class="wrap hero">
${heroPic}
<div class="hero-text">
<span class="label">${esc(P.label)}</span>
<h1 class="h1 h1-app">${h1(P.h1)}</h1>
<p class="lead">${esc(P.lead)}</p>
<div class="btns"><a class="btn btn-l" href="${goHref}">${esc(P.go)}</a>${page==='light' ? `<a class="btn btn-l btn-ghost" href="${pathOf(lang,'guide')}">${esc(GUIDE[lang].guideLink)}</a>` : ''}${P.pilot ? `<a class="btn btn-l btn-ghost" href="#contact">${esc(P.pilot)}</a>` : ''}</div>
${P.small?`<p class="fine">${esc(P.small)}</p>`:''}
</div>
</section>
`;
  if(P.cols) body+=`<section class="rule"><div class="wrap cols">
${P.cols.map(([h,s])=>`<div class="col"><h2 class="h3">${esc(h)}</h2><p class="soft">${esc(s)}</p></div>`).join('\n')}
</div></section>
`;
  if(page==='night') body+=`<section class="rule"><div class="wrap split">
${video(P.videoH,P.videoSrc)}<div class="col col-feats"><h2 class="h2">${esc(P.featH)}</h2><ul class="list">
${P.feats.map(s=>`<li>${esc(s)}</li>`).join('\n')}
</ul></div>
</div></section>
<section class="wrap band-wrap"><div class="band"><p class="band-h">${esc(P.band)}</p><a class="btn btn-l" href="${LINKS.night}">${esc(P.go)}</a></div></section>
`;
  if(page==='light' && P.feats) body+=`<section class="rule"><div class="wrap split">
<div class="col"><h2 class="h2">${esc(P.featH)}</h2></div><div class="col col-feats"><ul class="list">
${P.feats.map(s=>`<li>${esc(s)}</li>`).join('\n')}
</ul></div>
</div></section>
<section class="wrap band-wrap"><div class="band"><p class="band-h">${esc(P.band)}</p>${socials()}<div class="btns"><a class="btn" href="${pathOf(lang,'songs')}">${esc(t.songs.link)}</a></div><p class="fine band-mail">${esc(P.mail)} <span class="email">${LINKS.email}</span></p></div></section>
`;   // SITE-8: Handsong's features, its clips' channels and the address
  if(page==='demo') body+=`<section class="wrap band-wrap"><div class="band"><p class="band-h">${esc(P.band)}</p><span class="email email-l">${LINKS.email}</span></div></section>
`;
  if(page==='space') body+=`<section class="rule"><div class="wrap stack">
<h2 class="h2">${esc(P.spacesH)}</h2>
<div class="tiles">
${P.spaces.map(([h,s])=>`<div class="tile"><h3 class="h4">${esc(h)}</h3><p class="soft">${esc(s)}</p></div>`).join('\n')}
</div>
</div></section>
${P.custom ? `<section class="rule"><div class="wrap stack">
<h2 class="h2">${esc(P.customH)}</h2>
<p class="body">${esc(P.customP)}</p>
<div class="tiles">
${P.custom.map(([h,s])=>`<div class="tile"><h3 class="h4">${esc(h)}</h3><p class="soft">${esc(s)}</p></div>`).join('\n')}
</div>
</div></section>
` : ''}<section class="rule"><div class="wrap split">
<div class="col"><h2 class="h2">${esc(P.needH)}</h2><ul class="list">
${P.need.map(s=>`<li>${esc(s)}</li>`).join('\n')}
</ul><p class="fine">${esc(P.needSmall)}</p></div>
<div class="col"><h2 class="h2">${esc(P.easyH)}</h2><ul class="list list-diff">
${P.easy.map(([b,s])=>`<li><b>${esc(b)}</b> <span>${esc(s)}</span></li>`).join('\n')}
</ul></div>
</div></section>
${P.faq ? `<section class="rule"><div class="wrap stack">
<h2 class="h2">${esc(P.faqH)}</h2>
<div class="tiles tiles-3">
${P.faq.map(([h,s])=>`<div class="tile"><h3 class="h4">${esc(h)}</h3><p class="soft">${esc(s)}</p></div>`).join('\n')}
</div>
</div></section>
` : ''}<section id="contact" class="wrap band-wrap"><div class="band band-warm"><div class="band-col"><p class="band-h">${esc(P.bandH)}</p><p class="soft">${esc(P.bandP)}</p></div><span class="email email-xl">${LINKS.email}</span></div></section>
`;
  return head(lang,page,P.title,P.desc)+appHeader(lang,page)+`<main>\n${body}</main>\n`+footer(lang);
}
/* SITE-10: the guide — a contents list, then a section per topic: its words on the left, a screenshot of Handsong on the right */
const gpic=(lang,name,alt)=>`<picture><source type="image/webp" srcset="/img/guide/${lang}-${name}.webp"><img src="/img/guide/${lang}-${name}.jpg" alt="${esc(alt)}" width="960" height="540" decoding="async" loading="lazy"></picture>`;
const NL='\n';
const gli=x=>Array.isArray(x) ? `<li><b>${esc(x[0])}</b> <span>${esc(x[1])}</span></li>` : `<li>${esc(x)}</li>`;
function guidePage(lang){
  const G=GUIDE[lang];
  /* SITE-13: a section may hold videos (the chord lessons) under its words, in a row */
  const vids=s=> s.videos ? `
<div class="gvids">${s.videos.map(v=>`<figure class="gvid"><video class="video" src="${v.src}" poster="${v.poster}" controls preload="none" playsinline aria-label="${esc(v.label)}" title="${esc(v.label)}"></video><figcaption class="fine">${esc(v.label)}</figcaption></figure>`).join('')}</div>` : '';
  const sec=s=>`<section id="${s.id}" class="rule"><div class="wrap gsec${s.shot?'':' gsec-text'}${s.videos?' gsec-wide':''}">
<div class="col gtext"><h2 class="h2">${esc(s.h)}</h2>
${(s.p||[]).map(x=>`<p class="body">${esc(x)}</p>`).join(NL)}${s.li ? `
<ul class="list list-diff">
${s.li.map(gli).join(NL)}
</ul>` : ''}${(s.after||[]).map(x=>`
<p class="body">${esc(x)}</p>`).join('')}${vids(s)}
</div>${s.shot ? `
<figure class="shot">${gpic(lang,s.shot,s.cap)}<figcaption class="fine">${esc(s.cap)}</figcaption></figure>` : ''}
</div></section>`;
  const body=`<section class="wrap hero guide-hero">
<div class="hero-text">
<span class="label">${esc(G.label)}</span>
<h1 class="h1 h1-app">${h1(G.h1)}</h1>
<p class="lead">${esc(G.lead)}</p>
<div class="btns"><a class="btn btn-l" href="${LINKS.light}">${esc(G.go)}</a></div>
</div>
<nav class="toc" aria-label="${esc(G.tocH)}"><span class="kicker">${esc(G.tocH)}</span><ol>
${G.sections.map(s=>`<li><a href="#${s.id}">${esc(s.h)}</a></li>`).join(NL)}
</ol></nav>
</section>
${G.sections.map(sec).join(NL)}
<section class="wrap band-wrap"><div class="band"><p class="band-h">${esc(G.band)}</p><a class="btn btn-l" href="${LINKS.light}">${esc(G.go)}</a><p class="fine band-mail">${esc(G.mail)} <span class="email">${LINKS.email}</span></p></div></section>
`;
  return head(lang,'guide',G.title,G.desc)+appHeader(lang,'guide')+`<main>
${body}</main>
`+footer(lang);
}
/* SITE-11: the songs from the videos — each opens Handsong set up for it (play.handsong.app/?song=<id>); newest first (PUBLISHED reversed, then any
   song not yet in a post). SITE-13: lessons are not songs — their links live in the guide only (the founder) */
const NOT_SONGS=new Set(['chords']);
function songsPage(lang){
  const P=T[lang].songs, ids=[...PUBLISHED.filter(id=>SONGS[id]).reverse(), ...Object.keys(SONGS).filter(id=>!PUBLISHED.includes(id))].filter(id=>!NOT_SONGS.has(id) && !id.startsWith('mode-'));
  const card=id=>{ const e=SONGS[id], ti=e.title[lang]||e.title.en, by=e.by ? (e.by[lang]||e.by.en) : '';
    return `<li class="song"><span class="song-t"><b>${esc(ti)}</b>${by ? `<span class="fine">${esc(by)}</span>` : ''}</span><a class="btn" href="${LINKS.light}/?song=${id}">${esc(P.play)}</a></li>`; };
  const body=`<section class="wrap hero guide-hero"><div class="hero-text">
<span class="label">${esc(P.label)}</span>
<h1 class="h1 h1-app">${h1(P.h1)}</h1>
<p class="lead">${esc(P.lead)}</p>
<p class="fine">${esc(P.note)}</p>
</div></section>
<section class="rule"><div class="wrap songs-wrap"><ul class="songs">
${ids.map(card).join(NL)}
</ul></div></section>
<section class="wrap band-wrap"><div class="band"><p class="band-h">${esc(T[lang].light.band)}</p>${socials()}</div></section>
`;
  return head(lang,'songs',P.title,P.desc)+appHeader(lang,'songs')+`<main>${NL}${body}</main>${NL}`+footer(lang);
}
function page404(){
  const e=T.en.e404, r=T.ru.e404;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(e.title)}</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0f1012">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/img/icon-32.png" type="image/png" sizes="32x32">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<header class="wrap top"><a class="brand plain" href="/" aria-label="${esc(T.en.brandHome)}">${EMBLEM}<span class="wordmark">hand·song</span></a></header>
<main class="wrap nf">
<section class="nf-col"><h1 class="h1 h1-app">${esc(e.h1)}</h1><p class="soft">${esc(e.p)}</p><div class="btns"><a class="btn" href="/">${esc(e.home)}</a></div></section>
<section class="nf-col" lang="ru"><h2 class="h1 h1-app">${esc(r.h1)}</h2><p class="soft">${esc(r.p)}</p><div class="btns"><a class="btn" href="/ru/">${esc(r.home)}</a></div></section>
</main>
</body>
</html>
`;
}
function sitemap(){
  const u=[]; for(const pg of PAGES) for(const l of ['en','ru']) u.push(`<url><loc>${ORIGIN+pathOf(l,pg)}</loc>${['en','ru'].map(k=>`<xhtml:link rel="alternate" hreflang="${k}" href="${ORIGIN+pathOf(k,pg)}"/>`).join('')}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${u.join('\n')}\n</urlset>\n`;
}
/* every generated file: repo path → text */
export function build(){
  const out={};
  for(const l of ['en','ru']) for(const pg of PAGES){ const rel='apps/site'+pathOf(l,pg)+'index.html'; out[rel]= pg==='home' ? home(l) : pg==='guide' ? guidePage(l) : pg==='songs' ? songsPage(l) : appPage(l,pg); }
  out['apps/site/404.html']=page404();
  out['apps/site/sitemap.xml']=sitemap();
  out['apps/site/robots.txt']=`User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
  return out;
}
export function stale(){ return Object.entries(build()).filter(([f,s])=>!existsSync(path.join(ROOT,f)) || readFileSync(path.join(ROOT,f),'utf8')!==s).map(([f])=>f); }

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const files=build();
  if(process.argv.includes('--write')){ for(const [f,s] of Object.entries(files)){ mkdirSync(path.dirname(path.join(ROOT,f)),{ recursive:true }); writeFileSync(path.join(ROOT,f), s); }
    console.log(`[site-pages] wrote ${Object.keys(files).length} files under apps/site/`); }
  else { const s=stale(); console.log(s.length ? `[site-pages] NOT CURRENT — ${s.join(', ')} (run: node tools/site-pages.mjs --write)` : `[site-pages] current — ${Object.keys(files).length} files`); process.exit(s.length?1:0); }
}
