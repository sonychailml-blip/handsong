/* handsong.app — the Space pages (SITE-19): the hero's light follows the pointer as the stand's room answers a hand (a drifting "ghost hand" when
   nobody moves); a soft note per pitch band, only after the visitor turns the sound on (the audio context is made in that click); sections fade
   in on scroll; the numbers count up; the header turns solid once the page scrolls. Our own code, no library. Less motion when the system asks;
   paused while the hero is off screen or the tab is hidden. */
(function(){
  'use strict';
  var root=document.documentElement, reduce=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, robot=!!navigator.webdriver;
  root.classList.add('sp-js');
  /* a robot's full-page capture never scrolls: every picture loads at once */
  if(robot) document.addEventListener('DOMContentLoaded', function(){ [].forEach.call(document.querySelectorAll('img[loading=lazy]'), function(i){ i.loading='eager'; }); });

  /* the header: solid once the page leaves its top */
  function topWire(){ var t=document.querySelector('.sp-top'); if(!t) return; var f=function(){ t.classList.toggle('solid', window.scrollY>24); }; addEventListener('scroll', f, { passive:true }); f(); }

  /* sections fade in when they come into view (all at once for a robot or without IntersectionObserver) */
  function revealWire(){ var els=[].slice.call(document.querySelectorAll('.rv'));
    if(robot || reduce || !('IntersectionObserver' in window)){ els.forEach(function(e){ e.classList.add('in'); }); return; }
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin:'0px 0px -8% 0px', threshold:0.08 });
    els.forEach(function(e){ io.observe(e); }); }

  /* the numbers count up once, when seen */
  function countWire(){ var els=[].slice.call(document.querySelectorAll('[data-count]')); if(robot || reduce || !('IntersectionObserver' in window)) return;
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; io.unobserve(e.target); var el=e.target, n=+el.getAttribute('data-count'), t0=performance.now();
      if(!(n>1)) return; (function step(t){ var k=Math.min(1,(t-t0)/1400), v=Math.round(n*(1-Math.pow(1-k,3))); el.textContent=String(v); if(k<1) requestAnimationFrame(step); })(t0); }); }, { threshold:0.4 });
    els.forEach(function(e){ io.observe(e); }); }

  /* ---------- the hero's light ---------- */
  function heroWire(){
    var hero=document.querySelector('[data-fx]'), cv=hero && hero.querySelector('.sp-fx'); if(!cv || reduce || !cv.getContext) return;
    var g=cv.getContext('2d'), W=0, H=0, dpr=1, parts=[], rings=[], seen=true, run=false, last=0, lastMove=-1e9;
    var touch=window.matchMedia && matchMedia('(hover: none)').matches, hint=hero.querySelector('.sp-hint-t');
    if(touch && hint && hint.getAttribute('data-touch')) hint.textContent=hint.getAttribute('data-touch');
    var MAX= (navigator.hardwareConcurrency||4)<=4 ? 220 : 380;
    var P={ x:0, y:0, tx:0, ty:0, vx:0, vy:0, live:false };
    /* light sprites, one per hue, drawn once (warm amber to the forest's cool green) */
    var HUES=[[255,201,120],[255,180,74],[255,226,173],[190,245,160],[150,240,200]], SPR=HUES.map(function(c){ var s=document.createElement('canvas'), n=64; s.width=s.height=n; var x=s.getContext('2d'), r=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
      r.addColorStop(0,'rgba('+c+',1)'); r.addColorStop(0.25,'rgba('+c+',.55)'); r.addColorStop(1,'rgba('+c+',0)'); x.fillStyle=r; x.fillRect(0,0,n,n); return s; });
    function size(){ var r=hero.getBoundingClientRect(); dpr=Math.min(window.devicePixelRatio||1, 1.5); W=Math.max(1,r.width); H=Math.max(1,r.height); cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); g.setTransform(dpr,0,0,dpr,0,0);
      if(!P.live){ P.x=P.tx=W*0.7; P.y=P.ty=H*0.5; } }
    function spawn(x,y,vx,vy,n){ for(var i=0;i<n && parts.length<MAX;i++){ var a=Math.random()*Math.PI*2, sp=Math.random()*0.6;
      parts.push({ x:x+(Math.random()-0.5)*10, y:y+(Math.random()-0.5)*10, vx:vx*0.18+Math.cos(a)*sp, vy:vy*0.18+Math.sin(a)*sp-0.25, life:1, dec:0.006+Math.random()*0.012, s:6+Math.random()*22, h:(Math.random()*HUES.length)|0 }); } }
    function ghost(t){ var k=t/1000; return { x:W*(0.68+0.17*Math.sin(k*0.43)+0.04*Math.sin(k*1.7)), y:H*(0.48+0.2*Math.sin(k*0.71+1)+0.03*Math.cos(k*2.3)) }; }
    function frame(t){ if(!run) return; requestAnimationFrame(frame); var dt=Math.min(50, t-(last||t)); last=t;
      var idle=t-lastMove>2600; if(idle){ var q=ghost(t); P.tx=q.x; P.ty=q.y; }
      var px=P.x, py=P.y; P.x+=(P.tx-P.x)*(idle?0.05:0.22); P.y+=(P.ty-P.y)*(idle?0.05:0.22); P.vx=(P.x-px); P.vy=(P.y-py);
      var speed=Math.min(40, Math.hypot(P.vx,P.vy)); spawn(P.x,P.y,P.vx,P.vy, Math.round(1+speed*0.35+(idle?0:1)));
      g.globalCompositeOperation='source-over'; g.clearRect(0,0,W,H); g.globalCompositeOperation='lighter';
      /* the hand's own soft glow */
      g.globalAlpha=0.55; var R=110+speed*2; g.drawImage(SPR[0], P.x-R, P.y-R, R*2, R*2); g.globalAlpha=0.9; g.drawImage(SPR[2], P.x-26, P.y-26, 52, 52);
      for(var i=parts.length-1;i>=0;i--){ var p=parts[i]; p.life-=p.dec*(dt/16); if(p.life<=0){ parts.splice(i,1); continue; }
        p.vx*=0.985; p.vy=p.vy*0.985-0.006; p.x+=p.vx*(dt/16); p.y+=p.vy*(dt/16);
        var s=p.s*(0.4+p.life*0.6); g.globalAlpha=Math.min(1,p.life*1.15)*0.8; g.drawImage(SPR[p.h], p.x-s/2, p.y-s/2, s, s); }
      for(var j=rings.length-1;j>=0;j--){ var r=rings[j]; r.k+=dt/900; if(r.k>=1){ rings.splice(j,1); continue; }
        g.globalAlpha=(1-r.k)*0.5; g.strokeStyle='rgba(255,214,150,1)'; g.lineWidth=1.5; g.beginPath(); g.arc(r.x, r.y, 14+r.k*140, 0, Math.PI*2); g.stroke(); }
      g.globalAlpha=1; }
    function go(){ var want=seen && !document.hidden; if(want && !run){ run=true; last=0; requestAnimationFrame(frame); } else if(!want) run=false; }
    function at(e){ var r=hero.getBoundingClientRect(); return { x:e.clientX-r.left, y:e.clientY-r.top }; }
    hero.addEventListener('pointermove', function(e){ var q=at(e); P.tx=q.x; P.ty=q.y; if(!P.live){ P.x=q.x; P.y=q.y; } P.live=true; lastMove=performance.now(); tone(q.y, Math.hypot(e.movementX||0, e.movementY||0)); }, { passive:true });
    hero.addEventListener('pointerdown', function(e){ var q=at(e); P.tx=P.x=q.x; P.ty=P.y=q.y; P.live=true; lastMove=performance.now(); spawn(q.x,q.y,0,0,40); tone(q.y, 20, true); }, { passive:true });
    if('IntersectionObserver' in window) new IntersectionObserver(function(es){ seen=es[0].isIntersecting; go(); }).observe(hero);
    document.addEventListener('visibilitychange', go); addEventListener('resize', size); size(); go();

    /* ---------- the sound, only on request ---------- */
    var btn=hero.querySelector('.sp-sound'), A=null, out=null, on=false, band=-1, lastNote=0;
    var STEPS=[0,2,4,7,9,12,14,16,19,21,24,26];   // a major pentatonic over two octaves: every note fits, as on the stand
    if(btn && (window.AudioContext || window.webkitAudioContext)){ btn.hidden=false;
      btn.addEventListener('click', function(){
        if(!A){ var AC=window.AudioContext || window.webkitAudioContext; A=new AC();
          var comp=A.createDynamicsCompressor(), mix=A.createGain(), dly=A.createDelay(1), fb=A.createGain(), lp=A.createBiquadFilter(), wet=A.createGain();
          mix.gain.value=0.5; dly.delayTime.value=0.34; fb.gain.value=0.38; lp.type='lowpass'; lp.frequency.value=2600; wet.gain.value=0.32;
          mix.connect(comp); mix.connect(dly); dly.connect(lp); lp.connect(fb); fb.connect(dly); lp.connect(wet); wet.connect(comp); comp.connect(A.destination); out=mix; }
        on=!on; if(on && A.state==='suspended') A.resume();
        btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.textContent=btn.getAttribute(on ? 'data-on' : 'data-off');
        if(on) note(5, 0.5); });
    }
    function note(i, vel){ if(!A || !on) return; var t=A.currentTime, f=196*Math.pow(2, STEPS[Math.max(0,Math.min(STEPS.length-1,i))]/12), v=Math.max(0.05, Math.min(1, vel));
      [[1,'sine',0.32],[2,'triangle',0.07],[3,'sine',0.03]].forEach(function(h){ var o=A.createOscillator(), e=A.createGain(); o.type=h[1]; o.frequency.value=f*h[0];
        e.gain.setValueAtTime(0.0001,t); e.gain.exponentialRampToValueAtTime(h[2]*v, t+0.012); e.gain.exponentialRampToValueAtTime(0.0001, t+1.9/h[0]+0.3);
        o.connect(e); e.connect(out); o.start(t); o.stop(t+2.4); }); }
    function tone(y, speed, force){ if(!on) return; var b=Math.max(0, Math.min(STEPS.length-1, Math.floor((1-y/H)*STEPS.length))), now=performance.now();
      if((b!==band || force) && now-lastNote>85){ band=b; lastNote=now; note(b, 0.35+Math.min(0.65, (speed||0)/40)); rings.push({ x:P.tx, y:P.ty, k:0 }); } }
  }

  /* SITE-20: «copy the address» beside the mail link (a mailto with no mail program set up does nothing) */
  function copyWire(){ if(!(navigator.clipboard && navigator.clipboard.writeText)) return; [].forEach.call(document.querySelectorAll('.sp-copy'), function(b){ var t=b.textContent; b.hidden=false;
    b.addEventListener('click', function(){ navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function(){ b.textContent=b.getAttribute('data-done'); setTimeout(function(){ b.textContent=t; }, 2000); }, function(){}); }); }); }
  /* SITE-21: the loops of /play/ — muted, playing only while seen (a robot's capture keeps the poster); «Sound on» unmutes one and mutes the
     others. With less motion asked, the browser's own controls stay and nothing plays by itself. */
  function loopWire(){ var vs=[].slice.call(document.querySelectorAll('video[data-loop]')); if(!vs.length || reduce) return;
    var btnOf=function(v){ var b=v.nextElementSibling; return b && b.classList.contains('pl-snd') ? b : null; };
    var mark=function(v){ var b=btnOf(v); if(!b) return; b.setAttribute('aria-pressed', v.muted ? 'false' : 'true'); b.textContent=b.getAttribute(v.muted ? 'data-off' : 'data-on'); };
    vs.forEach(function(v){ v.removeAttribute('controls'); v.muted=true; var b=btnOf(v); if(!b) return; b.hidden=false;
      b.addEventListener('click', function(){ var un=v.muted; vs.forEach(function(o){ if(o!==v && !o.muted){ o.muted=true; mark(o); } }); v.muted=!un; mark(v);
        if(un){ var q=v.play(); if(q && q.catch) q.catch(function(){}); } }); });
    if(robot || !('IntersectionObserver' in window)) return;
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ var v=e.target;
      v.seen=e.isIntersecting; drive(v); }); }, { threshold:0.35 });
    var drive=function(v){ if(v.seen && !document.hidden){ if(v.preload==='none') v.preload='auto'; var q=v.play(); if(q && q.catch) q.catch(function(){}); } else v.pause(); };
    vs.forEach(function(v){ io.observe(v); });
    document.addEventListener('visibilitychange', function(){ vs.forEach(drive); }); }
  function start(){ topWire(); revealWire(); countWire(); heroWire(); copyWire(); loopWire(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
