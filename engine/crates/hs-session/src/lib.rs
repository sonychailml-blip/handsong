//! Handsong session (PLAN §3 part 4, §7): the musician's world above the engine — the clock and tempo map, the song
//! player (a song → engine events at exact sample frames), offline render, loudness, audio files. Real-time parts
//! (`Player::process`) never allocate; everything is sized when a song is compiled.
pub mod clock;
pub mod player;
pub mod loudness;
pub mod wav;
pub mod media;
pub mod smf;
pub mod click;
pub mod latency;
pub mod hands;
pub mod portrait;
#[cfg(test)] mod tests;
#[cfg(test)] mod hands_tests;

pub use clock::{Clock, Metre};
pub use media::Media;
pub use hands::{HandFrame, HandIn, Played, Resolver, HAND_ID};
pub use player::{compile, compile_song, compile_with, Compiled, Player, SONG_ID};

/// Render a built scene with its song from the start, in host-sized buffers, `frames` long (the song's end + tail).
pub fn render(b: &mut hs_engine::Built, c: Compiled, frames: usize, buffer: usize) -> (Vec<f32>, Vec<f32>, Player) {
    let (mut l, mut r) = (vec![0f32; frames], vec![0f32; frames]);
    let mut p = Player::new(c); p.play();
    let mut pos = 0;
    while pos < frames {
        let want = buffer.min(frames - pos);
        let mut done = 0;
        while done < want {
            let k = p.process(want - done);
            b.engine.process_fed(p.events(), p.feeds(), &mut l[pos + done..pos + done + k], &mut r[pos + done..pos + done + k]);
            done += k;
        }
        pos += want;
    }
    (l, r, p)
}

/// How long to render a song: its last event, then `tail` seconds for releases and reverbs.
pub fn length(c: &Compiled, tail: f64) -> usize { (c.end.max(0) as f64 + tail * c.sr()) as usize }
