/* Modes in a minute: Phrygian (E). 1 ♭2 ♭3 4 5 ♭6 ♭7; Vaughan Williams's Tallis Fantasia (on a theme by Thomas Tallis). The tune is our own. */
import { piece, tags, HOW, HOOK } from './_modes.mjs';
export default piece('phrygian', 'Modes in a minute: Phrygian', { semis:[0,1,3,5,7,8,10], key:4, colour:[[1,1],[2,2],[1,1],[2,1],[1,3]],
  chords:['one','two','one','seven','two','one'],
  tune:[[1,1],[2,0.5],[1,0.5],[3,2], [4,1],[6,1],[4,2], [5,1],[6,0.5],[5,0.5],[3,2], [4,1],[2,1],[7,2], [6,1],[4,1],[2,2], [1,4]],
  caps:{ name:'E Phrygian', notes:'E  F  G  A  B  C  D', formula:'1  ♭2  ♭3  4  5  ♭6  ♭7', steps:'H – W – W – W – H – W – W', colour:'The dark ♭2', colourSub:'a half step above the tonic (F)', mood:'Mood: dark, solemn, tense', moodSub:'minor with a lowered 2nd', heard:'Heard in: the Tallis Fantasia', heardSub:'Vaughan Williams, on a theme by Thomas Tallis' } },
  { tags:tags('phrygian','classical'), en:{ title:'Phrygian mode in one minute — played in the air | Handsong', overlay:'Modes in a minute: Phrygian', hook:HOOK('Phrygian mode'),
    how:"Phrygian is a minor scale with a lowered 2nd: 1 ♭2 ♭3 4 5 ♭6 ♭7. On E it is all white keys: E F G A B C D. Its sound: dark and solemn. Where to hear it: Vaughan Williams's «Fantasia on a Theme by Thomas Tallis». "+HOW, credit:'A Handsong lesson. Tune: Handsong original.' } });
