/* SPACE-22 / SPACE-24 — THE SETUP FILM (dev tool; rendered by tools/space-setup/render.mjs, never shipped): a drawn room with the stand — the
   screen (projection, TV or LED wall), the webcam just below it at chest height and what it sees, the laptop beside it with its cables, the
   player, the camera's height and the hand's distance, the projector (behind the player → a shadow; short-throw at the wall → none), the light
   on the hands (front-above lamp, a window behind, a dark hall, a bright day), three layouts (TV + the laptop's camera, short-throw, LED wall).
   Deterministic: renderAt(t) draws the frame at t s. ?lang=ru|en. All drawn by code (three.js r128, MIT, the copy Space ships); the screen
   shows our own capture of the stand. */
(function(){
const Q=new URLSearchParams(location.search), LANG=Q.get('lang')==='en' ? 'en' : 'ru';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const TX={
  ru:{ scenes:[
    ['Handsong Space', 'Как поставить стенд', 'Где стоят человек, экран, камера, ноутбук и свет — и почему именно так.'],
    ['Принцип', 'Руки в воздухе — это музыка', 'Камера видит руки. Экран и звук отвечают каждому касанию пальцев. Ноутбук сбоку ведёт всё это.'],
    ['Камера', 'По центру, прямо под экраном', 'На штативе, 1,2–1,4 м от пола — на уровне груди, смотрит на игрока. Игрок в 1–2 м: обе поднятые руки в кадре.'],
    ['Высота камеры', 'Почему на уровне груди', 'Весь экран по высоте — это ход руки около 1 м. Глубину стенд читает по размеру руки: камера на уровне груди видит руку вверху и внизу почти одинаково далеко.'],
    ['Проектор', 'Проектор за спиной — тень на картинке', 'Игрок стоит между проектором и экраном и закрывает изображение собой.'],
    ['Проектор', 'Лучше: короткофокусный у стены', 'Он светит снизу, почти вплотную к стене, — тени нет. Или повесьте проектор высоко над игроком.'],
    ['Светлый зал, день', 'Днём картинка проектора блёкнет', 'В светлом зале берите телевизор или LED-экран — они ярче. Камере дневной свет только помогает.'],
    ['Свет на руки', 'Мягкий свет спереди и сверху', 'Лампа выше и сбоку от экрана, направлена на игрока: руки видны, свет не слепит и не падает на экран. Как в обычной светлой комнате.'],
    ['Свет сзади', 'Окно за спиной — силуэт', 'Яркое окно или прожектор позади игрока: камера видит тёмный силуэт и плохо находит пальцы. Закройте окно или разверните стенд.'],
    ['Тёмный зал', 'Картинке темнота нравится, рукам — нет', 'Проектор в темноте яркий. Добавьте одну мягкую лампу на игрока — иначе камера не увидит рук.'],
    ['Вариант 1 · малый', 'Телевизор и камера ноутбука', 'Ноутбук на подставке прямо под телевизором, его камера смотрит на игрока. Картинка — на телевизор: Win+P → «Только второй экран».'],
    ['Вариант 2 · средний', 'Короткофокусный проектор', 'Большая картинка на стене, проектор у стены, камера на штативе под картинкой. Ноутбук сбоку, кабели по полу.'],
    ['Вариант 3 · большой', 'LED-экран', 'Для светлого зала и большой публики. Камера на штативе под экраном, ноутбук сбоку.'],
    ['Коротко', 'Шесть правил стенда', 'Тогда руки видны, картинка яркая, и стенд работает весь день.'] ],
    lb:{ screen:'экран', cam:'камера', camS:'по центру, под экраном', player:'игрок', dist:'1–2 м', proj:'проектор', shadow:'тень', ust:'короткофокусный проектор', ustS:'тени нет',
      faded:'блёкло', tv:'телевизор / LED', tvS:'ярко и днём', lamp:'мягкая лампа', lampS:'выше и сбоку от экрана', window:'яркое окно', speakers:'колонки', hands:'руки',
      laptop:'ноутбук', laptopS:'сбоку, от розетки', lapCam:'камера ноутбука', lapCamS:'ноутбук под телевизором', led:'LED-экран', ledS:'ярко в любом зале',
      camLow:'низко · 0,6 м', camMid:'на уровне груди · 1,3 м', camHigh:'над экраном · 2,9 м', travel:'весь экран ≈ 1 м хода руки' },
    inset:'Так видит камера', good2:'Обе руки в кадре', goodLit:'Руки видны ясно', badBack:'Пальцы не видны', badDark:'Слишком темно',
    hLow:'Рука вверху на {p}% дальше — глубина «плывёт»', hMid:'Разница всего {p}%', hHigh:'Рука внизу на {p}% дальше',
    list:['Низ экрана — примерно на уровне груди', 'Камера по центру, прямо под экраном; игрок в 1–2 м', 'Проектор у стены или над игроком — не за спиной', 'Свет на руки спереди и сверху, не на экран', 'Никаких ярких окон за спиной игрока', 'Ноутбук от розетки, сон и заставка выключены'] },
  en:{ scenes:[
    ['Handsong Space', 'How to set up the stand', 'Where the player, the screen, the camera, the laptop and the light go — and why.'],
    ['How it works', 'Hands in the air make music', 'The camera sees the hands. The screen and the sound answer every touch of the fingers. The laptop at the side runs it all.'],
    ['Camera', 'Centred, just below the screen', 'On a tripod 1.2–1.4 m high — chest height, facing the player. The player stands 1–2 m away: both raised hands in the frame.'],
    ['Camera height', 'Why chest height', 'The screen\'s full height is about 1 m of hand travel. The stand reads depth from the hand\'s size: at chest height the hand is almost equally far at the top and at the bottom.'],
    ['Projector', 'A projector behind the player casts a shadow', 'The player stands between the projector and the screen and blocks the picture.'],
    ['Projector', 'Better: a short-throw at the wall', 'It shines from below, close to the wall — no shadow. Or hang the projector high above the player.'],
    ['Bright hall, daytime', 'By day a projected picture fades', 'In a bright hall use a TV or an LED screen — they are brighter. Daylight only helps the camera.'],
    ['Light on the hands', 'Soft light from the front, above', 'A lamp above and beside the screen, aimed at the player: the hands are clear, no glare, no light on the screen. Like an ordinary bright room.'],
    ['Light from behind', 'A window behind: a silhouette', 'A bright window or a spotlight behind the player: the camera sees a dark shape and loses the fingers. Close the window or turn the stand.'],
    ['Dark hall', 'Darkness suits the picture, not the hands', 'A projector is bright in the dark. Add one soft lamp on the player — or the camera cannot see the hands.'],
    ['Layout 1 · small', 'A TV and the laptop\'s own camera', 'The laptop on a stand just below the TV, its camera facing the player. The picture goes to the TV: Win+P → «Second screen only».'],
    ['Layout 2 · medium', 'A short-throw projector', 'A big picture on the wall, the projector at the wall, the camera on a tripod below the picture. The laptop at the side, cables along the floor.'],
    ['Layout 3 · large', 'An LED wall', 'For a bright hall and a big crowd. The camera on a tripod below the screen, the laptop at the side.'],
    ['In short', 'Six rules for the stand', 'Then the hands are clear, the picture is bright, and the stand works all day.'] ],
    lb:{ screen:'screen', cam:'camera', camS:'centred, below the screen', player:'player', dist:'1–2 m', proj:'projector', shadow:'shadow', ust:'short-throw projector', ustS:'no shadow',
      faded:'faded', tv:'TV / LED screen', tvS:'bright by day too', lamp:'soft lamp', lampS:'above and beside the screen', window:'bright window', speakers:'speakers', hands:'hands',
      laptop:'laptop', laptopS:'at the side, on mains power', lapCam:'laptop camera', lapCamS:'the laptop below the TV', led:'LED wall', ledS:'bright in any hall',
      camLow:'low · 0.6 m', camMid:'chest height · 1.3 m', camHigh:'above the screen · 2.9 m', travel:'full screen ≈ 1 m of hand travel' },
    inset:'What the camera sees', good2:'Both hands in the frame', goodLit:'Hands clearly visible', badBack:'Fingers not visible', badDark:'Too dark',
    hLow:'The raised hand is {p}% farther — depth drifts', hMid:'Only {p}% apart', hHigh:'The lowered hand is {p}% farther',
    list:['The screen\'s bottom edge at about chest height', 'Camera centred, just below the screen; player 1–2 m away', 'Projector at the wall or above the player — not behind', 'Light on the hands from the front, above — not on the screen', 'No bright windows behind the player', 'Laptop on mains power, sleep and screen saver off'] } }[LANG];

/* the timeline: each scene's length, the view (from → to, looking at), and what shows. A value may be a list: the scene's sub-steps
   (equal parts, cross-faded); lb lists labels, lbSub labels per sub-step, ver a verdict per sub-step */
const SC=[
  { d:8,  from:[5.6,3.5,6.6], to:[4.3,2.8,5.5], at:[0,1.4,1.2], amb:.55, show:{ screen:1, frust:.25 } },
  { d:10, from:[3.9,2.2,4.9], to:[2.9,2.0,4.2], at:[-0.3,1.4,1.0], amb:.55, show:{ screen:1, frust:.35, usb:1 }, lb:['screen','cam','player','speakers','laptop'], glow:1 },
  { d:12, from:[3.6,3.3,3.9], to:[3.2,3.0,3.6], at:[0,0.95,0.9], amb:.55, show:{ screen:1, frust:1, dim:1, usb:1 }, lb:['cam','dist','hands'], inset:{ v:'good2', good:1 }, glow:1 },
  { d:16, sub:3, from:[5.2,1.45,1.1], to:[4.9,1.45,1.05], at:[0,1.45,1.05], amb:.5, show:{ screen:1, lap:0, hands:1, cLow:[1,0,0], rLow:[1,0,0], rMid:[0,1,0], cHigh:[0,0,1], rHigh:[0,0,1] },
    lb:['travel'], lbSub:[['camLow'],['camMid'],['camHigh']], ver:[['hLow',0],['hMid',1],['hHigh',0]] },
  { d:11, from:[-3.4,2.5,6.6], to:[-2.9,2.3,6.0], at:[0,1.5,1.9], amb:.4, show:{ screen:1, front:1, beamF:1, shadow:1 }, lb:['proj','shadow'] },
  { d:11, from:[-2.9,2.2,5.4], to:[-2.6,1.7,3.7], at:[0,1.2,0.4], amb:.4, show:{ screen:1, ust:1, beamU:1, hdmiU:1 }, lb:['ust'] },
  { d:12, sub:2, from:[3.3,2.0,5.3], to:[2.5,1.8,4.5], at:[0,1.6,0.5], amb:1.25, show:{ screen:[1,0], tv:[0,1] }, lbSub:[['faded'],['tv']], day:1 },
  { d:12, from:[4.9,2.9,3.6], to:[4.3,2.6,3.1], at:[0.4,1.7,1.0], amb:.3, show:{ screen:1, lamp:1, cone:1 }, lb:['lamp'], inset:{ v:'goodLit', good:1 }, insetLeft:1, glow:1 },
  { d:11, from:[3.9,2.0,0.9], to:[3.4,1.9,1.4], at:[0,1.4,3.6], amb:.3, show:{ screen:1, win:1, back:1 }, lb:['window'], inset:{ v:'badBack', good:0 } },
  { d:11, sub:2, from:[3.0,1.9,5.0], to:[2.3,1.7,4.2], at:[0,1.5,0.6], amb:.06, show:{ screen:1, lamp:[0,1], cone:[0,1] }, lbSub:[[],['lamp']], inset:{ v:['badDark','goodLit'], good:[0,1] }, insetLeft:1 },
  { d:12, from:[3.1,2.0,3.7], to:[2.5,1.85,3.2], at:[0,1.55,0.6], amb:.5, show:{ tv:1, lap:0, lapC:1, rig:0, frustL:.6, hdmiT:1 }, lb:['tv','lapCam'], inset:{ v:'good2', good:1, eye:'lap' }, glow:1 },
  { d:10, from:[3.9,2.4,4.4], to:[3.1,2.2,3.8], at:[0,1.4,0.7], amb:.45, show:{ screen:1, ust:1, beamU:1, usb:1, hdmiU:1, frust:.5 }, lb:['ust','cam','laptop'], glow:1 },
  { d:10, from:[4.4,2.5,5.6], to:[3.5,2.2,4.7], at:[0,1.7,0.8], amb:.6, show:{ led:1, usb:1, hdmiL:1, frust:.5 }, lb:['led','cam','laptop'], glow:1 },
  { d:14, orbit:[0.55,1.25], at:[0,1.4,1.4], amb:.5, show:{ screen:1, lamp:1, cone:.5, frust:.35, dim:.6, usb:1 }, list:1 } ];
let T0=0; for(const s of SC){ s.t0=T0; T0+=s.d; } const DUR=T0;
const DEF={ lap:1, rig:1 };   // shown unless a scene says otherwise

const cv=document.getElementById('gl');
const R=new THREE.WebGLRenderer({ canvas:cv, antialias:true, preserveDrawingBuffer:true }); R.setSize(1920,1080,false); R.setPixelRatio(1);
R.outputEncoding=THREE.sRGBEncoding; R.toneMapping=THREE.ACESFilmicToneMapping; R.autoClear=false; R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene(); S.background=new THREE.Color(0x0b0a09); S.fog=new THREE.Fog(0x0b0a09, 9, 18);
const cam=new THREE.PerspectiveCamera(38, 1920/1080, 0.05, 60);
const std=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({ color:c, roughness:r, metalness:m });
const fade=m=>m;   // SPACE-25: transparency only while an object fades (setOp), never at full strength
const fadeAll=g=>g;
/* room */
const floor=new THREE.Mesh(new THREE.PlaneGeometry(10,9), std(0x2a2622,.95)); floor.rotation.x=-Math.PI/2; floor.position.set(0,0,3.5); floor.receiveShadow=true; S.add(floor);
const wall=new THREE.Mesh(new THREE.PlaneGeometry(10,3.4), std(0x1d1b19,.95)); wall.position.set(0,1.7,0); wall.receiveShadow=true; S.add(wall);
const backWall=new THREE.Mesh(new THREE.PlaneGeometry(10,3.4), std(0x24211e,.95)); backWall.rotation.y=Math.PI; backWall.position.set(0,1.7,5.6); S.add(backWall);
const winMat=fade(new THREE.MeshBasicMaterial({ color:0xfff4e0, toneMapped:false })); const win=new THREE.Mesh(new THREE.PlaneGeometry(3.4,2.3), winMat); win.rotation.y=Math.PI; win.position.set(0,1.75,5.59); S.add(win);
const winFrame=new THREE.Mesh(new THREE.PlaneGeometry(3.55,2.45), std(0x3a352f)); winFrame.rotation.y=Math.PI; winFrame.position.set(0,1.75,5.595); S.add(winFrame);
/* the screens: a projection on the wall (its bottom edge at chest height), a TV, an LED wall — all showing the stand */
const SW=2.6, SH=1.4625, SCY=2.06, TVY=1.9, LEDY=2.3;   // projection: bottom 1.33 m, top 2.79 m; TV: 1.36–2.44 m; LED wall: 1.28–3.32 m
const tex=new THREE.TextureLoader().load('/tools/.site-src/space-wall-'+LANG+'-raw.png', ()=>{ texReady=true; }); tex.encoding=THREE.sRGBEncoding; let texReady=false;
const scrMat=fade(new THREE.MeshBasicMaterial({ map:tex, toneMapped:false })); const scr=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH), scrMat); scr.position.set(0,SCY,0.012); S.add(scr);
const washMat=new THREE.MeshBasicMaterial({ color:0xd8d2c8, toneMapped:false, opacity:0, transparent:true, depthWrite:false }); const wash=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH), washMat); wash.position.set(0,SCY,0.03); S.add(wash);
const tv=new THREE.Group(); const tvBody=new THREE.Mesh(new THREE.BoxGeometry(1.86,1.08,0.07), fade(std(0x050505,.4,.3))); tv.add(tvBody);
const tvMat=fade(new THREE.MeshBasicMaterial({ map:tex, toneMapped:false })); const tvScr=new THREE.Mesh(new THREE.PlaneGeometry(1.78,1.0), tvMat); tvScr.position.z=0.037; tv.add(tvScr); tv.position.set(0,TVY,0.1); S.add(tv);
const led=new THREE.Group(); { const fr=new THREE.Mesh(new THREE.BoxGeometry(3.7,2.1,0.1), fade(std(0x0a0a0a,.5,.2))); led.add(fr);
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(3.6,2.025), fade(new THREE.MeshBasicMaterial({ map:tex, toneMapped:false }))); sc.position.z=0.052; led.add(sc);
  for(const x of [-1.5,1.5]){ const f=new THREE.Mesh(new THREE.BoxGeometry(0.08,LEDY-1.05,0.08), fade(std(0x2b2b2b))); f.position.set(x,-(LEDY-1.05)/2-1.05,0.1); led.add(f); } }
led.position.set(0,LEDY,0.08); S.add(led);
const speakers=[-1.75,1.75].map(x=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.36,0.22), std(0x111111,.6)); m.position.set(x,0.78,0.25); S.add(m);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.6,8), std(0x333333)); st.position.set(x,0.3,0.25); S.add(st); return m; });
/* the webcam on a tripod just below the picture, at chest height, looking at the player */
const CAMP=V(0,1.3,0.32), LOOK=V(0,1.45,1.9);
function webcamAt(p, look){ const g=new THREE.Group(); const wb=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.045,0.05), std(0x101010,.4)); g.add(wb);
  const lens=new THREE.Mesh(new THREE.CircleGeometry(0.014,20), new THREE.MeshBasicMaterial({ color:0x4b7bff })); lens.position.z=0.026; g.add(lens);
  g.position.copy(p); g.lookAt(look); return g; }   // a non-camera object points its +z (the lens) at the target
const rig=new THREE.Group(); rig.add(webcamAt(CAMP, LOOK));
for(const a of [0,2.1,4.2]){ const L=CAMP.y+0.02, l=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,L,6), std(0x2b2b2b)); l.position.set(Math.sin(a)*0.06, L/2, CAMP.z+Math.cos(a)*0.06);
  l.lookAt(CAMP.x, CAMP.y, CAMP.z); l.rotateX(Math.PI/2); rig.add(l); }
fadeAll(rig); S.add(rig);
const eye=new THREE.PerspectiveCamera(40, 16/9, 0.05, 30); eye.position.copy(CAMP); eye.lookAt(LOOK); eye.updateMatrixWorld();
/* a camera's field of view: a translucent pyramid to D m */
function frustOf(e, vfov, D){ const g0=new THREE.Group(), hv=Math.tan(THREE.MathUtils.degToRad(vfov/2))*D, hh=hv*16/9, o=e.position, c=[[-hh,-hv],[hh,-hv],[hh,hv],[-hh,hv]].map(([x,y])=>V(x,y,-D).applyMatrix4(e.matrixWorld));
  const pos=[]; for(let i=0;i<4;i++){ const a=c[i], b=c[(i+1)%4]; pos.push(o.x,o.y,o.z, a.x,a.y,a.z, b.x,b.y,b.z); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g0.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:0xffc978, transparent:true, opacity:.08, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending })));
  const lp=[]; for(const a of c) lp.push(o.x,o.y,o.z, a.x,a.y,a.z); for(let i=0;i<4;i++){ const a=c[i], b=c[(i+1)%4]; lp.push(a.x,a.y,a.z,b.x,b.y,b.z); }
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp,3)); g0.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color:0xffc978, transparent:true, opacity:.7 })));
  S.add(g0); return g0; }
const frust=frustOf(eye, 40, 3.2);
/* the laptop: a box and a tilted lid with a lit screen; the side one faces the operator, the centred one (layout 1) faces the player */
function laptop(){ const g=new THREE.Group(); const base=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.02,0.24), std(0x2a2b2e,.5,.3)); base.position.y=0.01; g.add(base);
  const lid=new THREE.Group(); lid.position.set(0,0.02,-0.12); lid.rotation.x=-0.26; g.add(lid);
  const lb=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.23,0.012), std(0x2a2b2e,.5,.3)); lb.position.y=0.115; lid.add(lb);
  const ls=new THREE.Mesh(new THREE.PlaneGeometry(0.31,0.19), new THREE.MeshBasicMaterial({ color:0x24324a, toneMapped:false })); ls.position.set(0,0.112,0.0065); lid.add(ls);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(0.006,12), new THREE.MeshBasicMaterial({ color:0x4b7bff })); dot.position.set(0,0.218,0.0066); lid.add(dot);
  g.userData.dot=dot; return g; }
function table(w,h,d){ const g=new THREE.Group(); const top=new THREE.Mesh(new THREE.BoxGeometry(w,0.03,d), std(0x3a332c,.8)); top.position.y=h-0.015; g.add(top);
  for(const [x,z] of [[-w/2+0.03,-d/2+0.03],[w/2-0.03,-d/2+0.03],[-w/2+0.03,d/2-0.03],[w/2-0.03,d/2-0.03]]){ const l=new THREE.Mesh(new THREE.BoxGeometry(0.03,h-0.03,0.03), std(0x3a332c,.8)); l.position.set(x,(h-0.03)/2,z); g.add(l); }
  return g; }
const LAP=V(1.15,0.9,0.55);   // the side table's top
const lapSide=new THREE.Group(); { const t=table(0.5,LAP.y,0.4); lapSide.add(t); const l=laptop(); l.position.set(0,LAP.y,0); l.rotation.y=0.5; lapSide.add(l); }
lapSide.position.set(LAP.x,0,LAP.z); fadeAll(lapSide); S.add(lapSide);
const LCY=1.07;   // layout 1: the stand's top; the lid's camera ≈ 1.29 m, just below the TV
let lapDot; const lapCtr=new THREE.Group(); { const t=table(0.42,LCY,0.32); lapCtr.add(t); const l=laptop(); l.position.set(0,LCY,0.02); lapCtr.add(l); lapDot=l.userData.dot; }
lapCtr.position.set(0,0,0.3); fadeAll(lapCtr); S.add(lapCtr); lapCtr.updateMatrixWorld(true);
const LCAM=lapDot.getWorldPosition(V(0,0,0)).add(V(0,0,0.01));   // the lid's camera, facing the player
const eyeL=new THREE.PerspectiveCamera(44, 16/9, 0.05, 30); eyeL.position.copy(LCAM); eyeL.lookAt(LOOK); eyeL.updateMatrixWorld();
const frustL=frustOf(eyeL, 44, 3.0);
/* cables along the floor: USB to the webcam, HDMI to the short-throw, the TV, the LED wall */
function cable(pts, c=0x8d857a){ const P=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)), false, 'centripetal').getPoints(300).map(p=>{ p.y=Math.max(p.y, 0.011); return p; });
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 400, 0.0075, 8, false), std(c,.7)); m.castShadow=true; S.add(m); return m; }
const LX=LAP.x, LZ=LAP.z, Y=LAP.y+0.012, F0=0.011;   // the cables leave the laptop over the table's inner edge, drop to the floor and run along it
const down=(z)=>[[LX-0.1,Y,z],[LX-0.24,Y-0.002,z],[LX-0.285,Y-0.04,z],[LX-0.3,0.45,z+0.02],[LX-0.32,0.08,z+0.04],[LX-0.36,F0,z+0.08]];
const usb=cable([...down(LZ-0.02),[0.5,F0,0.52],[0.12,F0,0.4],[0.015,F0,0.345],[0.01,0.06,0.335],[0.008,0.7,0.333],[0.006,CAMP.y-0.035,0.333]]);
const hdmiU=cable([...down(LZ+0.04),[0.56,F0,0.6],[0.4,F0,0.5],[0.375,0.05,0.47],[0.37,0.3,0.45],[0.33,0.39,0.43],[0.26,0.41,0.42]], 0x6f6a63);
const hdmiL=cable([...down(LZ+0.04),[1.0,F0,0.45],[1.45,F0,0.24],[1.5,0.05,0.215],[1.5,0.7,0.21],[1.5,1.22,0.21]], 0x6f6a63);
const hdmiT=cable([[0.1,LCY+0.011,0.215],[0.14,LCY+0.01,0.18],[0.15,LCY+0.06,0.15],[0.15,LCY+0.25,0.11],[0.15,TVY-0.42,0.09]], 0x6f6a63);
/* the player: simple solids facing the screen (−z) — shoes on the floor, tapered limbs, both hands raised with open palms toward the camera */
const player=new THREE.Group(), body=[]; const skin=std(0xb39a80,.75), cloth=std(0x4a5263,.9), pants=std(0x2c2e36,.9), shoe=std(0x1a1a1c,.6), hair=std(0x2a221c,.9);
const handMat=skin.clone(); const HMATS=[handMat];
function part(me){ player.add(me); body.push(me); return me; }
function limb(a,b,r1,r2,m,joint=true){ const d=b.clone().sub(a), L=d.length(), me=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,L,14), m); me.position.copy(a.clone().add(b).multiplyScalar(.5));
  me.quaternion.setFromUnitVectors(V(0,1,0), d.normalize()); part(me); if(joint){ const j=new THREE.Mesh(new THREE.SphereGeometry(r2,14,10), m); j.position.copy(b); part(j); } return me; }
for(const x of [-0.1,0.1]){ const sh=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.07,0.26), shoe); sh.position.set(x,0.035,-0.045); part(sh);
  limb(V(x,0.07,0),V(x*1.02,0.5,-0.01),0.047,0.056,pants); limb(V(x*1.02,0.5,-0.01),V(x*0.95,0.93,0),0.058,0.078,pants); }
{ const hip=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.165,0.18,18), pants); hip.position.set(0,0.95,0); part(hip);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(0.195,0.165,0.5,18), cloth); t.position.set(0,1.27,0); part(t);
  const top=new THREE.Mesh(new THREE.SphereGeometry(0.195,18,10,0,Math.PI*2,0,Math.PI/2), cloth); top.scale.set(1,0.35,0.8); top.position.set(0,1.52,0); part(top);
  for(const x of [-0.2,0.2]){ const s0=new THREE.Mesh(new THREE.SphereGeometry(0.062,14,10), cloth); s0.position.set(x,1.45,0); part(s0); }
  const n=new THREE.Mesh(new THREE.CylinderGeometry(0.048,0.052,0.12,12), skin); n.position.set(0,1.58,0); part(n);
  const h=new THREE.Mesh(new THREE.SphereGeometry(0.105,22,16), skin); h.scale.set(0.95,1.12,1); h.position.set(0,1.73,0); part(h);
  const hr=new THREE.Mesh(new THREE.SphereGeometry(0.11,22,12,0,Math.PI*2,0,Math.PI*0.55), hair); hr.scale.set(0.97,1.1,1.03); hr.position.set(0,1.745,0.008); hr.rotation.x=0.25; part(hr); }
/* an arm and an open hand: shoulder → elbow (down, out, forward) → wrist (up, in front of the shoulder); the palm faces the camera, fingers up */
function hand(w, side){ const palm=new THREE.Mesh(new THREE.BoxGeometry(0.082,0.092,0.026), handMat); palm.position.set(w.x, w.y+0.05, w.z-0.005); palm.rotation.z=-side*0.12; part(palm);
  const top=w.y+0.096, F=[[-0.03,0.068],[-0.01,0.079],[0.01,0.075],[0.029,0.06]];
  F.forEach(([dx,len],k)=>{ const x=w.x+dx, a=V(x,top,w.z-0.005), spread=(k-1.5)*0.07, b=a.clone().add(V(Math.sin(spread)*len, Math.cos(spread)*len, -0.004));
    limb(a,b,0.0115,0.0095,handMat); const tip=new THREE.Mesh(new THREE.SphereGeometry(0.0115,10,8), handMat); tip.position.copy(a); part(tip); });
  const ta=V(w.x+side*0.038, w.y+0.03, w.z-0.008), tb=ta.clone().add(V(side*0.05, 0.035, -0.012)); limb(ta,tb,0.013,0.011,handMat); }
for(const side of [-1,1]){ const sh=V(0.2*side,1.44,0), el=V(0.33*side,1.2,-0.15), wr=V(0.28*side,1.47,-0.34);
  limb(sh,el,0.047,0.042,cloth); limb(el,wr,0.04,0.031,skin); hand(wr, side); }
player.position.set(0,0,1.9); S.add(player); player.updateMatrixWorld(true); for(const b of body) b.castShadow=true;
/* the camera's height (scene 4): the hand at the bottom and at the top of the screen's travel, three camera places, the rays to both */
const H1=V(0,1.0,1.55), H2=V(0,2.0,1.55), CLOW=V(0,0.6,0.32), CHIGH=V(0,SCY+SH/2+0.08,0.14);
const glowM=()=>new THREE.MeshBasicMaterial({ color:0xffc978, transparent:true, toneMapped:false });
const handsM=new THREE.Group(); for(const h of [H1,H2]){ const m=new THREE.Mesh(new THREE.SphereGeometry(0.06,16,12), glowM()); m.position.copy(h); m.scale.set(1,1.3,0.6); handsM.add(m); }
{ const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([H1.x,H1.y+0.09,H1.z, H2.x,H2.y-0.09,H2.z],3)); handsM.add(new THREE.LineSegments(g, new THREE.LineDashedMaterial({ color:0xffc978, transparent:true, dashSize:0.05, gapSize:0.04 }))); handsM.children[2].computeLineDistances(); }
S.add(handsM);
const cLow=fadeAll(webcamAt(CLOW, V(0,1.5,1.55))); S.add(cLow); const cHigh=fadeAll(webcamAt(CHIGH, V(0,1.5,1.55))); S.add(cHigh);
function rays(c){ const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([c.x,c.y,c.z,H1.x,H1.y,H1.z, c.x,c.y,c.z,H2.x,H2.y,H2.z],3));
  const m=new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color:0xffe3b8, transparent:true, opacity:.95 })); S.add(m); return m; }
const rLow=rays(CLOW), rMid=rays(CAMP), rHigh=rays(CHIGH);
const pct=c=>{ const a=c.distanceTo(H1), b=c.distanceTo(H2); return Math.round((Math.max(a,b)/Math.min(a,b)-1)*100); };
const PCT={ hLow:pct(CLOW), hMid:pct(CAMP), hHigh:pct(CHIGH) };
/* the projectors: one on a table behind the player, one short-throw at the wall's foot */
const front=new THREE.Group(); { const b=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.12,0.28), fade(std(0xdedede,.5))); front.add(b);
  const tb=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.05,0.6), fade(std(0x3a332c,.8))); tb.position.y=-0.085; front.add(tb);   // a table behind the player (a ceiling mount would shine over the head)
  for(const [x,z] of [[-0.35,-0.25],[0.35,-0.25],[-0.35,0.25],[0.35,0.25]]){ const lg=new THREE.Mesh(new THREE.BoxGeometry(0.04,1.14,0.04), fade(std(0x3a332c,.8))); lg.position.set(x,-0.68,z); front.add(lg); }
  const l=new THREE.Mesh(new THREE.CircleGeometry(0.035,16), fade(new THREE.MeshBasicMaterial({ color:0xfff6dd }))); l.position.z=-0.142; l.rotation.y=Math.PI; front.add(l); } front.position.set(0,1.31,4.3); S.add(front);
const FL=V(0,1.31,4.16);
const ust=new THREE.Group(); { const b=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.13,0.36), fade(std(0xe8e8e8,.5))); ust.add(b); const tb=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.26,0.45), fade(std(0x3a332c,.8))); tb.position.y=-0.2; ust.add(tb); } ust.position.set(0,0.4,0.42); S.add(ust);
const UL=V(0,0.47,0.3);
function beam(from){ const c=[[-SW/2,SCY-SH/2],[SW/2,SCY-SH/2],[SW/2,SCY+SH/2],[-SW/2,SCY+SH/2]].map(([x,y])=>V(x,y,0.02)); const pos=[];
  for(let i=0;i<4;i++){ const a=c[i], b=c[(i+1)%4]; pos.push(from.x,from.y,from.z, a.x,a.y,a.z, b.x,b.y,b.z); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  const m=new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:0xfff1d6, transparent:true, opacity:.07, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending })); S.add(m); return m; }
const beamF=beam(FL), beamU=beam(UL);
/* the shadow the front projector throws: the player's solids flattened onto the wall from the lens (a planar shadow) */
const shadow=new THREE.Group(); { const P=[0,0,1,-0.02], L=[FL.x,FL.y,FL.z,1], d=P[0]*L[0]+P[1]*L[1]+P[2]*L[2]+P[3]*L[3], M=new THREE.Matrix4(), e=[];
  for(let r=0;r<4;r++) for(let c=0;c<4;c++) e.push((r===c ? d : 0) - L[r]*P[c]); M.set(...e);
  const sm=new THREE.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:.85, depthWrite:false });
  for(const b of body){ const m=new THREE.Mesh(b.geometry, sm); m.matrixAutoUpdate=false; m.frustumCulled=false; m.matrix.copy(M).multiply(b.matrixWorld); m.matrixWorldNeedsUpdate=true; m.renderOrder=5; /* after the screen: it writes no depth */ shadow.add(m); } } S.add(shadow);
/* the soft lamp above and beside the picture, aimed at the player's hands; its light as a faint cone */
const LP=V(1.85,2.9,0.45), LT=V(0,1.45,1.65);
const lampG=new THREE.Group(); { const hd=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.16,0.2,20,1,true), fade(std(0x2a2a2a,.6))); hd.material.side=THREE.DoubleSide; lampG.add(hd);
  const df=new THREE.Mesh(new THREE.CircleGeometry(0.155,20), fade(new THREE.MeshBasicMaterial({ color:0xfff0d0 }))); df.rotation.x=Math.PI/2; df.position.y=-0.1; lampG.add(df); }
lampG.position.copy(LP); lampG.quaternion.setFromUnitVectors(V(0,-1,0), LT.clone().sub(LP).normalize()); S.add(lampG);
const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.4,6), fade(std(0x2a2a2a))); arm.position.set(LP.x+0.05,LP.y+0.2,0.28); arm.rotation.x=0.6; S.add(arm);
const cone=(()=>{ const L=LT.distanceTo(LP)+0.35, g=new THREE.ConeGeometry(0.75,L,40,1,true); g.translate(0,-L/2,0);
  const m=new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:0xffe2b0, transparent:true, opacity:.06, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending }));
  m.position.copy(LP); m.quaternion.setFromUnitVectors(V(0,-1,0), LT.clone().sub(LP).normalize()); S.add(m); return m; })();
/* lights */
const hemi=new THREE.HemisphereLight(0xfff2e0, 0x2a2420, .5); S.add(hemi);
const key=new THREE.DirectionalLight(0xfff0dc, 0); key.position.set(2.2,4.6,3.6); key.target.position.set(0,0.6,1.2); key.castShadow=true; key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera, { left:-3, right:3, top:3, bottom:-3, near:1, far:12 }); key.shadow.bias=-0.0004; key.shadow.radius=4; S.add(key); S.add(key.target);
const spot=new THREE.SpotLight(0xffe7c4, 0, 7.5, 0.55, 0.9, 1.2); spot.position.copy(LP); spot.target.position.copy(LT); S.add(spot); S.add(spot.target);
const backL=new THREE.SpotLight(0xfff4e0, 0, 9, 0.8, 1, 1); backL.position.set(0,1.6,5.5); backL.target.position.set(0,1.3,1.0); S.add(backL); S.add(backL.target);
const scrGlow=new THREE.PointLight(0x9fe08a, 0, 4.5, 1.6); scrGlow.position.set(0,1.8,0.7); S.add(scrGlow);
const handGlow=new THREE.PointLight(0xffc978, 0, 1.2, 2); S.add(handGlow);
/* dimension line on the floor, camera → player */
const dim=(()=>{ const g=new THREE.BufferGeometry(); const a=V(0.55,0.012,CAMP.z), b=V(0.55,0.012,1.9);
  g.setAttribute('position', new THREE.Float32BufferAttribute([a.x,a.y,a.z,b.x,b.y,b.z, a.x-0.08,a.y,a.z,a.x+0.08,a.y,a.z, b.x-0.08,b.y,b.z,b.x+0.08,b.y,b.z],3));
  const m=new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color:0xffc978, transparent:true })); S.add(m); return m; })();

/* labels: html chips over 3D points */
const LBD={ screen:[V(0,SCY+SH/2+0.12,0.05),'screen'], cam:[V(0,CAMP.y-0.06,0.32),'cam','camS',' below'], player:[V(0,1.86,1.9),'player'], speakers:[V(1.75,1.12,0.25),'speakers'],
  dist:[V(0.55,0.3,1.1),'dist'], hands:[V(0.3,1.72,1.56),'hands'], proj:[V(0,1.6,4.3),'proj'], shadow:[V(0.45,SCY+0.3,0.05),'shadow','',' bad'],
  ust:[V(0,0.66,0.42),'ust','ustS',' good'], faded:[V(-1.0,SCY+0.5,0.05),'faded','',' bad'], tv:[V(0,TVY+0.66,0.12),'tv','tvS',' good'],
  lamp:[V(LP.x,LP.y-0.22,LP.z),'lamp','lampS',' below'], window:[V(0,2.55,5.55),'window','',' bad'],
  laptop:[V(LAP.x,LAP.y+0.36,LAP.z),'laptop','laptopS'], lapCam:[V(0,LCY-0.12,0.35),'lapCam','lapCamS',' below'], led:[V(0,LEDY+1.15,0.12),'led','ledS',' good'],
  camLow:[V(0,CLOW.y+0.08,CLOW.z),'camLow'], camMid:[V(0,CAMP.y-0.06,CAMP.z),'camMid','',' below'], camHigh:[V(0,CHIGH.y+0.08,CHIGH.z),'camHigh'], travel:[V(0,H2.y+0.12,H2.z),'travel'] };
const LBL={}; const host=document.getElementById('labels');
for(const [k,[p,t,s,c]] of Object.entries(LBD)){ const e=document.createElement('div'); e.className='lb'+(c||''); e.innerHTML=TX.lb[t]+(s ? '<small>'+TX.lb[s]+'</small>' : ''); e.style.opacity='0'; host.appendChild(e); LBL[k]={ e, p }; }
const $=id=>document.getElementById(id);
$('insetB').textContent=TX.inset;
$('list').innerHTML=TX.list.map((s,i)=>'<div><span>'+(i+1)+'</span>'+s+'</div>').join('');

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const lerp=(a,b,t)=>a+(b-a)*t, lv=(a,b,t)=>V(lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t));
function sceneAt(t){ let i=0; while(i<SC.length-1 && t>=SC[i].t0+SC[i].d) i++; return i; }
function poseOf(i,u){ const s=SC[i]; if(s.orbit){ const a=lerp(s.orbit[0],s.orbit[1],u); return { p:V(Math.sin(a)*5.8, 3.0, 1.4+Math.cos(a)*5.8), at:V(...s.at) }; }
  return { p:lv(s.from,s.to,u), at:V(...s.at) }; }
/* the weight of sub-step j of scene s at local time lt (cross-faded at the borders) */
function subW(s, lt, j){ const n=s.sub||1, D=s.d/n, a= j===0 ? 1 : sm(j*D-0.35, j*D+0.35, lt), b= j===n-1 ? 1 : 1-sm((j+1)*D-0.35, (j+1)*D+0.35, lt); return a*b; }
const subNow=(s, lt)=>Math.min((s.sub||1)-1, Math.floor(lt/(s.d/(s.sub||1))));
/* how strongly an item shows in scene i at local time */
function val(i, k, lt){ const s=SC[i], v= s.show[k]!=null ? s.show[k] : DEF[k]; if(v==null) return 0; if(typeof v==='number') return v;
  return v.reduce((a,x,j)=>a+x*subW(s,lt,j), 0); }
function mixed(i, k, lt){ const cur=val(i,k,lt); if(i===0) return cur; const p=SC[i-1], prev=val(i-1,k,p.d); return lerp(prev,cur,sm(0,0.9,lt)); }
const setOp=(o,a)=>{ o.visible=a>0.003; o.traverse(x=>{ const m=x.material; if(!m) return; const u=m.userData; if(u.op==null){ u.op=m.opacity; u.tr=m.transparent; }
  m.opacity=u.op*a; const tr=u.tr || a<0.995; if(m.transparent!==tr){ m.transparent=tr; m.needsUpdate=true; } }); };   // the base opacity and transparency kept on the material (shadow solids share one)
const pick=(x, j)=>Array.isArray(x) ? x[j] : x;

function renderAt(t){
  const i=sceneAt(t), s=SC[i], lt=t-s.t0, u=lt/s.d, j=subNow(s,lt);
  /* the view: the scene's own slow move; the first second blends from the last scene's end */
  let P=poseOf(i,u); if(i>0 && lt<1.2){ const q=poseOf(i-1,1), k=sm(0,1.2,lt); P={ p:q.p.clone().lerp(P.p,k), at:q.at.clone().lerp(P.at,k) }; }
  cam.position.copy(P.p); cam.lookAt(P.at); cam.updateMatrixWorld();
  const amb=i>0 ? lerp(SC[i-1].amb, s.amb, sm(0,1,lt)) : s.amb; hemi.intensity=amb*0.62; key.intensity=amb*0.75;
  const scrA=mixed(i,'screen',lt), tvA=mixed(i,'tv',lt), ledA=mixed(i,'led',lt), day=i>0 ? lerp(SC[i-1].day||0, s.day||0, sm(0,1,lt)) : 0;
  setOp(scr, scrA); washMat.opacity=scrA*Math.min(.62, Math.max(0, amb-0.6)*1.0); wash.visible=washMat.opacity>0.003; setOp(tv, tvA); setOp(led, ledA);
  setOp(frust, mixed(i,'frust',lt)); setOp(frustL, mixed(i,'frustL',lt)); setOp(dim, mixed(i,'dim',lt)); setOp(rig, mixed(i,'rig',lt));
  setOp(lapSide, mixed(i,'lap',lt)); setOp(lapCtr, mixed(i,'lapC',lt));
  setOp(usb, mixed(i,'usb',lt)); setOp(hdmiU, mixed(i,'hdmiU',lt)); setOp(hdmiL, mixed(i,'hdmiL',lt)); setOp(hdmiT, mixed(i,'hdmiT',lt));
  setOp(handsM, mixed(i,'hands',lt)); setOp(cLow, mixed(i,'cLow',lt)); setOp(cHigh, mixed(i,'cHigh',lt));
  setOp(rLow, mixed(i,'rLow',lt)); setOp(rMid, mixed(i,'rMid',lt)); setOp(rHigh, mixed(i,'rHigh',lt));
  setOp(front, mixed(i,'front',lt)); setOp(beamF, mixed(i,'beamF',lt)); setOp(shadow, mixed(i,'shadow',lt));
  setOp(ust, mixed(i,'ust',lt)); setOp(beamU, mixed(i,'beamU',lt));
  const lampA=mixed(i,'lamp',lt), winA=mixed(i,'win',lt); setOp(lampG, Math.max(lampA,0.0)); setOp(arm, lampA); setOp(cone, mixed(i,'cone',lt));
  spot.intensity=lampA*2.8; winMat.color.setScalar(lerp(0.16, 0.86, Math.max(winA, day*0.7))); backL.intensity=winA*3.2+day*0.8;
  scrGlow.intensity=(scrA*0.9+tvA*0.7+ledA*1.0)*(1.2-Math.min(1,amb));
  /* the hands answer: a soft pulse while the screen plays */
  const g=(s.glow ? 1 : 0)*(0.5+0.5*Math.sin(t*5.2)); for(const m of HMATS){ m.emissive.setHex(0xffb860); m.emissiveIntensity=g*0.5; }
  handGlow.position.set(0,1.6,1.45); handGlow.intensity=g*0.6;
  R.toneMappingExposure=1.0; R.setViewport(0,0,1920,1080); R.setScissorTest(false); R.clear(); R.render(S,cam);
  /* the inset: the same room from the webcam or the laptop's camera (auto exposure darkens the player against a bright window) */
  const ins=s.inset, insEl=$('inset'), vEl=$('verdict');
  const left=!!s.insetLeft; insEl.style.left=left ? '80px' : ''; insEl.style.right=left ? 'auto' : '70px'; insEl.style.top=left ? '150px' : '70px';
  vEl.style.left=left ? '80px' : ''; vEl.style.right=left ? 'auto' : '70px'; vEl.style.top=left ? '490px' : (ins ? '410px' : '90px');
  const fadeIO=sm(0.3,1.0,lt)*(1-sm(s.d-0.5,s.d,lt));
  if(ins){ const x=left ? 80 : 1920-70-576, y=left ? 1080-150-324 : 1080-70-324; R.setViewport(x,y,576,324); R.setScissor(x,y,576,324); R.setScissorTest(true);
    const hide=[frust, frustL, dim, cone], was=hide.map(o=>o.visible); for(const o of hide) o.visible=false;
    R.toneMappingExposure= winA>0.05 ? lerp(1, 0.28, winA) : 1.0; R.clear(); R.render(S, ins.eye==='lap' ? eyeL : eye); hide.forEach((o,k)=>{ o.visible=was[k]; }); R.setScissorTest(false);
    insEl.hidden=false; const vk=pick(ins.v,j), good=!!pick(ins.good,j);
    vEl.hidden=false; vEl.className='verdict '+(good ? 'good' : 'bad'); vEl.textContent=(good ? '✓ ' : '✕ ')+TX[vk];
    insEl.style.opacity=String(fadeIO); vEl.style.opacity=String(fadeIO*(Array.isArray(ins.v) ? subW(s,lt,j) : 1)); }
  else if(s.ver){ insEl.hidden=true; const [vk,good]=s.ver[j];
    vEl.hidden=false; vEl.className='verdict '+(good ? 'good' : 'bad'); vEl.textContent=(good ? '✓ ' : '✕ ')+TX[vk].replace('{p}', PCT[vk]); vEl.style.opacity=String(fadeIO*subW(s,lt,j)); }
  else{ insEl.hidden=true; vEl.hidden=true; }
  /* words */
  const [k,h,pp]=TX.scenes[i], ca=sm(0.15,0.8,lt)*(1-sm(s.d-0.45,s.d,lt)); $('capK').textContent=k; $('capH').textContent=h; $('capP').textContent=pp; $('cap').style.opacity=String(ca);
  const L=$('list'); L.hidden=!s.list; if(s.list) L.style.opacity=String(sm(0.8,1.8,lt));
  /* labels: the scene's own, and those of its sub-steps */
  for(const [key,o] of Object.entries(LBL)){ const io=sm(0.6,1.3,lt)*(1-sm(s.d-0.45,s.d,lt)); let a=(s.lb||[]).includes(key) ? io : 0;
    if(s.lbSub) s.lbSub.forEach((ks,jj)=>{ if(ks.includes(key)) a=Math.max(a, io*subW(s,lt,jj)); });
    const q=o.p.clone().project(cam); const vis=a>0.01 && q.z<1; o.e.style.opacity=vis ? String(a) : '0';
    if(vis){ o.e.style.left=((q.x+1)/2*1920).toFixed(1)+'px'; o.e.style.top=((1-q.y)/2*1080-10).toFixed(1)+'px'; } }
}
for(const o of [rig, lapSide, lapCtr, front, ust, tv, led, cLow, cHigh, ...speakers]) o.traverse(x=>{ if(x.isMesh) x.castShadow=true; });
window.SETUP={ dur:DUR, fps:30, renderAt, ready:()=>texReady && document.fonts.status==='loaded', scenes:SC.map(s=>({ t0:s.t0, d:s.d, sub:s.sub||1 })), pct:PCT };
document.fonts.load('750 64px "Space Inter"'); document.fonts.load('450 30px "Space Inter"');
if(!Q.has('still')){ const t0=performance.now(); const loop=()=>{ renderAt(((performance.now()-t0)/1000)%DUR); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
