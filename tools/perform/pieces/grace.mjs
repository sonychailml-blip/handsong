/* Amazing Grace — the hymn tune «New Britain» (1829; public domain), played on Light's THEREMIN: the right hand's height is the pitch, gliding
   between the notes within a phrase (one pinch per phrase), its own vibrato on the long notes (the hand trembles), its horizontal the volume,
   its distance the reverb. The left hand is the EFFECTS hand: echo on the high held note, a darker tone for the last verse, more vibrato and
   echo on the last note. Breath flute (a theremin-like voice, loud on a phone). G major pentatonic — every note of the tune is in it.
   Notes: [name, beat, beats, { slide (glide into the next note), vib (0…1), gap }]. 3/4, the pickup on beat 0. */
const S={ slide:true };
const POST={
  tags:['handsong','amazinggrace','theremin','playwithhands','airinstrument','hymn','learnmusic','browserinstrument'],
  en:{ title:'Amazing Grace on a theremin you play in the air | Handsong',
    hook:'Amazing Grace on Handsong\'s theremin: the height of your hand is the pitch, and it glides between the notes like a real theremin. The other hand adds echo and vibrato.',
    how:'How to play: right hand — pinch and keep the pinch through each phrase, sliding along the lines; tremble a little on long notes (vibrato); lift and pinch again for a repeated note. Move it right to get louder, away from the camera for more reverb. Left hand (effects): on the high held note raise the echo (index finger, up); for the last verse darken the tone (little finger, down); on the last note add vibrato (middle finger, up) and a little more echo.',
    credit:'Music: «Amazing Grace», hymn tune New Britain (1829), public domain. Performance: Handsong.' }, };
export default {
  id:'grace', title:'Amazing Grace', bpm:68, lead:1.2, tail:3.2,
  post:POST,
  setup:{ scale:'major-penta', key:7, field:'rect', hands:{ L:'fx', R:'therm' }, timbre:{ R:'solo.breath-flute' }, fx:{ dly:0.12, vib:0, trm:0, bri:0.8 } },
  hands:{
    R:{ notes:[
        ['D4',0,1,S], ['G4',1,2,{ slide:true, vib:0.4 }], ['B4',3,0.5,S], ['G4',3.5,0.5,S], ['B4',4,2,{ slide:true, vib:0.5 }], ['A4',6,1,S], ['G4',7,2,{ slide:true, vib:0.4 }],
        ['E4',9,1,S], ['D4',10,2,{ vib:0.5, gap:0.25 }], ['D4',12,1,S],
        ['G4',13,2,{ slide:true, vib:0.4 }], ['B4',15,0.5,S], ['G4',15.5,0.5,S], ['B4',16,2,{ slide:true, vib:0.5 }], ['A4',18,1,S], ['D5',19,5,{ vib:0.7, gap:0.4 }],
        ['B4',24,0.5,S], ['D5',24.5,2.5,{ slide:true, vib:0.5 }], ['B4',27,0.5,S], ['G4',27.5,0.5,S], ['B4',28,2,{ slide:true, vib:0.5 }], ['A4',30,1,S],
        ['G4',31,2,{ slide:true, vib:0.4 }], ['E4',33,1,S], ['D4',34,2,{ vib:0.5, gap:0.25 }], ['D4',36,1,S],
        ['G4',37,2,{ slide:true, vib:0.4 }], ['B4',39,0.5,S], ['G4',39.5,0.5,S], ['B4',40,2,{ slide:true, vib:0.5 }], ['A4',42,1,S], ['G4',43,6,{ vib:0.8 }] ],
      vol:[[0,0.5],[4,0.62],[10,0.55],[13,0.6],[18,0.75],[20,0.85],[23,0.7],[25,0.6],[31,0.7],[37,0.62],[43,0.72],[46,0.5],[49,0.22]],
      rev:[[0,0.3],[16,0.35],[20,0.55],[24,0.4],[40,0.42],[43,0.6],[49,0.92]] },
    L:{ x:0.2, fx:[
        { beat:17, fx:'dly', to:0.38, beats:1.5 },
        { beat:25.2, fx:'dly', to:0.15, beats:1 },
        { beat:35, fx:'bri', to:0.55, beats:1.5 },
        { beat:43.4, fx:'vib', to:0.4, beats:2 },
        { beat:46, fx:'dly', to:0.32, beats:1.5 } ] } },
};
