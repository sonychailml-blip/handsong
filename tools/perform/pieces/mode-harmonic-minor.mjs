/* Modes in a minute: harmonic minor (A). 1 2 ♭3 4 5 ♭6 7; its raised 7th makes the V chord major (classical harmony). The tune is our own. */
import { piece, tags, HOW, HOOK } from './_modes.mjs';
export default piece('harmonic-minor', 'Modes in a minute: harmonic minor', { semis:[0,2,3,5,7,8,11], key:9, colour:[[6,1],[7,2],[8,1],[7,1],[8,3]],
  chords:['one','four','five','one','five','one'],
  tune:[[5,1],[3,1],[1,2], [4,1],[6,1],[4,2], [7,1],[5,1],[7,1],[9,1], [8,2],[5,2], [9,1],[7,1],[6,1],[5,1], [8,4]],
  caps:{ name:'A harmonic minor', notes:'A  B  C  D  E  F  G♯', formula:'1  2  ♭3  4  5  ♭6  7', steps:'W – H – W – W – H – W+H – H', colour:'The raised 7th', colourSub:'a wide step F – G♯, then home to A', mood:'Mood: dramatic, longing', moodSub:'the minor of classical harmony', heard:'Why it exists', heardSub:'the raised 7th makes the V chord major' } },
  { tags:tags('harmonicminor','classical'), en:{ title:'Harmonic minor in one minute — played in the air | Handsong', overlay:'Modes in a minute: harmonic minor', hook:HOOK('harmonic minor scale'),
    how:'Harmonic minor is the natural minor with a raised 7th: 1 2 ♭3 4 5 ♭6 7. On A: A B C D E F G♯. The raised 7th pulls home and makes the V chord major — that is why classical music in minor keys uses it. Between ♭6 and 7 lies a wide step of three half steps. '+HOW, credit:'A Handsong lesson. Tune: Handsong original.' } });
