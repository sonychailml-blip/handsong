/* SITE-10 — the guide to Handsong (play.handsong.app), English and Russian: everything the app does, in its own menu words (apps/light/texts.js,
   timbres.js, the modes' names). Pictures: real screenshots of Light (tools/site-guide-shots.mjs → apps/site/img/guide/<lang>-<shot>.*).
   The founder (2026-11-29): no advice on which camera or computer to buy — only the light. tools/site-pages.mjs renders it at /guide/ and /ru/guide/.
   A section: id (the anchor), h, p (paragraphs), li (a list: a string, or [bold, rest]), shot (a picture's name) + cap (its caption). */
export const GUIDE={
en:{ title:'How to play Handsong — the guide', desc:'Everything Handsong can do, step by step: playing notes, the two note fields, volume and reverb, held notes, the theremin, the effects hand, keys, scales, sounds, the hand setup and clips.',
  label:'Guide', h1:['How to play ', 'Handsong'], lead:'Everything Handsong can do, step by step — from the first note to held chords, the theremin, effects, scales, sounds and your own clips.',
  go:'Play', tocH:'Contents', guideLink:'Guide',
  sections:[
    { id:'what', h:'What Handsong is', p:[
      'Handsong is a musical instrument you play with your hands in the air, in front of the camera of your laptop or phone. The camera sees your hands; when a finger touches your thumb, a note sounds, and the height of your hand chooses which note.',
      'It opens in the browser — Chrome or Safari — at play.handsong.app. Nothing to install and nothing to pay. The picture from the camera is processed only on your device and never leaves it. Once opened, Handsong also works without the internet.'] },
    { id:'light', h:'Light', p:[
      'The one thing that matters most is light: the camera must see your fingers clearly.'],
      li:[ ['Light on your hands.', 'Let a lamp or a window light you from the front or from the side.'],
        ['No bright light behind you.', 'A window or a lamp behind your back turns the hands into dark silhouettes, and the fingers get lost.'],
        ['Not too dark.', 'In a dim room the camera blurs quick movements and notes come late or get missed.'],
        ['A plain background helps.', 'Hands stand out better against a plain wall than against a busy pattern.'] ] },
    { id:'start', h:'The first start', p:[
      'Open play.handsong.app, choose your language with the globe if you need to, and press «Play». The browser asks for the camera — allow it. Sound starts with that tap: browsers never play sound before you touch the page.',
      'At the first start a short lesson plays right over the live picture: a soft light hand shows each movement once — raise the hand, touch a finger to the thumb, try the other fingers, move up and down — and then the hint stays on your own fingers until you have done it. «More» goes on to the volume, the reverb, the effects hand and the buttons; «Skip» ends it at any moment, and «How to play» on the start card runs it again. Keep your whole hand in the picture, about an arm\'s length from the camera. After about a minute of playing, Handsong offers the hand setup (see «Hand setup» below). Everything you choose is kept on this device for the next time.'],
      shot:'start', cap:'The start card: «Play», «How to play», the language and «Write to us».' },
    { id:'play', h:'Playing notes', p:[
      'The screen is divided into horizontal bands of notes, the lowest at the bottom. The note names are at the left edge; the number at the right edge of a band is its octave (C4 is middle C).',
      'Raise or lower your hand to choose a band, then touch a finger to your thumb: the index finger plays the band\'s lowest note, then the middle, the ring and the little finger, one note each. Several fingers at once play a chord. Every finger that sounds lights up.',
      'At the start the right hand plays and the left hand is the effects hand; you can change both (see «What each hand does»).'],
      shot:'play', cap:'Four notes in a band (here the minor pentatonic: A C D and a dash): the middle finger touches the thumb and plays the band\'s second note, C.' },
    { id:'field', h:'Two note fields', p:[
      'In «Hands» → «Field» you choose how the notes are laid out:'],
      li:[ ['4 notes in a band', '(the start): each band holds four neighbouring notes of the scale, one per finger. Good for melodies that move step by step. A pentatonic has five notes, so some bands hold three, and the finger left free shows a dash.'],
        ['1 note in a band:', 'each band is one note of the scale, and the finger chooses the octave — the index finger the lowest, each next finger an octave higher. Two fingers together play a note and its octave.'] ],
      shot:'rows', cap:'One note in a band: the rows are the notes of the scale; the fingers are four octaves of the same note.' },
    { id:'volume', h:'Volume and reverb', p:[
      'Move the hand that plays to the left or right and the sound gets quieter or louder. One playing hand uses the whole width: the right hand is quiet at the left edge and loud at the right edge (the left hand the other way round). When both hands play notes, each is loudest at its own edge and quietest in the middle.',
      'The distance from the camera is the reverb: near the camera the sound is close and dry; farther away it opens into a big hall. The camera judges the distance by how large your hand looks, so the hand setup makes it follow your real reach.'] },
    { id:'hands', h:'What each hand does', p:[
      'Take your hands out of the picture and open «Hands». Each hand — «Left» and «Right» — has four choices:'],
      li:[ ['Effects:', 'the hand changes the sound instead of playing (see «The effects hand»).'],
        ['Notes:', 'a note sounds while a finger touches the thumb.'],
        ['Notes held:', 'a finger that touches the thumb keeps its note while the hand moves; a new finger takes the note under the hand now. That is how chords are built note by note, even across bands. Release the finger and its note stops.'],
        ['Theremin:', 'the height of your fingertip is the pitch, and it glides smoothly; thin lines mark the notes of the scale. A small wobble of the hand gives a vibrato.'] ],
      shot:'hands', cap:'«Hands»: the left hand plays held notes, the right hand plays notes; under each, its octaves with arrows; below, the field.' },
    { id:'hold', h:'Held notes and chords', p:[
      'With «Notes held», pinch the first note of a chord and keep it pinched; move the hand to the band of the next note and pinch it with another finger; then the third. The notes ring together until you release them. Notes shared by two chords can stay pinched while the others change.'],
      shot:'hold', cap:'Held notes: three fingers keep three notes of a chord while the hand moves.' },
    { id:'chords', h:'Chords', p:[
      'With «Notes held» you can build any chord note by note. The most room for chords is in the Chromatic scale with 4 notes in a band: every one of the 12 notes is there. Its bands go C D♭ D E♭ | E F F♯ G | A♭ A B♭ B, so a major third (C–E) is exactly one band and falls on the same finger — let the left hand take the low notes and the right hand the high ones.',
      'The three short lessons below show the chords on C with their names, notes and formulas (the videos are in English). The link play.handsong.app/?song=chords opens Handsong set up for them.'],
      li:[ ['Triads:', 'C (C–E–G, 1–3–5) · Cm (C–E♭–G, 1–♭3–5) · Cdim (C–E♭–G♭, 1–♭3–♭5) · Csus2 (C–D–G) · Csus4 (C–F–G). The augmented C+ (C–E–G♯) cannot be held here: all three notes fall on the index finger.'],
        ['Seventh chords:', 'C7 (C–E–G–B♭, 1–3–5–♭7) · Cmaj7 (C–E–G–B) · Cm7 (C–E♭–G–B♭) · Cm7♭5 (C–E♭–G♭–B♭) · Cdim7 (C–E♭–G♭–B♭♭).'],
        ['Sixths and ninths:', 'C6 (C–E–G–A) · Cm6 (C–E♭–G–A) · Cadd9 (C–E–G–D) · C9 (C–E–G–B♭–D) · C6/9 (C–E–G–A–D).'],
        ['On the field and in a chord:', 'the field names the notes of the scale (in C: F♯, A♭); a chord names them by its own spelling (Cdim has G♭) — the same key, two correct names.'] ],
      videos:[{"src":"/video/chords1.mp4","poster":"/video/chords1-poster.jpg","label":"Lesson 1: triads"},{"src":"/video/chords2.mp4","poster":"/video/chords2-poster.jpg","label":"Lesson 2: seventh chords"},{"src":"/video/chords3.mp4","poster":"/video/chords3-poster.jpg","label":"Lesson 3: sixths and ninths"}] },
    { id:'theremin', h:'The theremin', p:[
      'With «Theremin», touch a finger to the thumb and move the hand up or down: the pitch follows without steps, like a real theremin. Keep the finger pinched for a glide between notes; release and pinch again for a new phrase or a repeated note. Long notes come alive with a slow wobble of the hand.'],
      shot:'theremin', cap:'The theremin: the lines mark the scale\'s notes; the pitch follows the fingertip between them.' },
    { id:'fx', h:'The effects hand', p:[
      'In the effects hand each finger is an effect:'],
      li:[ ['Index — delay:', 'an echo of every note.'], ['Middle — vibrato:', 'the pitch waves gently.'], ['Ring — tremolo:', 'the volume waves.'], ['Little — brightness:', 'from soft and dark to bright and open.'] ],
      after:[ 'Touch a finger to the thumb and move the hand up to raise its effect, down to lower it. The value stays when you let go. While you change it, a bar shows it: DLY, VIB, TRM, BRT — and REV, the reverb of the playing hand.', 'Touch several fingers at once and all their effects change together. Each touching finger shows rings in its effect\'s colour; the stronger the effect, the wider the outer ring.' ],
      shot:'fx', cap:'The effects hand: the index finger raises the delay; its bar shows the value.' },
    { id:'buttons', h:'The buttons', p:[
      'Take both hands out of the picture for a moment and the controls appear: the key and A4 on top, the scale under them, and four round buttons — the sound, the hands, the camera and the sensitivity. Bring a hand back and they hide. The round button at the top right records a clip; the corner button at the top left switches full screen.'],
      shot:'controls', cap:'The controls appear when no hand is in the picture.' },
    { id:'key', h:'Key, A4 and scale', p:[
      'Tap the key to choose one of the twelve. Under it is A4 — the A above middle C: usually 440 Hz; the buttons 432, 440 and 442 and «−» / «+» (1 Hz a step) tune Handsong from 380 to 480 Hz, to match a piano or a recording.',
      'Tap the scale to choose one of 19. Every note on the field belongs to the scale, so it is hard to play a wrong one. The scales come in groups: diatonic (major, natural, harmonic and melodic minor, harmonic and melodic major), the modes (Dorian, Phrygian, Lydian, Mixolydian, Locrian), pentatonics and blues (minor pentatonic — the start —, major pentatonic, blues), Hungarian minor, chromatic (all twelve notes), whole-tone, Phrygian dominant and double harmonic.'],
      shot:'key', cap:'The key and A4: twelve keys, the usual tunings and a fine step of 1 Hz.' },
    { id:'sound', h:'Sounds', p:[
      'Tap the sound button. There are 17 sounds in groups: lead (SuperSaw, Soft lead), keys (Electric piano, Organ), winds (Flute, Reed, Brass), strings (Strings, Guitar), pads (Warm pad, Glass pad, Breathing pad, Pad), bass (Round bass, Synth bass, Plucked bass) and more (Kalimba).',
      'When both hands play notes, the list has two columns, «Left» and «Right»: each hand gets its own sound. A bass moves its hand an octave down.',
      'Short sounds — kalimba, organ, reed — suit quick melodies; strings and pads ring long and suit slow notes and chords. On a phone speaker low notes are quiet: for a bass line, play it higher or use headphones.'],
      shot:'sound', cap:'Sounds by group, a column for each hand when both play notes.' },
    { id:'octaves', h:'Octaves', p:[
      'In «Hands», under each hand that plays, you see its range — for example «A2 – A5» — with two arrows. Each tap moves the hand\'s notes an octave up or down, up to three octaves each way.'] },
    { id:'setup', h:'Hand setup', p:[
      'The hand setup teaches Handsong how near your hand comes to the camera, so the reverb follows your movement. It takes one step and about ten seconds: hold the hand you play with at the closest point it reaches while you play, the whole hand in the picture, and keep it still — you can rest your elbow on a table. Then: nearer the camera, the sound is close and dry; farther, more reverb.',
      'Handsong offers the setup after about a minute of playing; later it is in «Sensitivity» → «Set up again». Each camera keeps its own setup on this device.',
      'Also in «Sensitivity»: «Hand travel (reverb)» — short or long, how far the hand moves for the whole reverb; and «Effects» — softer or stronger, how much a movement of the effects hand changes its effect.'],
      shot:'setup', cap:'«Sensitivity»: the hand setup and the two sliders.' },
    { id:'camera', h:'The camera', p:[
      'The camera button switches between the front and the back camera of a phone or tablet. A device with one camera says so.'] },
    { id:'clip', h:'Record a clip', p:[
      'The round button at the top right records a clip of up to a minute: the camera picture, the hands, the effect bars and the sound, exactly as you hear it. After a 3-2-1 it records; tap again to stop.',
      'The clip opens on a card where it plays back. On a phone, «Share» sends it straight to a friend or a social network; on an iPhone, «Save to Photos» keeps it; on a computer it is saved to Downloads. If you leave the page while recording, the clip stops and is kept.'] },
    { id:'install', h:'Install Handsong', p:[
      'Handsong installs straight from the site — no store needed. Installed, it has its own icon, opens in its own window without the browser\'s bars, saves itself whole and plays without the internet. It updates itself: when a new version is ready, a line says so — tap it.'],
      li:[ ['Android (Chrome) and computers (Chrome, Edge):', 'tap «Install Handsong» on the start card and confirm. Handsong then saves itself for use without the internet and shows how far it has got.'],
        ['iPhone and iPad (Safari):', 'tap «Install Handsong» for the steps, or «Share» → «Add to Home Screen». Open it once from the Home Screen with the internet on: it saves itself there.'],
        ['Mac (Safari):', '«File» → «Add to Dock».'],
        ['Firefox on a computer:', 'no installing — Handsong works there as a website.'] ] },
    { id:'more', h:'Full screen, offline, Home Screen, languages', li:[
      ['Full screen:', 'the corner button at the top left. On an iPhone, Safari has no full screen: tap «Share» → «Add to Home Screen», and Handsong opens from the Home Screen without the browser\'s bars.'],
      ['Offline:', 'after the first start Handsong keeps itself on the device and plays without the internet. When there is a new version, a line says so — tap it to update.'],
      ['Languages:', 'English, Russian, Spanish, Portuguese, German, French, Italian and Georgian — the globe on the start card.'] ] },
    { id:'trouble', h:'If something doesn\'t work', li:[
      ['The camera doesn\'t start.', 'Allow the camera for play.handsong.app (the icon in the address bar) and close other apps that use it, such as video calls.'],
      ['No sound.', 'Check the volume of the device; on an iPhone also the silent switch. Reload the page and press «Play» again.'],
      ['Notes come late, jump or get lost.', 'More light on the hands (see «Light»), the whole hand in the picture, and slower, smoother movements.'],
      ['The reverb changes too much or too little.', 'Do the hand setup again, or move the «Hand travel» slider.'],
      ['A clip doesn\'t record.', 'Some browsers can\'t record clips — Handsong says so. Try Chrome or Safari.'] ] },
    { id:'privacy', h:'Privacy', p:[
      'The camera picture is processed by the hand model inside the browser, on your device. No image, video, hand movement or sound is sent anywhere, and there is no account. The only thing counted is an anonymous page view, without cookies.'] } ],
  band:'Ready? The first note is a few seconds away.', mail:'A question the guide doesn\'t answer? Write to us:' },

ru:{ title:'Как играть в Handsong — руководство', desc:'Всё, что умеет Handsong, по шагам: ноты, два поля нот, громкость и ревер, ноты с удержанием, терменвокс, рука эффектов, тональности, лады, звуки, настройка руки и ролики.',
  label:'Руководство', h1:['Как играть в ', 'Handsong'], lead:'Всё, что умеет Handsong, по шагам — от первой ноты до аккордов с удержанием, терменвокса, эффектов, ладов, звуков и своих роликов.',
  go:'Играть', tocH:'Содержание', guideLink:'Руководство',
  sections:[
    { id:'what', h:'Что такое Handsong', p:[
      'Handsong — музыкальный инструмент, на котором играют руками в воздухе перед камерой ноутбука или телефона. Камера видит ваши руки: когда палец касается большого, звучит нота, а высота руки выбирает, какая.',
      'Он открывается в браузере — Chrome или Safari — по адресу play.handsong.app. Ничего не нужно устанавливать и ни за что не нужно платить. Картинка с камеры обрабатывается только на вашем устройстве и никуда не уходит. После первого открытия Handsong работает и без интернета.'] },
    { id:'light', h:'Свет', p:[
      'Главное — свет: камера должна ясно видеть ваши пальцы.'],
      li:[ ['Свет на руках.', 'Пусть лампа или окно освещают вас спереди или сбоку.'],
        ['Не яркий свет за спиной.', 'Окно или лампа позади превращают руки в тёмные силуэты, и пальцы теряются.'],
        ['Не слишком темно.', 'В тёмной комнате камера смазывает быстрые движения, и ноты запаздывают или пропадают.'],
        ['Помогает спокойный фон.', 'На ровной стене руки видны лучше, чем на пёстром узоре.'] ] },
    { id:'start', h:'Первый запуск', p:[
      'Откройте play.handsong.app, при необходимости выберите язык (значок глобуса) и нажмите «Играть». Браузер попросит доступ к камере — разрешите. Звук включается этим нажатием: браузеры не играют звук, пока вы не коснулись страницы.',
      'При первом запуске прямо поверх живой картинки идёт короткий урок: мягкая светлая рука один раз показывает движение — поднять руку, коснуться пальцем большого, попробовать другие пальцы, подвигать рукой вверх и вниз, — а потом подсказка остаётся на ваших пальцах, пока у вас не получится. «Дальше» продолжает: громкость, реверберация, рука эффектов и кнопки; «Пропустить» завершает урок в любой момент, а «Как играть» на стартовой карточке запускает его снова. Держите руку целиком в кадре, примерно на расстоянии вытянутой руки от камеры. Примерно через минуту игры Handsong предложит настроить руку (см. «Настройка руки» ниже). Всё, что вы выбрали, запоминается на этом устройстве.'],
      shot:'start', cap:'Стартовая карточка: «Играть», «Как играть», язык и «Написать нам».' },
    { id:'play', h:'Как играть ноты', p:[
      'Экран разделён на горизонтальные полосы нот, самая низкая — внизу. Названия нот — у левого края; число у правого края полосы — её октава (C4 — до первой октавы).',
      'Поднимите или опустите руку, чтобы выбрать полосу, и коснитесь пальцем большого: указательный играет самую низкую ноту полосы, дальше средний, безымянный и мизинец — по ноте на палец. Несколько пальцев сразу — аккорд. Каждый звучащий палец светится.',
      'Сначала играет правая рука, а левая — рука эффектов; это можно поменять (см. «Что делает каждая рука»).'],
      shot:'play', cap:'Четыре ноты в полосе (здесь минорная пентатоника: A C D и чёрточка): средний палец касается большого и играет вторую ноту полосы — C.' },
    { id:'field', h:'Два поля нот', p:[
      'В «Руки» → «Поле» выбирается, как разложены ноты:'],
      li:[ ['4 ноты в полосе', '(сначала так): в каждой полосе четыре соседние ноты лада, по одной на палец. Удобно для мелодий, которые идут по ступеням. В пентатонике пять нот, поэтому в некоторых полосах их три, а у свободного пальца — чёрточка.'],
        ['1 нота в полосе:', 'каждая полоса — одна нота лада, а палец выбирает октаву: указательный — самую низкую, каждый следующий — на октаву выше. Два пальца вместе играют ноту и её октаву.'] ],
      shot:'rows', cap:'Одна нота в полосе: ряды — ноты лада, пальцы — четыре октавы одной ноты.' },
    { id:'volume', h:'Громкость и ревер', p:[
      'Ведите играющую руку влево или вправо — звук становится тише или громче. Одна играющая рука использует всю ширину: правая тихая у левого края и громкая у правого (левая — наоборот). Когда ноты играют обе руки, каждая громче всего у своего края и тише всего в середине.',
      'Расстояние до камеры — это ревер: у камеры звук близкий и сухой, дальше он раскрывается в большой зал. Камера судит о расстоянии по тому, насколько большой видна рука, поэтому настройка руки подгоняет ревер под ваш настоящий размах.'] },
    { id:'hands', h:'Что делает каждая рука', p:[
      'Уберите руки из кадра и откройте «Руки». У каждой руки — «Левая» и «Правая» — четыре варианта:'],
      li:[ ['Эффекты:', 'рука не играет, а меняет звук (см. «Рука эффектов»).'],
        ['Ноты:', 'нота звучит, пока палец касается большого.'],
        ['Ноты с удержанием:', 'палец, коснувшийся большого, держит свою ноту, пока рука движется; новый палец берёт ноту, над которой рука сейчас. Так аккорды собираются по ноте, даже из разных полос. Отпустите палец — его нота замолкнет.'],
        ['Терменвокс:', 'высота кончика пальца — это высота звука, и он скользит плавно; тонкие линии отмечают ноты лада. Лёгкое покачивание руки даёт вибрато.'] ],
      shot:'hands', cap:'«Руки»: левая играет ноты с удержанием, правая — ноты; под каждой её октавы со стрелками; ниже — поле.' },
    { id:'hold', h:'Ноты с удержанием и аккорды', p:[
      'В режиме «Ноты с удержанием» сведите пальцы на первой ноте аккорда и держите; переведите руку в полосу следующей ноты и сведите другой палец; потом третий. Ноты звучат вместе, пока вы их не отпустите. Ноты, общие для двух аккордов, можно держать, пока меняются остальные.'],
      shot:'hold', cap:'Ноты с удержанием: три пальца держат три ноты аккорда, пока рука движется.' },
    { id:'chords', h:'Аккорды', p:[
      'В режиме «Ноты с удержанием» любой аккорд собирается по ноте. Больше всего места для аккордов в ладу «Хроматика» с 4 нотами в полосе: там есть все 12 нот. Полосы идут так: C D♭ D E♭ | E F F♯ G | A♭ A B♭ B, поэтому большая терция (C–E) — ровно одна полоса и приходится на тот же палец. Пусть левая рука берёт нижние ноты, а правая верхние.',
      'В трёх коротких уроках ниже — аккорды от «до» с названиями, нотами и формулами (видео на английском). Ссылка play.handsong.app/?song=chords открывает Handsong, настроенный для них.'],
      li:[ ['Трезвучия:', 'C (C–E–G, 1–3–5) · Cm (C–E♭–G, 1–♭3–5) · Cdim (C–E♭–G♭, 1–♭3–♭5) · Csus2 (C–D–G) · Csus4 (C–F–G). Увеличенное C+ (C–E–G♯) здесь не удержать: все три ноты приходятся на указательный палец.'],
        ['Септаккорды:', 'C7 (C–E–G–B♭, 1–3–5–♭7) · Cmaj7 (C–E–G–B) · Cm7 (C–E♭–G–B♭) · Cm7♭5 (C–E♭–G♭–B♭) · Cdim7 (C–E♭–G♭–B♭♭).'],
        ['Секст- и нон-аккорды:', 'C6 (C–E–G–A) · Cm6 (C–E♭–G–A) · Cadd9 (C–E–G–D) · C9 (C–E–G–B♭–D) · C6/9 (C–E–G–A–D).'],
        ['На поле и в аккорде:', 'поле называет ноты лада (в до: F♯, A♭), а аккорд — по своему написанию (в Cdim — G♭): та же клавиша, два верных названия.'] ],
      videos:[{"src":"/video/chords1.mp4","poster":"/video/chords1-poster.jpg","label":"Урок 1: трезвучия"},{"src":"/video/chords2.mp4","poster":"/video/chords2-poster.jpg","label":"Урок 2: септаккорды"},{"src":"/video/chords3.mp4","poster":"/video/chords3-poster.jpg","label":"Урок 3: секст- и нон-аккорды"}] },
    { id:'theremin', h:'Терменвокс', p:[
      'В режиме «Терменвокс» коснитесь пальцем большого и ведите руку вверх или вниз: высота следует за рукой без ступенек, как у настоящего терменвокса. Держите пальцы сведёнными — получится скольжение между нотами; отпустите и сведите снова — новая фраза или повтор ноты. Долгие ноты оживают от медленного покачивания руки.'],
      shot:'theremin', cap:'Терменвокс: линии отмечают ноты лада, высота следует за кончиком пальца между ними.' },
    { id:'fx', h:'Рука эффектов', p:[
      'У руки эффектов каждый палец — эффект:'],
      li:[ ['Указательный — дилей:', 'эхо каждой ноты.'], ['Средний — вибрато:', 'высота мягко колеблется.'], ['Безымянный — тремоло:', 'колеблется громкость.'], ['Мизинец — яркость:', 'от мягкого и тёмного до яркого и открытого.'] ],
      after:[ 'Коснитесь пальцем большого и ведите руку вверх — эффект сильнее, вниз — слабее. Значение остаётся, когда вы отпускаете палец. Пока вы его меняете, его показывает полоска: DLY, VIB, TRM, BRT — и REV, ревер играющей руки.', 'Коснитесь большого пальца сразу несколькими — меняются все их эффекты вместе. У каждого касающегося пальца появляются кольца цвета его эффекта: чем сильнее эффект, тем шире внешнее кольцо.' ],
      shot:'fx', cap:'Рука эффектов: указательный палец поднимает дилей, полоска показывает значение.' },
    { id:'buttons', h:'Кнопки', p:[
      'Уберите обе руки из кадра на мгновение — появятся настройки: сверху тональность и A4, под ними лад и четыре круглые кнопки — звук, руки, камера и чувствительность. Верните руку — они спрячутся. Круглая кнопка справа вверху записывает ролик, кнопка в левом верхнем углу включает полноэкранный режим.'],
      shot:'controls', cap:'Настройки появляются, когда в кадре нет рук.' },
    { id:'key', h:'Тональность, A4 и лад', p:[
      'Нажмите на тональность и выберите одну из двенадцати. Под ней A4 — ля первой октавы: обычно 440 Гц; кнопки 432, 440 и 442 и «−» / «+» (шаг 1 Гц) настраивают Handsong от 380 до 480 Гц — под пианино или запись.',
      'Нажмите на лад и выберите один из 19. Все ноты на поле принадлежат ладу, поэтому сфальшивить трудно. Лады собраны в группы: диатонические (мажор, натуральный, гармонический и мелодический минор, гармонический и мелодический мажор), модусы (дорийский, фригийский, лидийский, миксолидийский, локрийский), пентатоники и блюз (минорная пентатоника — с неё всё начинается, — мажорная пентатоника, блюз), венгерский минор, хроматика (все двенадцать нот), целотоновая, фригийский доминантный и двойной гармонический.'],
      shot:'key', cap:'Тональность и A4: двенадцать тональностей, привычные строи и точный шаг в 1 Гц.' },
    { id:'sound', h:'Звуки', p:[
      'Нажмите кнопку звука. Звуков 17, по группам: лид (Суперсо, Мягкий лид), клавишные (Электропиано, Орган), духовые (Флейта, Язычковый, Медные), струнные (Струнные, Гитара), пэды (Тёплый пэд, Стеклянный пэд, Дышащий пэд, Пэд), бас (Круглый бас, Синт-бас, Щипковый бас) и ещё (Калимба).',
      'Когда ноты играют обе руки, в списке две колонки — «Левая» и «Правая»: у каждой руки свой звук. Бас сдвигает свою руку на октаву вниз.',
      'Короткие звуки — калимба, орган, язычковый — подходят для быстрых мелодий; струнные и пэды звучат долго и подходят для медленных нот и аккордов. В динамике телефона низкие ноты тихие: басовую партию играйте выше или в наушниках.'],
      shot:'sound', cap:'Звуки по группам; когда играют обе руки — колонка для каждой.' },
    { id:'octaves', h:'Октавы', p:[
      'В «Руки» под каждой играющей рукой виден её диапазон — например, «A2 – A5» — и две стрелки. Каждое нажатие сдвигает ноты руки на октаву вверх или вниз, до трёх октав в каждую сторону.'] },
    { id:'setup', h:'Настройка руки', p:[
      'Настройка руки показывает Handsong, насколько близко ваша рука подходит к камере, чтобы ревер следовал за движением. Это один шаг, около десяти секунд: держите играющую руку в самой близкой к камере точке, до которой она доходит во время игры, — вся рука в кадре, неподвижно; можно опереться локтем о стол. Дальше: ближе к камере — звук рядом и суше, дальше — больше ревера.',
      'Handsong предлагает настройку примерно через минуту игры; потом она в «Чувствительность» → «Настроить заново». У каждой камеры на этом устройстве своя настройка.',
      'Там же, в «Чувствительность»: «Ход руки (ревер)» — короткий или длинный, на сколько рука проходит весь ревер; и «Эффекты» — мягче или сильнее, насколько движение руки эффектов меняет эффект.'],
      shot:'setup', cap:'«Чувствительность»: настройка руки и два ползунка.' },
    { id:'camera', h:'Камера', p:[
      'Кнопка камеры переключает переднюю и заднюю камеру телефона или планшета. Если камера на устройстве одна, Handsong об этом скажет.'] },
    { id:'clip', h:'Запись ролика', p:[
      'Круглая кнопка справа вверху записывает ролик до минуты: картинку камеры, руки, полоски эффектов и звук — ровно так, как вы слышите. После 3-2-1 идёт запись; нажмите ещё раз, чтобы остановить.',
      'Ролик открывается на карточке и проигрывается. На телефоне «Поделиться» сразу отправляет его другу или в соцсеть; на iPhone «Сохранить в Фото» сохраняет его; на компьютере он сохраняется в «Загрузки». Если уйти со страницы во время записи, ролик остановится и сохранится.'] },
    { id:'install', h:'Установка Handsong', p:[
      'Handsong устанавливается прямо с сайта, магазин не нужен. После установки у него своя иконка, он открывается в отдельном окне без панелей браузера, сохраняется целиком и играет без интернета. Обновляется сам: когда готова новая версия, появляется строка — нажмите её.'],
      li:[ ['Android (Chrome) и компьютеры (Chrome, Edge):', 'нажмите «Установить Handsong» на стартовой карточке и подтвердите. Handsong сохранится для работы без интернета и покажет, сколько уже скачано.'],
        ['iPhone и iPad (Safari):', 'нажмите «Установить Handsong», чтобы увидеть шаги, или «Поделиться» → «На экран „Домой“». Один раз откройте его с экрана «Домой» с интернетом — он там сохранится.'],
        ['Mac (Safari):', '«Файл» → «Добавить в Dock».'],
        ['Firefox на компьютере:', 'установки нет — там Handsong работает как сайт.'] ] },
    { id:'more', h:'Полный экран, без интернета, экран «Домой», языки', li:[
      ['Полный экран:', 'кнопка в левом верхнем углу. В Safari на iPhone полного экрана нет: нажмите «Поделиться» → «На экран „Домой“», и Handsong будет открываться с экрана «Домой» без панелей браузера.'],
      ['Без интернета:', 'после первого запуска Handsong сохраняется на устройстве и играет без интернета. Когда выходит новая версия, появляется строка — нажмите её, чтобы обновить.'],
      ['Языки:', 'английский, русский, испанский, португальский, немецкий, французский, итальянский и грузинский — значок глобуса на стартовой карточке.'] ] },
    { id:'trouble', h:'Если что-то не работает', li:[
      ['Камера не включается.', 'Разрешите камеру для play.handsong.app (значок в адресной строке) и закройте другие программы, которые её используют, например видеозвонки.'],
      ['Нет звука.', 'Проверьте громкость устройства, на iPhone — ещё и переключатель беззвучного режима. Обновите страницу и снова нажмите «Играть».'],
      ['Ноты запаздывают, прыгают или пропадают.', 'Больше света на руки (см. «Свет»), рука целиком в кадре и движения спокойнее.'],
      ['Ревер меняется слишком сильно или слабо.', 'Настройте руку заново или передвиньте ползунок «Ход руки».'],
      ['Ролик не записывается.', 'Некоторые браузеры не умеют записывать ролики — Handsong об этом скажет. Попробуйте Chrome или Safari.'] ] },
    { id:'privacy', h:'Приватность', p:[
      'Картинку с камеры обрабатывает модель распознавания рук внутри браузера, на вашем устройстве. Никакие изображения, видео, движения рук или звук никуда не отправляются, и аккаунта нет. Считается только анонимный просмотр страницы, без cookies.'] } ],
  band:'Готовы? До первой ноты — несколько секунд.', mail:'Не нашли ответа в руководстве? Напишите нам:' } };
