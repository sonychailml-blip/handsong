/* Modes in a minute: Dorian (D). 1 2 ♭3 4 5 6 ♭7; heard in «Scarborough Fair» (English traditional). The tune is our own. */
import { piece, tags, HOW, HOOK } from './_modes.mjs';
export default piece('dorian', 'Modes in a minute: Dorian', { semis:[0,2,3,5,7,9,10], key:2, colour:[[5,1],[6,2],[5,1],[6,1],[5,3]],
  chords:['one','four','one','seven','four','one'],
  tune:[[5,1],[6,1],[5,1],[3,1], [4,1],[6,1],[8,2], [8,1],[7,1],[5,1],[3,1], [2,1],[4,1],[7,2], [6,1.5],[5,0.5],[4,1],[3,1], [1,4]],
  caps:{ name:'D Dorian', notes:'D  E  F  G  A  B  C', formula:'1  2  ♭3  4  5  6  ♭7', steps:'W – H – W – W – W – H – W', colour:'The bright 6th', colourSub:'minor, but with a natural 6th (B)', mood:'Mood: thoughtful, warm', moodSub:'minor without the heaviness', heard:'Heard in: Scarborough Fair', heardSub:'English traditional song' } },
  { tags:tags('dorian','scarboroughfair'), en:{ title:'Dorian mode in one minute — played in the air | Handsong', overlay:'Modes in a minute: Dorian', hook:HOOK('Dorian mode'),
    how:'Dorian is a minor scale with a natural 6th: 1 2 ♭3 4 5 6 ♭7. On D it is all white keys: D E F G A B C. Its sound: minor, but light. Where to hear it: the English song «Scarborough Fair». '+HOW, credit:'A Handsong lesson. Tune: Handsong original.' } });
