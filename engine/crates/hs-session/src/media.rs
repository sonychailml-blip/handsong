//! The audio files a song's clips play (PLAN §7.4): read whole into memory as they are (streaming from disk comes
//! later) and never rewritten — a clip is an instruction over its file. Mono files play on both sides.
use std::path::Path;
use std::sync::Arc;

#[derive(Debug, Clone)]
pub struct Media { pub sr: u32, pub l: Vec<f32>, pub r: Vec<f32> }

impl Media {
    pub fn from_audio(mut a: crate::wav::Audio) -> Result<Media, String> {
        if a.ch.is_empty() || a.ch[0].is_empty() { return Err("the file holds no sound".into()); }
        let l = a.ch.remove(0); let r = if a.ch.is_empty() { l.clone() } else { a.ch.remove(0) };
        Ok(Media { sr: a.sr, l, r })
    }
    pub fn load(path: &Path) -> Result<Arc<Media>, String> { Media::from_audio(crate::wav::read(path)?).map(Arc::new).map_err(|e| format!("{}: {e}", path.display())) }
    pub fn frames(&self) -> usize { self.l.len() }
    pub fn secs(&self) -> f64 { self.l.len() as f64 / self.sr as f64 }
}
