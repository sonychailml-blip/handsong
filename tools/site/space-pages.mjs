/* SITE-19 — the Space pages of handsong.app: the landing /space/, «How it works» /space/how/, «Getting started» /space/start/ and the staff's guide
   /space/guide/ (made from docs/space/OPERATOR.md and OPERATOR.ru.md — one source). Texts: tools/site/space.mjs. The page shell (head, footer,
   the language switch) comes from tools/site-pages.mjs as helpers, so this module imports nothing from it (no import cycle). The pages load
   /space.css and /space.js on top of the site's own (the hero's light, the sound on request, the reveal on scroll). */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPACE_SITE } from './space.mjs';
import { sampleCounts, SAMPLE_SHOWN } from './space-sample.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SPACE_PAGES=['space','spaceHow','spaceStart','spaceGuide'];
export const SPACE_SLUG={ space:'/space/', spaceHow:'/space/how/', spaceStart:'/space/start/', spaceGuide:'/space/guide/' };
const NL='\n';

export function spacePages(H){
  const { head, footer, esc, pathOf, LINKS, T, langSwitch, CHEVRON }=H;
  const S=l=>SPACE_SITE[l], p=(l,pg)=>pathOf(l,pg);
  const RING='<svg class="sp-ring" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M14.5 7.2A14 14 0 1 0 25.5 7.2" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="20" cy="5.2" r="2.6" fill="currentColor"/></svg>';
  const pic=(name,w,h,alt,lazy,cls)=>`<picture${cls?` class="${cls}"`:''}><source type="image/webp" srcset="/img/space/${name}.webp"><img src="/img/space/${name}.jpg" alt="${esc(alt)}" width="${w}" height="${h}" decoding="async"${lazy?' loading="lazy"':' fetchpriority="high"'}></picture>`;
  const h1=a=>`${esc(a[0])}<i>${esc(a[1])}</i>`;
  const mailto=l=>`mailto:${LINKS.email}?subject=${encodeURIComponent(S(l).mail.subject)}&body=${encodeURIComponent(S(l).mail.body)}`;
  const extra='<link rel="stylesheet" href="/space.css">\n<script defer src="/space.js"></script>';
  const shell=(l,pg,title,desc)=>head(l,pg,title,desc,{ extra, body:'sp', og:'/img/space/og.jpg' });

  /* the Space pages' own header: back to all apps, the Space mark, the four pages, the language, the demo button */
  function top(l,pg){ const N=S(l).nav, a=(k,txt)=>`<a href="${p(l,k)}"${k===pg?' aria-current="page"':''}>${esc(txt)}</a>`;
    return `<header class="sp-top"><div class="wrap sp-top-in">
<a class="back sp-back" href="${p(l,'home')}">${CHEVRON}<span>${esc(T[l].back)}</span></a>
<a class="sp-brand plain" href="${p(l,'space')}" aria-label="Handsong Space">${RING}<span class="sp-word">space</span><span class="sp-by">hand·song</span></a>
<nav class="sp-nav" aria-label="${esc(T[l].nav.label)}">${a('spaceHow',N.how)}${a('spaceStart',N.start)}${a('spaceGuide',N.guide)}${langSwitch(l,pg,T[l])}<a class="btn btn-s sp-cta" href="${p(l,'space')}#contact">${esc(N.demo)}</a></nav>
</div></header>
`; }
  const band=(l,h,txt,btns)=>`<section id="contact" class="sp-band-wrap"><div class="wrap"><div class="sp-band rv">${RING}<div class="sp-band-col"><h2 class="sp-h2">${esc(h)}</h2><p class="sp-soft">${esc(txt)}</p></div>
<div class="sp-band-btns">${btns}</div></div></div></section>
`;
  const mailBtn=(l,txt)=>`<a class="btn btn-l sp-btn" href="${mailto(l)}">${esc(txt)}</a>`;
  const mailLine=l=>`<p class="sp-fine">${esc(S(l).landing.bandSmall)} <a class="sp-mail" href="mailto:${LINKS.email}">${LINKS.email}</a> <button class="sp-copy" type="button" hidden data-copy="${LINKS.email}" data-done="${esc(S(l).landing.copied)}">${esc(S(l).landing.copy)}</button></p>`;

  /* ---------- the landing ---------- */
  function landing(l){ const L=S(l).landing;
    const icon=k=>({
      hand:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M17 26V12a2.5 2.5 0 0 1 5 0v11M22 23V9a2.5 2.5 0 0 1 5 0v14M27 23V11a2.5 2.5 0 0 1 5 0v14M32 25v-8a2.5 2.5 0 0 1 5 0v13c0 8-5 13-12 13-5 0-8-2-11-6l-5-7a2.5 2.5 0 0 1 4-3l3 3"/></svg>',
      pinch:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M14 30c-2-6 0-14 7-17 4-2 9-1 11 2M21 13v13M28 14l-2 12M13 31c3 6 8 9 14 9 7 0 11-5 11-12v-4"/><circle cx="26.5" cy="27" r="3.4"/><path d="M33 9l2-3M37 13l3-1M36 5.5l1.5 1.5"/></svg>',
      wave:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M6 30c4 0 4-8 8-8s4 8 8 8 4-14 8-14 4 14 8 14 4-6 6-6"/><circle cx="12" cy="11" r="2"/><circle cx="36" cy="8" r="1.6"/><circle cx="24" cy="6" r="1.2"/></svg>' })[k];
    const body=`<section class="sp-hero" data-fx>
<div class="sp-hero-bg" aria-hidden="true">${pic('forest',1600,900,'',false,'sp-hero-img')}</div>
<canvas class="sp-fx" aria-hidden="true"></canvas>
<div class="sp-hero-veil" aria-hidden="true"></div>
<div class="wrap sp-hero-in">
<p class="sp-kicker">${RING}<span>${esc(L.kicker)}</span></p>
<h1 class="sp-h1">${h1(L.h1)}</h1>
<p class="sp-lead">${esc(L.lead)}</p>
<div class="btns sp-hero-btns"><a class="btn btn-l sp-btn" href="#contact">${esc(L.demo)}</a><a class="btn btn-l btn-ghost sp-ghost" href="${p(l,'spaceStart')}">${esc(L.have)}</a></div>
<p class="sp-hint"><span class="sp-hint-t" data-touch="${esc(L.fxHintTouch)}">${esc(L.fxHint)}</span> <button class="sp-sound" type="button" hidden data-on="${esc(L.soundOff)}" data-off="${esc(L.sound)}" aria-pressed="false">${esc(L.sound)}</button></p>
</div>
<a class="sp-scroll" href="#steps"><span>${esc(L.scroll)}</span><i aria-hidden="true"></i></a>
</section>
<section id="steps" class="sp-sec"><div class="wrap">
<h2 class="sp-h2 sp-center rv">${esc(L.stepsH)}</h2>
<ol class="sp-steps">
${L.steps.map(([h,s],i)=>`<li class="sp-step rv"><span class="sp-step-n">${i+1}</span><span class="sp-step-ic">${icon(['hand','pinch','wave'][i])}</span><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></li>`).join(NL)}
</ol>
</div></section>
<section class="sp-sec sp-worlds-sec"><div class="wrap">
<div class="sp-head rv"><h2 class="sp-h2">${esc(L.worldsH)}</h2><p class="sp-body">${esc(L.worldsP)}</p></div>
<div class="sp-tiles sp-tiles-glow">
${L.custom.map(([h,s])=>`<div class="sp-tile rv"><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></div>`).join(NL)}
</div>
<p class="sp-label sp-ex rv">${esc(L.worldsEx)}</p>
<div class="sp-worlds">
${L.worlds.map(([k,h,s])=>`<figure class="sp-world rv">${pic(k,1600,900,h,true)}<figcaption><b>${esc(h)}</b><span>${esc(s)}</span></figcaption></figure>`).join(NL)}
</div>
<p class="sp-fine sp-center rv">${esc(L.worldsMore)}</p>
</div></section>
<section class="sp-nums-sec" aria-label="Handsong Space"><div class="wrap"><ul class="sp-nums">
${L.nums.map(([n,s])=>`<li class="rv"><b data-count="${n}">${n}</b><span>${esc(s)}</span></li>`).join(NL)}
</ul></div></section>
<section class="sp-sec"><div class="wrap"><div class="sp-head rv"><h2 class="sp-h2">${esc(L.diffH)}</h2><p class="sp-body">${esc(L.diffP)}</p></div></div></section>
<section class="sp-sec"><div class="wrap">
<h2 class="sp-h2 rv">${esc(L.whereH)}</h2>
<div class="sp-tiles">
${L.where.map(([h,s])=>`<div class="sp-tile rv"><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></div>`).join(NL)}
</div>
</div></section>
<section id="agencies" class="sp-sec"><div class="wrap">
<div class="sp-head rv"><h2 class="sp-h2">${esc(L.agencyH)}</h2><p class="sp-body">${esc(L.agencyP)}</p></div>
<div class="sp-tiles">
${L.agency.map(([h,s])=>`<div class="sp-tile rv"><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></div>`).join(NL)}
</div>
</div></section>
<section class="sp-sec"><div class="wrap sp-ops">
<div class="sp-ops-text rv"><h2 class="sp-h2">${esc(L.opsH)}</h2><p class="sp-body">${esc(L.opsP)}</p>
<ul class="sp-list">
${L.ops.map(([b,s])=>`<li><b>${esc(b)}</b> <span>${esc(s)}</span></li>`).join(NL)}
</ul></div>
<div class="sp-devices rv"><div class="sp-laptop">${pic('panel-'+l,1280,800,L.panelAlt,true)}</div><div class="sp-phone">${pic('phone-'+l,480,1040,L.phoneAlt,true)}</div></div>
</div></section>
<section class="sp-sec"><div class="wrap"><div class="sp-priv rv">
<span class="sp-priv-ic" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false"><path d="M24 5l15 6v11c0 10-6 17-15 21C15 39 9 32 9 22V11z"/><path d="M17 24l5 5 9-10"/></svg></span>
<div><h2 class="sp-h3 sp-priv-h">${esc(L.privH)}</h2><p class="sp-soft">${esc(L.privP)} <a href="${p(l,'spaceHow')}#privacy">${esc(L.privMore)}</a></p></div>
</div></div></section>
<section class="sp-sec"><div class="wrap">
<h2 class="sp-h2 sp-center rv">${esc(L.pathH)}</h2>
<ol class="sp-path">
${L.path.map(([h,s],i)=>`<li class="rv"><span class="sp-path-n">${i+1}</span><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></li>`).join(NL)}
</ol>
<div class="btns sp-center-btns rv"><a class="btn btn-l sp-btn" href="${p(l,'spaceStart')}">${esc(L.pathStart)}</a><a class="btn btn-l btn-ghost sp-ghost" href="${p(l,'spaceHow')}">${esc(L.pathHow)}</a></div>
</div></section>
<section id="about" class="sp-sec"><div class="wrap"><div class="sp-about rv">
<h2 class="sp-h2">${esc(L.aboutH)}</h2><p class="sp-body">${esc(L.aboutP)}</p>
</div></div></section>
`+band(l, L.bandH, L.bandP, mailBtn(l, L.demo)+mailLine(l));
    return shell(l,'space',L.title,L.desc)+top(l,'space')+`<main>${NL}${body}</main>${NL}`+footer(l); }

  /* ---------- a page's hero (how, start, guide) ---------- */
  const pageHero=(l,X,more='',room='')=>`<section class="sp-phero">${room ? `<div class="sp-phero-pic" aria-hidden="true">${pic(room,1600,900,'',false)}</div>` : ''}<div class="sp-phero-glow" aria-hidden="true"></div><div class="wrap sp-phero-in">
<p class="sp-kicker">${RING}<span>${esc(X.kicker)}</span></p>
<h1 class="sp-h1 sp-h1-page">${h1(X.h1)}</h1>
${X.lead ? `<p class="sp-lead">${esc(X.lead)}</p>` : ''}${more}
</div></section>
`;
  const film=(l,label)=>`<video class="sp-video" src="/video/space-setup-${l}.mp4" poster="/video/space-setup-${l}-poster.jpg" controls preload="none" playsinline aria-label="${esc(label)}" title="${esc(label)}"></video>`;
  const toc=(h,items)=>`<nav class="sp-toc" aria-label="${esc(h)}"><span class="sp-label">${esc(h)}</span><ol>
${items.map(([id,t])=>`<li><a href="#${id}">${esc(t)}</a></li>`).join(NL)}
</ol></nav>`;

  /* ---------- «How it works» ---------- */
  function how(l){ const X=S(l).how, L=S(l).landing;
    const sample=o=>{ const D=sampleCounts().days[SAMPLE_SHOWN], top=Math.max(...D.hours), rows=D.hours.map((n,h)=>[h,n]).filter(([,n])=>n>0);
      return `<figure class="sp-bars"><figcaption class="sp-label">${esc(o.cap)} · ${D.players} ${esc(o.total)}</figcaption><ol>
${rows.map(([h,n])=>`<li><span>${String(h).padStart(2,'0')}:00</span><i class="sp-w-${Math.max(1, Math.round(n/top*20))}"></i><b>${n}</b></li>`).join(NL)}
</ol></figure>
<p class="sp-fine"><a href="/space/sample-report.csv" download>${esc(o.dl)}</a></p>`; };
    const li=x=>`<li><b>${esc(x[0])}</b> <span>${esc(x[1])}</span></li>`;
    const sec=s=>{ const shot= s.shot ? `<figure class="sp-shot ${s.shot==='phone'?'sp-shot-phone':''}">${s.shot==='phone' ? `<div class="sp-phone">${pic('phone-'+l,480,1040,L.phoneAlt,true)}</div>` : `<div class="sp-laptop">${pic('panel-'+l,1280,800,L.panelAlt,true)}</div>`}</figure>` : '';
      return `<section id="${s.id}" class="sp-hsec"><div class="wrap sp-hgrid${shot?' sp-hgrid-shot':''}">
<div class="sp-htext rv"><h2 class="sp-h2">${esc(s.h)}</h2>
${(s.p||[]).map(x=>`<p class="sp-body">${esc(x)}</p>`).join(NL)}${s.li ? `<ul class="sp-list">${NL}${s.li.map(li).join(NL)}${NL}</ul>` : ''}${s.ol ? `<ol class="sp-ol">${NL}${s.ol.map(x=>`<li>${esc(x)}</li>`).join(NL)}${NL}</ol>` : ''}${s.table ? `
<div class="sp-table-wrap"><table class="sp-table"><thead><tr>${s.table.head.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>
${s.table.rows.map(([a,b],i)=>`<tr${i===0?' class="sp-tr-key"':''}><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join(NL)}
</tbody></table></div>` : ''}${s.faq ? `
<div class="sp-faq">
${s.faq.map(([q,a])=>`<details class="sp-q"><summary>${esc(q)}</summary><p class="sp-soft">${esc(a)}</p></details>`).join(NL)}
</div>` : ''}${s.sample ? sample(s.sample) : ''}${(s.after||[]).map(x=>`<p class="sp-fine">${esc(x)}</p>`).join(NL)}
</div>${shot ? NL+`<div class="rv">${shot}</div>` : ''}
</div></section>`; };
    const body=pageHero(l,X,'','rain')+`<section class="sp-sec sp-film-sec"><div class="wrap sp-film">
<div class="sp-film-v rv">${film(l,X.filmLabel)}</div>
<div class="sp-film-t rv"><h2 class="sp-h2">${esc(X.filmH)}</h2><p class="sp-body">${esc(X.filmP)}</p>${toc(X.tocH, X.sections.map(s=>[s.id,s.h]))}</div>
</div></section>
${X.sections.map(sec).join(NL)}
`+band(l, X.bandH, X.bandP, mailBtn(l, L.demo)+`<a class="btn btn-l btn-ghost sp-ghost" href="${p(l,'spaceStart')}">${esc(S(l).nav.start)}</a>`+`<p class="sp-fine"><a href="${p(l,'spaceGuide')}">${esc(X.guideLink)}</a></p>`);
    return shell(l,'spaceHow',X.title,X.desc)+top(l,'spaceHow')+`<main>${NL}${body}</main>${NL}`+footer(l); }

  /* ---------- «Getting started» ---------- */
  function start(l){ const X=S(l).start, L=S(l).landing;
    const card=([h,s],i)=>`<li class="sp-card rv"><span class="sp-card-n">${i+1}</span><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></li>`;
    const body=pageHero(l,X,'','forest')+`<section class="sp-sec"><div class="wrap">
<div class="sp-head rv"><h2 class="sp-h2">${esc(X.tryH)}</h2><p class="sp-body">${esc(X.tryP)}</p></div>
<ol class="sp-cards sp-cards-5">
${X.tries.map(card).join(NL)}
</ol>
<ul class="sp-tips rv">${X.tips.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
</div></section>
<section class="sp-sec"><div class="wrap sp-film">
<div class="sp-film-v rv">${film(l,S(l).how.filmLabel)}</div>
<div class="sp-film-t rv"><h2 class="sp-h2">${esc(X.realH)}</h2><p class="sp-body">${esc(X.realP)}</p>
<ol class="sp-ol sp-ol-b">${X.real.map(([h,s])=>`<li><b>${esc(h)}</b> <span>${esc(s)}</span></li>`).join('')}</ol>
<div class="btns"><a class="btn sp-btn" href="/space/stand.bat" download>${esc(X.bat)}</a><a class="btn btn-ghost sp-ghost" href="${p(l,'spaceGuide')}">${esc(X.guide)}</a><a class="btn btn-ghost sp-ghost" href="${p(l,'spaceHow')}">${esc(X.how)}</a></div></div>
</div></section>
<section class="sp-sec"><div class="wrap">
<h2 class="sp-h2 rv">${esc(X.panelH)}</h2>
<div class="sp-tiles sp-tiles-2">
${X.panel.map(([h,s])=>`<div class="sp-tile rv"><h3 class="sp-h3">${esc(h)}</h3><p class="sp-soft">${esc(s)}</p></div>`).join(NL)}
</div>
</div></section>
`+band(l, X.helpH, X.helpP, mailBtn(l, X.ask)+mailLine(l));
    return shell(l,'spaceStart',X.title,X.desc)+top(l,'spaceStart')+`<main>${NL}${body}</main>${NL}`+footer(l); }

  /* ---------- the guide, from docs/space/OPERATOR(.ru).md ---------- */
  function guide(l){ const X=S(l).guide, md=readFileSync(path.join(ROOT, l==='ru' ? 'docs/space/OPERATOR.ru.md' : 'docs/space/OPERATOR.md'),'utf8');
    const secs=mdSections(md, l, X);
    const body=pageHero(l,{ ...X, lead:secs.lead }, `<div class="sp-guide-toc">${toc(X.tocH, secs.list.map(s=>[s.id,s.h]))}</div>`)+
      secs.list.map(s=>`<section id="${s.id}" class="sp-gsec"><div class="wrap sp-gwrap"><h2 class="sp-h2">${esc(s.h)}</h2>
${s.html}
</div></section>`).join(NL)+NL+band(l, X.bandH, X.bandP, mailBtn(l, S(l).nav.demo)+mailLine(l));
    return shell(l,'spaceGuide',X.title,X.desc)+top(l,'spaceGuide')+`<main>${NL}${body}</main>${NL}`+footer(l); }

  /* a small Markdown reader for the operator's guide: ## sections, paragraphs, - and 1. lists with indented continuation lines, ``` blocks
     (also inside a list item), | tables |, **bold**, `code`. Repository references become what a venue can use on the web. */
  function mdSections(md, l, X){
    const lines=md.replace(/\r/g,'').split('\n'), list=[]; let lead='', cur=null, n=0;
    const inl=s=>esc(s).replace(/`([^`]+)`/g,(m,c)=>{ c=c.replace(/&amp;/g,'&');
        if(c==='docs/space/stand.bat') return '<a href="/space/stand.bat" download>stand.bat</a>';
        if(c==='tools/space-clips/') return esc(X.onRequest);
        return `<code>${esc(c)}</code>`; })
      .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/⚠️\s*/g,`<b class="sp-warn">${esc(X.important)}</b> `);
    const out=[]; let i=0;
    const flushTo=()=>{ if(cur) cur.html=out.splice(0).join(NL); };
    while(i<lines.length){ const s=lines[i];
      if(/^# /.test(s)){ i++; continue; }
      if(/^## /.test(s)){ flushTo(); n++; cur={ id:'s'+n, h:s.slice(3).trim(), html:'' }; list.push(cur); i++; continue; }
      if(!cur){ const t=s.replace(/\s*(English|Russian):\s*`[^`]+`\.?/,'').trim(); if(t) lead+=(lead?' ':'')+t; i++; continue; }   // the other language's file name is a repository note
      if(!s.trim()){ i++; continue; }
      if(/^\s*```/.test(s)){ const ind=s.match(/^\s*/)[0].length, code=[]; i++; while(i<lines.length && !/^\s*```/.test(lines[i])){ code.push(lines[i].slice(ind)); i++; } i++; out.push(`<pre class="sp-pre"><code>${esc(code.join('\n'))}</code></pre>`); continue; }
      if(/^\|/.test(s)){ const rows=[]; while(i<lines.length && /^\|/.test(lines[i])){ rows.push(lines[i]); i++; }
        const cells=r=>r.replace(/^\||\|$/g,'').split('|').map(x=>x.trim()), hd=cells(rows[0]), bd=rows.slice(2).map(cells);
        out.push(`<div class="sp-table-wrap"><table class="sp-table"><thead><tr>${hd.map(x=>`<th scope="col">${inl(x)}</th>`).join('')}</tr></thead><tbody>${NL}${bd.map(r=>`<tr>${r.map((x,k)=>k ? `<td>${inl(x)}</td>` : `<th scope="row">${inl(x)}</th>`).join('')}</tr>`).join(NL)}${NL}</tbody></table></div>`); continue; }
      const m=s.match(/^(\s*)(-|\d+\.)\s+(.*)$/);
      if(m){ const ordered=/\d/.test(m[2]), items=[];
        while(i<lines.length){ const x=lines[i].match(/^(\s*)(-|\d+\.)\s+(.*)$/); if(!x || x[1].length>0 || /\d/.test(x[2])!==ordered) break;
          let text=x[3], extra=[]; i++;
          while(i<lines.length && lines[i].trim() && /^\s{2,}/.test(lines[i]) && !/^\s*(-|\d+\.)\s/.test(lines[i])){
            if(/^\s*```/.test(lines[i])){ const ind=lines[i].match(/^\s*/)[0].length, code=[]; i++; while(i<lines.length && !/^\s*```/.test(lines[i])){ code.push(lines[i].slice(ind)); i++; } i++; extra.push(`<pre class="sp-pre"><code>${esc(code.join('\n'))}</code></pre>`); continue; }
            if(extra.length) extra.push(inl(lines[i].trim())); else text+=' '+lines[i].trim(); i++; }
          items.push(`<li>${inl(text)}${extra.length ? NL+extra.map(e=>e.startsWith('<pre') ? e : `<p>${e}</p>`).join(NL) : ''}</li>`); }
        out.push(`<${ordered?'ol class="sp-ol"':'ul class="sp-list sp-list-plain"'}>${NL}${items.join(NL)}${NL}</${ordered?'ol':'ul'}>`); continue; }
      if(/^\*\*[^*]+\*\*\s*$/.test(s.trim())){ out.push(`<h3 class="sp-h3 sp-gh3">${inl(s.trim().replace(/\*\*/g,''))}</h3>`); i++; continue; }
      const para=[s.trim()]; i++; while(i<lines.length && lines[i].trim() && !/^(#|\||\s*```|\s*(-|\d+\.)\s)/.test(lines[i]) && !/^\*\*[^*]+\*\*\s*$/.test(lines[i].trim())){ para.push(lines[i].trim()); i++; }
      out.push(`<p class="sp-body">${inl(para.join(' '))}</p>`); }
    flushTo();
    return { lead, list }; }

  return { build(l,pg){ return pg==='space' ? landing(l) : pg==='spaceHow' ? how(l) : pg==='spaceStart' ? start(l) : guide(l); } };
}
