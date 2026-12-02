/* Modes in a minute: Lydian (F). 1 2 3 ♯4 5 6 7; Beethoven headed a movement of the quartet Op. 132 (1825) «in the Lydian mode». The tune is our own. */
import { piece, tags, HOW, HOOK } from './_modes.mjs';
export default piece('lydian', 'Modes in a minute: Lydian', { semis:[0,2,4,6,7,9,11], key:5, colour:[[3,1],[4,2],[5,1],[4,1],[5,3]],
  chords:['one','two','one','five','two','one'],
  tune:[[3,1],[5,1],[8,2], [6,1],[4,1],[2,2], [5,1],[3,1],[5,2], [7,1],[9,1],[7,2], [6,1],[4,1],[2,1],[4,1], [5,1],[3,1],[1,2]],
  caps:{ name:'F Lydian', notes:'F  G  A  B  C  D  E', formula:'1  2  3  ♯4  5  6  7', steps:'W – W – W – H – W – W – H', colour:'The floating ♯4', colourSub:'major, with a raised 4th (B)', mood:'Mood: bright, dreamy, floating', moodSub:'the brightest of the modes', heard:'Beethoven, Quartet Op. 132', heardSub:'a movement he headed «in the Lydian mode»' } },
  { tags:tags('lydian','beethoven'), en:{ title:'Lydian mode in one minute — played in the air | Handsong', overlay:'Modes in a minute: Lydian', hook:HOOK('Lydian mode'),
    how:'Lydian is a major scale with a raised 4th: 1 2 3 ♯4 5 6 7. On F it is all white keys: F G A B C D E. Its sound: bright and floating. Beethoven headed the slow movement of his quartet Op. 132 «in the Lydian mode». '+HOW, credit:'A Handsong lesson. Tune: Handsong original.' } });
