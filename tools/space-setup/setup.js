/* SPACE-22 — THE SETUP FILM (dev tool; rendered by tools/space-setup/render.mjs, never shipped): a drawn room with the stand — the screen
   (projection or TV), the webcam and what it sees, the player, the projector (behind the player → a shadow; short-throw at the wall → none),
   the light on the hands (front-above lamp, a window behind, a dark hall, a bright day). Deterministic: renderAt(t) draws the frame at t s.
   ?lang=ru|en. All drawn by code (three.js r128, MIT, the copy Space ships); the screen shows our own capture of the stand. */
(function(){
const Q=new URLSearchParams(location.search), LANG=Q.get('lang')==='en' ? 'en' : 'ru';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const TX={
  ru:{ scenes:[
    ['Handsong Space', 'Как поставить стенд', 'Где стоит человек, экран, камера и свет — и почему именно так.'],
    ['Принцип', 'Руки в воздухе — это музыка', 'Камера видит руки. Экран и звук отвечают каждому касанию пальцев.'],
    ['Камера', 'По центру экрана, лицом к игроку', 'Под экраном или над ним. Игрок стоит в 1–2 м от камеры — обе поднятые руки в кадре.'],
    ['Проектор', 'Проектор за спиной — тень на картинке', 'Игрок стоит между проектором и экраном и закрывает изображение собой.'],
    ['Проектор', 'Лучше: короткофокусный у стены', 'Он светит снизу, почти вплотную к экрану, — тени нет. Или повесьте проектор высоко над игроком.'],
    ['Светлый зал, день', 'Днём картинка проектора блёкнет', 'В светлом зале берите телевизор или LED-экран — они ярче. Камере дневной свет только помогает.'],
    ['Свет на руки', 'Мягкий свет спереди и сверху', 'Лампа выше и сбоку от экрана, направлена на игрока: руки видны, свет не слепит и не падает на экран. Как в обычной светлой комнате.'],
    ['Свет сзади', 'Окно за спиной — силуэт', 'Яркое окно или прожектор позади игрока: камера видит тёмный силуэт и плохо находит пальцы. Закройте окно или разверните стенд.'],
    ['Тёмный зал', 'Картинке темнота нравится, рукам — нет', 'Проектор в темноте яркий. Добавьте одну мягкую лампу на игрока — иначе камера не увидит рук.'],
    ['Коротко', 'Пять правил стенда', 'Тогда руки видны, картинка яркая, и стенд работает весь день.'] ],
    lb:{ screen:'экран', cam:'камера', camS:'по центру, лицом к игроку', player:'игрок', dist:'1–2 м', proj:'проектор', shadow:'тень', ust:'короткофокусный проектор', ustS:'тени нет',
      faded:'блёкло', tv:'телевизор / LED', tvS:'ярко и днём', lamp:'мягкая лампа', lampS:'выше и сбоку от экрана', window:'яркое окно', speakers:'колонки', hands:'руки' },
    inset:'Так видит камера', good2:'Обе руки в кадре', goodLit:'Руки видны ясно', badBack:'Пальцы не видны', badDark:'Слишком темно',
    list:['Экран на уровне глаз', 'Камера по центру экрана, игрок в 1–2 м', 'Проектор у стены или над игроком — не за спиной', 'Свет на руки спереди и сверху, не на экран', 'Никаких ярких окон за спиной игрока'] },
  en:{ scenes:[
    ['Handsong Space', 'How to set up the stand', 'Where the player, the screen, the camera and the light go — and why.'],
    ['How it works', 'Hands in the air make music', 'The camera sees the hands. The screen and the sound answer every touch of the fingers.'],
    ['Camera', 'Centred on the screen, facing the player', 'Below or above the screen. The player stands 1–2 m from the camera, both raised hands in the frame.'],
    ['Projector', 'A projector behind the player casts a shadow', 'The player stands between the projector and the screen and blocks the picture.'],
    ['Projector', 'Better: a short-throw at the wall', 'It shines from below, close to the screen — no shadow. Or hang the projector high above the player.'],
    ['Bright hall, daytime', 'By day a projected picture fades', 'In a bright hall use a TV or an LED screen — they are brighter. Daylight only helps the camera.'],
    ['Light on the hands', 'Soft light from the front, above', 'A lamp above and beside the screen, aimed at the player: the hands are clear, no glare, no light on the screen. Like an ordinary bright room.'],
    ['Light from behind', 'A window behind: a silhouette', 'A bright window or a spotlight behind the player: the camera sees a dark shape and loses the fingers. Close the window or turn the stand.'],
    ['Dark hall', 'Darkness suits the picture, not the hands', 'A projector is bright in the dark. Add one soft lamp on the player — or the camera cannot see the hands.'],
    ['In short', 'Five rules for the stand', 'Then the hands are clear, the picture is bright, and the stand works all day.'] ],
    lb:{ screen:'screen', cam:'camera', camS:'centred, facing the player', player:'player', dist:'1–2 m', proj:'projector', shadow:'shadow', ust:'short-throw projector', ustS:'no shadow',
      faded:'faded', tv:'TV / LED screen', tvS:'bright by day too', lamp:'soft lamp', lampS:'above and beside the screen', window:'bright window', speakers:'speakers', hands:'hands' },
    inset:'What the camera sees', good2:'Both hands in the frame', goodLit:'Hands clearly visible', badBack:'Fingers not visible', badDark:'Too dark',
    list:['Screen at eye level', 'Camera centred on the screen, player 1–2 m away', 'Projector at the wall or above the player — not behind', 'Light on the hands from the front, above — not on the screen', 'No bright windows behind the player'] } }[LANG];

/* the timeline: each scene's length, the view (from → to, looking at), and what shows */
const SC=[
  { d:8,  from:[5.6,3.3,6.4], to:[4.3,2.6,5.3], at:[0,1.2,1.2], amb:.55, show:{ screen:1, frust:.25 } },
  { d:9,  from:[3.7,2.0,4.7], to:[2.7,1.8,4.0], at:[0,1.3,1.0], amb:.55, show:{ screen:1, frust:.35 }, lb:['screen','cam','player','speakers'], glow:1 },
  { d:12, from:[4.5,2.3,1.0], to:[4.0,2.15,1.3], at:[0,0.8,1.1], amb:.55, show:{ screen:1, frust:1, dim:1 }, lb:['cam','dist','hands'], inset:{ v:'good2', good:1 }, glow:1 },
  { d:11, from:[-3.4,2.4,6.6], to:[-2.9,2.2,6.0], at:[0,1.25,1.9], amb:.4, show:{ screen:1, front:1, beamF:1, shadow:1 }, lb:['proj','shadow'] },
  { d:11, from:[-2.9,2.2,5.4], to:[-2.6,1.6,3.7], at:[0,1.0,0.4], amb:.4, show:{ screen:1, ust:1, beamU:1 }, lb:['ust'] },
  { d:12, from:[3.3,1.9,5.3], to:[2.5,1.7,4.5], at:[0,1.4,0.5], amb:1.25, show:{ screen:'day', tv:'day', win:.0 }, lb:['faded','tv'], day:1 },
  { d:12, from:[4.7,2.7,3.5], to:[4.1,2.4,3.0], at:[0.3,1.5,1.0], amb:.3, show:{ screen:1, lamp:1, cone:1 }, lb:['lamp'], inset:{ v:'goodLit', good:1 }, insetLeft:1, glow:1 },
  { d:11, from:[3.9,2.0,0.9], to:[3.4,1.9,1.4], at:[0,1.4,3.6], amb:.3, show:{ screen:1, win:1, back:1 }, lb:['window'], inset:{ v:'badBack', good:0 } },
  { d:11, from:[3.0,1.8,5.0], to:[2.3,1.6,4.2], at:[0,1.3,0.6], amb:.06, show:{ screen:1, lamp:'dark', cone:'dark' }, lb:['lamp'], inset:'dark', insetLeft:1 },
  { d:13, orbit:[0.55,1.25], at:[0,1.2,1.4], amb:.5, show:{ screen:1, lamp:1, cone:.5, frust:.35, dim:.6 }, list:1 } ];
let T0=0; for(const s of SC){ s.t0=T0; T0+=s.d; } const DUR=T0;

const cv=document.getElementById('gl');
const R=new THREE.WebGLRenderer({ canvas:cv, antialias:true, preserveDrawingBuffer:true }); R.setSize(1920,1080,false); R.setPixelRatio(1);
R.outputEncoding=THREE.sRGBEncoding; R.toneMapping=THREE.ACESFilmicToneMapping; R.autoClear=false;
const S=new THREE.Scene(); S.background=new THREE.Color(0x0b0a09); S.fog=new THREE.Fog(0x0b0a09, 9, 18);
const cam=new THREE.PerspectiveCamera(38, 1920/1080, 0.05, 60);
const std=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({ color:c, roughness:r, metalness:m });
const fade=(m)=>{ m.transparent=true; return m; };
/* room */
const floor=new THREE.Mesh(new THREE.PlaneGeometry(10,9), std(0x2a2622,.95)); floor.rotation.x=-Math.PI/2; floor.position.set(0,0,3.5); S.add(floor);
const wall=new THREE.Mesh(new THREE.PlaneGeometry(10,3.4), std(0x1d1b19,.95)); wall.position.set(0,1.7,0); S.add(wall);
const backWall=new THREE.Mesh(new THREE.PlaneGeometry(10,3.4), std(0x24211e,.95)); backWall.rotation.y=Math.PI; backWall.position.set(0,1.7,5.6); S.add(backWall);
const winMat=fade(new THREE.MeshBasicMaterial({ color:0xfff4e0, toneMapped:false })); const win=new THREE.Mesh(new THREE.PlaneGeometry(3.4,2.3), winMat); win.rotation.y=Math.PI; win.position.set(0,1.75,5.59); S.add(win);
const winFrame=new THREE.Mesh(new THREE.PlaneGeometry(3.55,2.45), std(0x3a352f)); winFrame.rotation.y=Math.PI; winFrame.position.set(0,1.75,5.595); S.add(winFrame);
/* screen: a projection on the wall and a TV, both showing the stand */
const tex=new THREE.TextureLoader().load('/tools/.site-src/space-wall-'+LANG+'-raw.png', ()=>{ texReady=true; }); tex.encoding=THREE.sRGBEncoding; let texReady=false;
const scrMat=fade(new THREE.MeshBasicMaterial({ map:tex, toneMapped:false })); const scr=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.4625), scrMat); scr.position.set(0,1.62,0.012); S.add(scr);
const washMat=fade(new THREE.MeshBasicMaterial({ color:0xd8d2c8, toneMapped:false, opacity:0 })); const wash=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.4625), washMat); wash.position.set(0,1.62,0.016); S.add(wash);
const tv=new THREE.Group(); const tvBody=new THREE.Mesh(new THREE.BoxGeometry(1.86,1.08,0.07), fade(std(0x050505,.4,.3))); tv.add(tvBody);
const tvMat=fade(new THREE.MeshBasicMaterial({ map:tex, toneMapped:false })); const tvScr=new THREE.Mesh(new THREE.PlaneGeometry(1.78,1.0), tvMat); tvScr.position.z=0.037; tv.add(tvScr); tv.position.set(0,1.55,0.1); S.add(tv);
const speakers=[-1.75,1.75].map(x=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.36,0.22), std(0x111111,.6)); m.position.set(x,0.78,0.25); S.add(m);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.6,8), std(0x333333)); st.position.set(x,0.3,0.25); S.add(st); return m; });
/* the webcam on a tripod under the screen, looking at the player's chest */
const CAMP=V(0,0.8,0.32), LOOK=V(0,1.42,1.9);
const webcam=new THREE.Group(); const wb=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.045,0.05), std(0x101010,.4)); webcam.add(wb);
const lens=new THREE.Mesh(new THREE.CircleGeometry(0.014,20), new THREE.MeshBasicMaterial({ color:0x4b7bff })); lens.position.z=0.026; webcam.add(lens);
webcam.position.copy(CAMP); webcam.lookAt(LOOK); S.add(webcam);   // a non-camera object points its +z (the lens) at the target
for(const a of [0,2.1,4.2]){ const l=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.82,6), std(0x2b2b2b)); l.position.set(Math.sin(a)*0.12, 0.39, 0.32+Math.cos(a)*0.12); l.lookAt(CAMP.x, 0.8, CAMP.z); l.rotateX(Math.PI/2); S.add(l); }
const eye=new THREE.PerspectiveCamera(40, 16/9, 0.05, 30); eye.position.copy(CAMP); eye.lookAt(LOOK); eye.updateMatrixWorld();
/* the camera's field of view: a translucent pyramid to 3.2 m */
const frust=new THREE.Group(); { const D=3.2, hv=Math.tan(THREE.MathUtils.degToRad(20))*D, hh=hv*16/9, c=[[-hh,-hv],[hh,-hv],[hh,hv],[-hh,hv]].map(([x,y])=>V(x,y,-D).applyMatrix4(eye.matrixWorld)), o=CAMP;
  const pos=[]; for(let i=0;i<4;i++){ const a=c[i], b=c[(i+1)%4]; pos.push(o.x,o.y,o.z, a.x,a.y,a.z, b.x,b.y,b.z); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  frust.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:0xffc978, transparent:true, opacity:.08, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending })));
  const lp=[]; for(const a of c) lp.push(o.x,o.y,o.z, a.x,a.y,a.z); for(let i=0;i<4;i++){ const a=c[i], b=c[(i+1)%4]; lp.push(a.x,a.y,a.z,b.x,b.y,b.z); }
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp,3)); frust.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color:0xffc978, transparent:true, opacity:.7 }))); }
S.add(frust);
/* the player: simple solids, facing the screen (−z), both hands raised in front */
const player=new THREE.Group(), body=[]; const skin=std(0xa08c74,.8), cloth=std(0x4a4f5c,.9), pants=std(0x2e2f36,.9);
function limb(a,b,r,m){ const d=b.clone().sub(a), L=d.length(), g=new THREE.CylinderGeometry(r,r,L,12), me=new THREE.Mesh(g,m); me.position.copy(a.clone().add(b).multiplyScalar(.5));
  me.quaternion.setFromUnitVectors(V(0,1,0), d.normalize()); player.add(me); body.push(me); const j=new THREE.Mesh(new THREE.SphereGeometry(r,12,8), m); j.position.copy(b); player.add(j); body.push(j); return me; }
limb(V(-0.1,0,0),V(-0.1,0.86,0),0.065,pants); limb(V(0.1,0,0),V(0.1,0.86,0),0.065,pants);
{ const t=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.16,0.6,16), cloth); t.position.set(0,1.14,0); player.add(t); body.push(t);
  const h=new THREE.Mesh(new THREE.SphereGeometry(0.115,20,14), skin); h.position.set(0,1.6,0); player.add(h); body.push(h);
  const n=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.1,10), skin); n.position.set(0,1.47,0); player.add(n); body.push(n); }
const HANDS=[]; for(const s of [-1,1]){ const sh=V(0.21*s,1.4,0), el=V(0.3*s,1.22,-0.2), hd=V(0.3*s,1.5,-0.34); limb(sh,el,0.045,cloth); limb(el,hd,0.04,skin);
  const hm=new THREE.Mesh(new THREE.SphereGeometry(0.055,14,10), std(0xa08c74,.7)); hm.material=hm.material.clone(); hm.position.copy(hd); hm.scale.set(1,1.35,0.6); player.add(hm); body.push(hm); HANDS.push(hm); }
player.position.set(0,0,1.9); S.add(player); player.updateMatrixWorld(true);
/* the projectors: one on the ceiling behind the player, one short-throw at the wall's foot */
const front=new THREE.Group(); { const b=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.12,0.28), fade(std(0xdedede,.5))); front.add(b);
  const tb=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.05,0.6), fade(std(0x3a332c,.8))); tb.position.y=-0.085; front.add(tb);   // a table behind the player (a ceiling mount would shine over the head)
  for(const [x,z] of [[-0.35,-0.25],[0.35,-0.25],[-0.35,0.25],[0.35,0.25]]){ const lg=new THREE.Mesh(new THREE.BoxGeometry(0.04,1.14,0.04), fade(std(0x3a332c,.8))); lg.position.set(x,-0.68,z); front.add(lg); }
  const l=new THREE.Mesh(new THREE.CircleGeometry(0.035,16), fade(new THREE.MeshBasicMaterial({ color:0xfff6dd }))); l.position.z=-0.142; l.rotation.y=Math.PI; front.add(l); } front.position.set(0,1.31,4.3); S.add(front);
const FL=V(0,1.31,4.16);
const ust=new THREE.Group(); { const b=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.13,0.36), fade(std(0xe8e8e8,.5))); ust.add(b); const tb=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.26,0.45), fade(std(0x3a332c,.8))); tb.position.y=-0.2; ust.add(tb); } ust.position.set(0,0.4,0.42); S.add(ust);
const UL=V(0,0.47,0.3);
function beam(from){ const c=[[-1.3,0.8888],[1.3,0.8888],[1.3,2.3513],[-1.3,2.3513]].map(([x,y])=>V(x,y,0.02)); const pos=[];
  for(let i=0;i<4;i++){ const a=c[i], b=c[(i+1)%4]; pos.push(from.x,from.y,from.z, a.x,a.y,a.z, b.x,b.y,b.z); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  const m=new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:0xfff1d6, transparent:true, opacity:.07, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending })); S.add(m); return m; }
const beamF=beam(FL), beamU=beam(UL);
/* the shadow the front projector throws: the player's solids flattened onto the wall from the lens (a planar shadow) */
const shadow=new THREE.Group(); { const P=[0,0,1,-0.02], L=[FL.x,FL.y,FL.z,1], d=P[0]*L[0]+P[1]*L[1]+P[2]*L[2]+P[3]*L[3], M=new THREE.Matrix4(), e=[];
  for(let r=0;r<4;r++) for(let c=0;c<4;c++) e.push((r===c ? d : 0) - L[r]*P[c]); M.set(...e);
  const sm=new THREE.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:.85, depthWrite:false });
  for(const b of body){ const m=new THREE.Mesh(b.geometry, sm); m.matrixAutoUpdate=false; m.frustumCulled=false; m.matrix.copy(M).multiply(b.matrixWorld); m.matrixWorldNeedsUpdate=true; m.renderOrder=5; /* after the screen: it writes no depth */ shadow.add(m); } } S.add(shadow);
/* the soft lamp above and beside the screen, aimed at the player's hands; its light as a faint cone */
const LP=V(1.25,2.45,0.35), LT=V(0,1.4,1.65);
const lampG=new THREE.Group(); { const hd=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.16,0.2,20,1,true), fade(std(0x2a2a2a,.6))); hd.material.side=THREE.DoubleSide; lampG.add(hd);
  const df=new THREE.Mesh(new THREE.CircleGeometry(0.155,20), fade(new THREE.MeshBasicMaterial({ color:0xfff0d0 }))); df.rotation.x=Math.PI/2; df.position.y=-0.1; lampG.add(df); }
lampG.position.copy(LP); lampG.quaternion.setFromUnitVectors(V(0,-1,0), LT.clone().sub(LP).normalize()); S.add(lampG);
const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.4,6), fade(std(0x2a2a2a))); arm.position.set(LP.x+0.05,LP.y+0.2,0.18); arm.rotation.x=0.6; S.add(arm);
const cone=(()=>{ const L=LT.distanceTo(LP)+0.35, g=new THREE.ConeGeometry(0.75,L,40,1,true); g.translate(0,-L/2,0);
  const m=new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:0xffe2b0, transparent:true, opacity:.06, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending }));
  m.position.copy(LP); m.quaternion.setFromUnitVectors(V(0,-1,0), LT.clone().sub(LP).normalize()); S.add(m); return m; })();
/* lights */
const hemi=new THREE.HemisphereLight(0xfff2e0, 0x2a2420, .5); S.add(hemi);
const spot=new THREE.SpotLight(0xffe7c4, 0, 7, 0.55, 0.9, 1.2); spot.position.copy(LP); spot.target.position.copy(LT); S.add(spot); S.add(spot.target);
const backL=new THREE.SpotLight(0xfff4e0, 0, 9, 0.8, 1, 1); backL.position.set(0,1.6,5.5); backL.target.position.set(0,1.3,1.0); S.add(backL); S.add(backL.target);
const scrGlow=new THREE.PointLight(0x9fe08a, 0, 4.5, 1.6); scrGlow.position.set(0,1.5,0.7); S.add(scrGlow);
const handGlow=new THREE.PointLight(0xffc978, 0, 1.2, 2); S.add(handGlow);
/* dimension line on the floor, camera → player */
const dim=(()=>{ const g=new THREE.BufferGeometry(); const a=V(0.55,0.012,CAMP.z), b=V(0.55,0.012,1.9);
  g.setAttribute('position', new THREE.Float32BufferAttribute([a.x,a.y,a.z,b.x,b.y,b.z, a.x-0.08,a.y,a.z,a.x+0.08,a.y,a.z, b.x-0.08,b.y,b.z,b.x+0.08,b.y,b.z],3));
  const m=new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color:0xffc978, transparent:true })); S.add(m); return m; })();

/* labels: html chips over 3D points */
const LBD={ screen:[V(0,2.5,0.05),'screen'], cam:[V(0,0.92,0.32),'cam','camS'], player:[V(0,1.86,1.9),'player'], speakers:[V(1.75,1.12,0.25),'speakers'],
  dist:[V(0.55,0.06,1.1),'dist'], hands:[V(0.3,1.72,1.56),'hands'], proj:[V(0,1.6,4.3),'proj'], shadow:[V(0.45,2.2,0.05),'shadow','',' bad'],
  ust:[V(0,0.66,0.42),'ust','ustS',' good'], faded:[V(-1.0,2.45,0.05),'faded','',' bad'], tv:[V(0,2.25,0.12),'tv','tvS',' good'],
  lamp:[V(1.25,2.2,0.35),'lamp','lampS',' below'], window:[V(0,2.55,5.55),'window','',' bad'] };
const LBL={}; const host=document.getElementById('labels');
for(const [k,[p,t,s,c]] of Object.entries(LBD)){ const e=document.createElement('div'); e.className='lb'+(c||''); e.innerHTML=TX.lb[t]+(s ? '<small>'+TX.lb[s]+'</small>' : ''); e.style.opacity='0'; host.appendChild(e); LBL[k]={ e, p }; }
const $=id=>document.getElementById(id);
$('insetB').textContent=TX.inset;
$('list').innerHTML=TX.list.map((s,i)=>'<div><span>'+(i+1)+'</span>'+s+'</div>').join('');

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const lerp=(a,b,t)=>a+(b-a)*t, lv=(a,b,t)=>V(lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t));
function sceneAt(t){ let i=0; while(i<SC.length-1 && t>=SC[i].t0+SC[i].d) i++; return i; }
function poseOf(i,u){ const s=SC[i]; if(s.orbit){ const a=lerp(s.orbit[0],s.orbit[1],u); return { p:V(Math.sin(a)*5.6, 2.9, 1.4+Math.cos(a)*5.6), at:V(...s.at) }; }
  return { p:lv(s.from,s.to,u), at:V(...s.at) }; }
/* how strongly an item shows in scene i at local time (sub-steps: 'day' = the projection first, the TV second; 'dark' = the lamp only in the second half) */
function val(i, k, lt){ const s=SC[i], v=s.show[k]; if(v==null) return 0; if(typeof v==='number') return v;
  const h=s.d/2; if(v==='day') return k==='screen' ? 1-sm(h-0.4,h+0.4,lt) : sm(h-0.4,h+0.4,lt); if(v==='dark') return sm(h-0.4,h+0.4,lt); return 1; }
function mixed(i, k, lt){ const cur=val(i,k,lt); if(i===0) return cur; const p=SC[i-1], prev=val(i-1,k,p.d); return lerp(prev,cur,sm(0,0.9,lt)); }
const setOp=(o,a)=>{ o.visible=a>0.003; o.traverse(x=>{ const m=x.material; if(m){ if(m.userData.op==null) m.userData.op=m.opacity; m.opacity=m.userData.op*a; } }); };   // the base opacity kept on the material (shadow solids share one)

function renderAt(t){
  const i=sceneAt(t), s=SC[i], lt=t-s.t0, u=lt/s.d;
  /* the view: the scene's own slow move; the first second blends from the last scene's end */
  let P=poseOf(i,u); if(i>0 && lt<1.2){ const q=poseOf(i-1,1), k=sm(0,1.2,lt); P={ p:q.p.clone().lerp(P.p,k), at:q.at.clone().lerp(P.at,k) }; }
  cam.position.copy(P.p); cam.lookAt(P.at); cam.updateMatrixWorld();
  const amb=i>0 ? lerp(SC[i-1].amb, s.amb, sm(0,1,lt)) : s.amb; hemi.intensity=amb*0.9;
  const scrA=mixed(i,'screen',lt), tvA=mixed(i,'tv',lt), day=i>0 ? lerp(SC[i-1].day||0, s.day||0, sm(0,1,lt)) : 0;
  setOp(scr, scrA); washMat.opacity=scrA*Math.min(.62, Math.max(0, amb-0.6)*1.0); wash.visible=washMat.opacity>0.003; setOp(tv, tvA);
  setOp(frust, mixed(i,'frust',lt)); setOp(dim, mixed(i,'dim',lt));
  setOp(front, mixed(i,'front',lt)); setOp(beamF, mixed(i,'beamF',lt)); setOp(shadow, mixed(i,'shadow',lt));
  setOp(ust, mixed(i,'ust',lt)); setOp(beamU, mixed(i,'beamU',lt));
  const lampA=mixed(i,'lamp',lt), winA=mixed(i,'win',lt); setOp(lampG, Math.max(lampA,0.0)); setOp(arm, lampA); setOp(cone, mixed(i,'cone',lt));
  spot.intensity=lampA*2.6; winMat.color.setScalar(lerp(0.16, 1.0, Math.max(winA, day*0.7))); backL.intensity=winA*3.2+day*0.8;
  scrGlow.intensity=(scrA*0.9+tvA*0.7)*(1.2-Math.min(1,amb));
  /* the hands answer: a soft pulse while the screen plays */
  const g=(s.glow ? 1 : 0)*(0.5+0.5*Math.sin(t*5.2)); for(const h of HANDS){ h.material.emissive.setHex(0xffb860); h.material.emissiveIntensity=g*0.55; }
  handGlow.position.set(0,1.55,1.5); handGlow.intensity=g*0.6;
  R.toneMappingExposure=1.0; R.setViewport(0,0,1920,1080); R.setScissorTest(false); R.clear(); R.render(S,cam);
  /* the inset: the same room from the webcam (auto exposure darkens the player against a bright window) */
  const ins=s.inset, insEl=$('inset'), vEl=$('verdict');
  const left=!!s.insetLeft; insEl.style.left=left ? '80px' : ''; insEl.style.right=left ? 'auto' : '70px'; insEl.style.top=left ? '150px' : '70px';
  vEl.style.left=left ? '80px' : ''; vEl.style.right=left ? 'auto' : '70px'; vEl.style.top=left ? '490px' : '410px';
  if(ins){ const x=left ? 80 : 1920-70-576, y=left ? 1080-150-324 : 1080-70-324; R.setViewport(x,y,576,324); R.setScissor(x,y,576,324); R.setScissorTest(true);
    const hideF=[frust.visible, dim.visible, cone.visible]; frust.visible=dim.visible=cone.visible=false;
    R.toneMappingExposure= winA>0.05 ? lerp(1, 0.28, winA) : 1.0; R.clear(); R.render(S,eye); [frust.visible, dim.visible, cone.visible]=hideF; R.setScissorTest(false);
    insEl.hidden=false; let vk, good;
    if(ins==='dark'){ const on=lt>s.d/2; vk= on ? 'goodLit' : 'badDark'; good=on; } else { vk=ins.v; good=!!ins.good; }
    vEl.hidden=false; vEl.className='verdict '+(good ? 'good' : 'bad'); vEl.textContent=(good ? '✓ ' : '✕ ')+TX[vk];
    const a=String(sm(0.3,1.0,lt)*(1-sm(s.d-0.5,s.d,lt))); insEl.style.opacity=a; vEl.style.opacity=a; }
  else{ insEl.hidden=true; vEl.hidden=true; }
  /* words */
  const [k,h,pp]=TX.scenes[i], ca=sm(0.15,0.8,lt)*(1-sm(s.d-0.45,s.d,lt)); $('capK').textContent=k; $('capH').textContent=h; $('capP').textContent=pp; $('cap').style.opacity=String(ca);
  const L=$('list'); L.hidden=!s.list; if(s.list) L.style.opacity=String(sm(0.8,1.8,lt));
  /* labels: shown in their scenes; the bright-day pair by sub-step */
  for(const [key,o] of Object.entries(LBL)){ let a=(s.lb||[]).includes(key) ? sm(0.6,1.3,lt)*(1-sm(s.d-0.45,s.d,lt)) : 0;
    if(key==='faded') a*=1-sm(s.d/2-0.3,s.d/2+0.3,lt); if(key==='tv') a*=sm(s.d/2-0.3,s.d/2+0.3,lt);
    if(key==='lamp' && s.inset==='dark') a*=sm(s.d/2-0.3,s.d/2+0.3,lt);
    const q=o.p.clone().project(cam); const vis=a>0.01 && q.z<1; o.e.style.opacity=vis ? String(a) : '0';
    if(vis){ o.e.style.left=((q.x+1)/2*1920).toFixed(1)+'px'; o.e.style.top=((1-q.y)/2*1080-10).toFixed(1)+'px'; } }
}
window.SETUP={ dur:DUR, fps:30, renderAt, ready:()=>texReady && document.fonts.status==='loaded', scenes:SC.map(s=>({ t0:s.t0, d:s.d })) };
document.fonts.load('750 64px "Space Inter"'); document.fonts.load('450 30px "Space Inter"');
if(!Q.has('still')){ const t0=performance.now(); const loop=()=>{ renderAt(((performance.now()-t0)/1000)%DUR); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
