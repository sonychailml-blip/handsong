/* Modes in a minute: Mixolydian (G). 1 2 3 4 5 6 ♭7; «Old Joe Clark» (American traditional fiddle tune). The tune is our own. */
import { piece, tags, HOW, HOOK } from './_modes.mjs';
export default piece('mixolydian', 'Modes in a minute: Mixolydian', { semis:[0,2,4,5,7,9,10], key:7, colour:[[8,1],[7,2],[8,1],[7,1],[8,3]],
  chords:['one','seven','four','one','seven','one'],
  tune:[[5,1],[3,1],[5,1],[6,1], [7,2],[6,1],[4,1], [6,1],[4,1],[6,1],[8,1], [5,2],[3,2], [4,1],[6,1],[7,2], [8,4]],
  caps:{ name:'G Mixolydian', notes:'G  A  B  C  D  E  F', formula:'1  2  3  4  5  6  ♭7', steps:'W – W – H – W – W – H – W', colour:'The relaxed ♭7', colourSub:'major, with a lowered 7th (F)', mood:'Mood: open, folk, a little bluesy', moodSub:'major that never has to resolve', heard:'Heard in: Old Joe Clark', heardSub:'American traditional fiddle tune' } },
  { tags:tags('mixolydian','folkmusic'), en:{ title:'Mixolydian mode in one minute — played in the air | Handsong', overlay:'Modes in a minute: Mixolydian', hook:HOOK('Mixolydian mode'),
    how:'Mixolydian is a major scale with a lowered 7th: 1 2 3 4 5 6 ♭7. On G it is all white keys: G A B C D E F. Its sound: open and relaxed. Where to hear it: the American fiddle tune «Old Joe Clark». '+HOW, credit:'A Handsong lesson. Tune: Handsong original.' } });
