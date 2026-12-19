//! Standard MIDI Files (SMF 1.0, as the MIDI Manufacturers Association publishes it): format 0 and 1 read into a
//! song's tempo, metre and note tracks; a song written as format 1. Pitch is equal temperament from `a4`; a note
//! between two keys travels as a pitch bend on a channel of its own (channels rotated per note, bend range set by
//! RPN 0), so a tuning survives the trip to within half a step of the 14-bit bend.
use crate::clock::Clock;
use hs_model::{MetrePoint, Names, Note, Song, TempoPoint, Track, TrackKind, BPM_MAX, BPM_MIN};
use std::collections::{BTreeMap, HashMap, VecDeque};

/// Ticks a beat in the files we write.
pub const PPQ: u16 = 960;
/// A ramp is written as tempo steps this many ticks apart (1/16 beat), each lasting exactly as long as the ramp does there.
const STEP: u64 = 60;

/// What a file gave: the tempo and metre (always with a point at beat 0), one note track per MIDI track and channel
/// (no `set` yet: the caller chooses), and in words everything that was left out or changed.
#[derive(Debug)]
pub struct Imported { pub tempo: Vec<TempoPoint>, pub metre: Vec<MetrePoint>, pub tracks: Vec<Track>, pub notes: usize, pub words: Vec<String> }

/// A written file and, in words, what it holds and what could not go in.
#[derive(Debug)]
pub struct Written { pub bytes: Vec<u8>, pub tracks: usize, pub notes: usize, pub words: Vec<String> }

// ---------- reading ----------

struct Rd<'a> { b: &'a [u8], i: usize }
impl<'a> Rd<'a> {
    fn left(&self) -> usize { self.b.len() - self.i }
    fn take(&mut self, n: usize, what: &str) -> Result<&'a [u8], String> {
        if self.left() < n { return Err(format!("the file ends inside {what}")); }
        let s = &self.b[self.i..self.i + n]; self.i += n; Ok(s)
    }
    fn u8(&mut self, what: &str) -> Result<u8, String> { Ok(self.take(1, what)?[0]) }
    fn u16(&mut self, what: &str) -> Result<u16, String> { let s = self.take(2, what)?; Ok(u16::from_be_bytes([s[0], s[1]])) }
    fn u32(&mut self, what: &str) -> Result<u32, String> { let s = self.take(4, what)?; Ok(u32::from_be_bytes([s[0], s[1], s[2], s[3]])) }
    /// A variable-length number: 7 bits a byte, at most 4 bytes.
    fn vlq(&mut self, what: &str) -> Result<u32, String> {
        let mut v = 0u32;
        for _ in 0..4 { let c = self.u8(what)?; v = (v << 7) | (c & 0x7F) as u32; if c & 0x80 == 0 { return Ok(v); } }
        Err(format!("a variable-length number longer than 4 bytes in {what}"))
    }
}

#[derive(Clone, Copy, Debug)]
enum Ev { On(u8, u8, u8), Off(u8, u8), Bend(u8, i32), Cc(u8, u8, u8), Other(u8), Tempo(u32), Sig(u8, u8) }

struct RawTrack { name: Option<String>, evs: Vec<(u64, Ev)>, end: u64 }

fn text(b: &[u8]) -> String {
    match std::str::from_utf8(b) { Ok(s) => s.to_string(), Err(_) => b.iter().map(|&c| c as char).collect() } // else Latin-1
}

fn read_track(data: &[u8], k: usize) -> Result<RawTrack, String> {
    let what = format!("track {}", k + 1);
    let mut r = Rd { b: data, i: 0 }; let mut t = 0u64; let mut run: Option<u8> = None;
    let mut out = RawTrack { name: None, evs: vec![], end: 0 };
    while r.left() > 0 {
        t += r.vlq(&what)? as u64;
        let first = r.u8(&what)?;
        let (st, d1) = if first < 0x80 {
            match run { Some(s) => (s, Some(first)), None => return Err(format!("{what}: a data byte at offset {} without a status byte", r.i - 1)) }
        } else { (first, None) };
        match st {
            0x80..=0xEF => {
                run = Some(st);
                let data = |r: &mut Rd, d: Option<u8>| -> Result<u8, String> {
                    let v = match d { Some(v) => v, None => r.u8(&what)? };
                    if v >= 0x80 { Err(format!("{what}: a status byte where a data byte belongs (offset {})", r.i - 1)) } else { Ok(v) }
                };
                let ch = st & 0x0F;
                let a = data(&mut r, d1)?;
                let ev = match st & 0xF0 {
                    0xC0 | 0xD0 => Ev::Other(st & 0xF0),
                    hi => { let b = data(&mut r, None)?; match hi {
                        0x90 if b > 0 => Ev::On(ch, a, b),
                        0x80 | 0x90 => Ev::Off(ch, a),
                        0xE0 => Ev::Bend(ch, ((b as i32) << 7 | a as i32) - 8192),
                        0xB0 => Ev::Cc(ch, a, b),
                        _ => Ev::Other(0xA0),
                    } }
                };
                out.evs.push((t, ev));
            }
            0xF0 | 0xF7 => { run = None; let n = r.vlq(&what)? as usize; r.take(n, &what)?; out.evs.push((t, Ev::Other(0xF0))); }
            0xFF => {
                run = None;
                let ty = r.u8(&what)?; let n = r.vlq(&what)? as usize; let d = r.take(n, &what)?;
                match ty {
                    0x2F => { out.end = t; return Ok(out); }
                    0x51 if n == 3 => out.evs.push((t, Ev::Tempo((d[0] as u32) << 16 | (d[1] as u32) << 8 | d[2] as u32))),
                    0x58 if n >= 2 => out.evs.push((t, Ev::Sig(d[0], d[1]))),
                    0x03 if out.name.is_none() => { let s = text(d).trim().to_string(); if !s.is_empty() { out.name = Some(s); } }
                    _ => {}
                }
            }
            s => return Err(format!("{what}: status byte 0x{s:02X} does not belong in a file")),
        }
    }
    out.end = t; Ok(out) // no end-of-track event: the data's end is the track's end
}

/// Read a Standard MIDI File. `a4`: the frequency of key 69.
pub fn read(bytes: &[u8], a4: f64) -> Result<Imported, String> {
    let mut r = Rd { b: bytes, i: 0 };
    if r.left() < 4 || &bytes[..4] != b"MThd" { return Err("not a MIDI file (it does not start with «MThd»)".into()); }
    r.i = 4;
    let hl = r.u32("the header")? as usize; if hl < 6 { return Err("the header is shorter than 6 bytes".into()); }
    let mut h = Rd { b: r.take(hl, "the header")?, i: 0 };
    let format = h.u16("the header")?; let ntrks = h.u16("the header")?; let div = h.u16("the header")?;
    if format > 1 { return Err(format!("format {format} (independent patterns) is not read: save the file as format 0 or 1")); }
    let mut words = vec![];
    // beats per tick: PPQ files count beats; SMPTE files count seconds (read at 120 bpm: 2 beats a second)
    let smpte = div & 0x8000 != 0;
    let per_tick = if smpte {
        let fps = match -(((div >> 8) as u8 as i8) as i32) { 29 => 29.97, f @ (24 | 25 | 30) => f as f64, f => return Err(format!("SMPTE time at {f} frames a second is not a frame rate")) };
        let tpf = (div & 0xFF) as f64; if tpf == 0.0 { return Err("SMPTE time with 0 ticks a frame".into()); }
        words.push(format!("the file counts time in seconds (SMPTE {fps} fps): read at 120 bpm, 2 beats a second"));
        2.0 / (fps * tpf)
    } else { if div == 0 { return Err("0 ticks a beat".into()); } 1.0 / div as f64 };
    let mut raws = vec![];
    while r.left() > 0 {
        if r.left() < 8 { words.push(format!("{} bytes after the last chunk ignored", r.left())); break; }
        let id = r.take(4, "a chunk")?; let n = r.u32("a chunk")? as usize; let d = r.take(n, "a chunk")?;
        if id == b"MTrk" { raws.push(read_track(d, raws.len())?); } else { words.push(format!("an unknown chunk «{}» skipped", text(id))); }
    }
    if raws.len() != ntrks as usize { words.push(format!("the header names {ntrks} tracks, the file holds {}", raws.len())); }
    let beat = |t: u64| t as f64 * per_tick;

    // the tempo map: from every track (format 1 keeps it in the first; a file may scatter it)
    let mut tempo: Vec<TempoPoint> = vec![];
    if !smpte {
        let mut ts: Vec<(u64, u32)> = raws.iter().flat_map(|t| t.evs.iter().filter_map(|&(at, e)| if let Ev::Tempo(us) = e { Some((at, us)) } else { None })).collect();
        ts.sort_by_key(|x| x.0);
        let mut clamped = 0;
        for (at, us) in ts {
            if us == 0 { clamped += 1; continue; }
            let raw = 60e6 / us as f64; let bpm = raw.clamp(BPM_MIN, BPM_MAX); if bpm != raw { clamped += 1; }
            let b = beat(at);
            match tempo.last_mut() { Some(p) if p.beat == b => p.bpm = bpm, _ => tempo.push(TempoPoint { beat: b, bpm, ramp: false }) }
        }
        if clamped > 0 { words.push(format!("{clamped} tempo changes outside {BPM_MIN}..{BPM_MAX} bpm held at the edge")); }
    }
    if tempo.first().map_or(true, |p| p.beat > 0.0) { tempo.insert(0, TempoPoint { beat: 0.0, bpm: 120.0, ramp: false }); }
    tempo.dedup_by(|b, a| a.bpm == b.bpm); // a repeated tempo changes nothing

    // the metre: every time signature on a bar line of the one before
    let mut sig: Vec<(u64, u8, u8)> = raws.iter().flat_map(|t| t.evs.iter().filter_map(|&(at, e)| if let Ev::Sig(n, d) = e { Some((at, n, d)) } else { None })).collect();
    sig.sort_by_key(|x| x.0);
    let mut metre = vec![MetrePoint { beat: 0.0, num: 4, den: 4 }]; let mut odd = 0;
    for (at, n, dd) in sig {
        let (b, num, den) = (beat(at), n as u32, 1u32.checked_shl(dd as u32).unwrap_or(0));
        if !(1..=64).contains(&num) || ![1, 2, 4, 8, 16, 32].contains(&den) { odd += 1; continue; }
        let last = *metre.last().unwrap();
        if last.beat == b { *metre.last_mut().unwrap() = MetrePoint { beat: b, num, den }; continue; }
        let bar = last.num as f64 * 4.0 / last.den as f64; let k = (b - last.beat) / bar;
        if (k - k.round()).abs() > 1e-9 { odd += 1; continue; }
        if (num, den) != (last.num, last.den) { metre.push(MetrePoint { beat: b, num, den }); }
    }
    if odd > 0 { words.push(format!("{odd} time signatures off a bar line or not a metre left out")); }
    if metre.len() > 1 && metre[0].beat == metre[1].beat { metre.remove(0); }

    // the notes: one song track per MIDI track and channel
    let (mut tracks, mut notes) = (vec![], 0usize);
    let (mut zero, mut open_end, mut orphan) = (0, 0, 0);
    let mut ignored: BTreeMap<&str, usize> = BTreeMap::new();
    for (k, raw) in raws.iter().enumerate() {
        struct Chan { bend: i32, range: f64, rpn: (u8, u8) }
        let mut ch: Vec<Chan> = (0..16).map(|_| Chan { bend: 0, range: 200.0, rpn: (127, 127) }).collect();
        // format 1: a track is a track, whatever channels it uses (tuned notes rotate over several); format 0 keeps
        // everything in one track, so there each channel is an instrument of its own
        let grp = |c: u8| if format == 0 { c } else { 0 };
        let mut by_ch: BTreeMap<u8, usize> = BTreeMap::new(); // group -> its index in `mine`
        let mut mine: Vec<(u8, Vec<Note>)> = vec![];
        let mut open: HashMap<(u8, u8), VecDeque<(usize, u64, f64)>> = HashMap::new(); // (ch, key) -> (note index, tick, cents at the on)
        let cents = |c: &Chan| c.bend as f64 / 8192.0 * c.range;
        for &(at, e) in &raw.evs {
            match e {
                Ev::On(c, key, v) => {
                    let ti = *by_ch.entry(grp(c)).or_insert_with(|| { mine.push((c, vec![])); mine.len() - 1 });
                    let ct = cents(&ch[c as usize]); let ns = &mut mine[ti].1;
                    ns.push(Note { id: format!("n{}", ns.len() + 1), beat: beat(at), len: 0.0,
                        hz: a4 * ((key as f64 - 69.0) / 12.0 + ct / 1200.0).exp2(), vel: v as f32 / 127.0, ..Default::default() });
                    open.entry((c, key)).or_default().push_back((ns.len() - 1, at, ct));
                }
                Ev::Off(c, key) => match open.get_mut(&(c, key)).and_then(|q| q.pop_front()) {
                    Some((i, on, _)) => { let n = &mut mine[by_ch[&grp(c)]].1[i]; let d = at.max(on + 1) - on; if at == on { zero += 1; } n.len = d as f64 * per_tick; }
                    None => orphan += 1,
                },
                Ev::Bend(c, v) => {
                    ch[c as usize].bend = v; let now = cents(&ch[c as usize]);
                    if let Some(&ti) = by_ch.get(&grp(c)) {
                        for ((oc, _), q) in open.iter() { if *oc != c { continue; }
                            for &(i, _, c0) in q { let n = &mut mine[ti].1[i]; let off = beat(at) - n.beat;
                                match n.bend.last_mut() { Some(p) if p[0] == off => p[1] = now - c0, _ => n.bend.push([off, now - c0]) } } }
                    }
                }
                Ev::Cc(c, n, v) => { let s = &mut ch[c as usize]; match n {
                    101 => s.rpn.0 = v, 100 => s.rpn.1 = v, 98 | 99 => s.rpn = (127, 127),
                    6 if s.rpn == (0, 0) => s.range = v as f64 * 100.0 + s.range % 100.0,
                    38 if s.rpn == (0, 0) => s.range = (s.range / 100.0).floor() * 100.0 + v as f64,
                    6 | 38 => {}
                    _ => *ignored.entry("controller").or_default() += 1,
                } }
                Ev::Other(s) => *ignored.entry(match s { 0xC0 => "program change", 0xD0 => "channel pressure", 0xA0 => "key pressure", _ => "system exclusive" }).or_default() += 1,
                Ev::Tempo(_) | Ev::Sig(..) => {}
            }
        }
        for ((c, _), q) in &open { for &(i, on, _) in q { open_end += 1;
            mine[by_ch[&grp(*c)]].1[i].len = (raw.end.max(on + 1) - on) as f64 * per_tick; } }
        for (c, mut ns) in mine {
            for n in &mut ns { n.bend.retain(|p| p[0] < n.len); }
            notes += ns.len();
            let base = raw.name.clone().unwrap_or_else(|| if format == 0 { "Channel".into() } else { format!("Track {}", k + 1) });
            let name = if format == 0 { format!("{base} (ch {})", c + 1) } else { base };
            let names: Names = [("en".to_string(), name.clone()), ("ru".to_string(), name)].into_iter().collect();
            tracks.push(Track { id: format!("m{}", tracks.len() + 1), name: names, notes: ns, ..Default::default() });
        }
    }
    if zero > 0 { words.push(format!("{zero} notes of no length given one tick")); }
    if open_end > 0 { words.push(format!("{open_end} notes never released end with their track")); }
    if orphan > 0 { words.push(format!("{orphan} note-offs without a note ignored")); }
    if !ignored.is_empty() { words.push(format!("not part of a song, left out: {}", ignored.iter().map(|(k, n)| format!("{n} {k}")).collect::<Vec<_>>().join(", "))); }
    if notes == 0 { return Err("the file holds no notes".into()); }
    words.insert(0, format!("{} tracks, {notes} notes (format {format}, keys tuned from A4 = {a4} Hz)", tracks.len()));
    Ok(Imported { tempo, metre, tracks, notes, words })
}

// ---------- writing ----------

fn vlq(out: &mut Vec<u8>, mut v: u32) {
    let mut s = [0u8; 4]; let mut n = 0;
    loop { s[n] = (v & 0x7F) as u8; n += 1; v >>= 7; if v == 0 { break; } }
    for i in (0..n).rev() { out.push(s[i] | if i > 0 { 0x80 } else { 0 }); }
}

/// Events of one track: (tick, order at that tick, bytes). Order: 0 set-up, 1 note-off, 2 bend before a note,
/// 3 note-on, 4 a bend inside a note.
fn chunk(mut evs: Vec<(u64, u8, Vec<u8>)>) -> Vec<u8> {
    evs.sort_by_key(|e| (e.0, e.1));
    let mut d = vec![]; let mut t = 0;
    for (at, _, b) in &evs { vlq(&mut d, (at - t) as u32); d.extend_from_slice(b); t = *at; }
    vlq(&mut d, 0); d.extend_from_slice(&[0xFF, 0x2F, 0x00]);
    let mut c = b"MTrk".to_vec(); c.extend_from_slice(&(d.len() as u32).to_be_bytes()); c.extend(d); c
}
fn meta(ty: u8, d: &[u8]) -> Vec<u8> { let mut b = vec![0xFF, ty]; vlq(&mut b, d.len() as u32); b.extend_from_slice(d); b }
fn bend_msg(ch: u8, v: i32) -> Vec<u8> { let v = (v + 8192).clamp(0, 16383) as u16; vec![0xE0 | ch, (v & 0x7F) as u8, (v >> 7) as u8] }

/// Test knobs: `ramp_steps` off writes a ramp as one tempo at its start; `tuned` off drops the notes' deviation.
#[derive(Clone, Copy)]
pub(crate) struct Knobs { pub ramp_steps: bool, pub tuned: bool }

/// Write the song's note tracks that play (mute and solo as in the WAV export) as a format-1 file. `bpm`: the tempo
/// when the song has no tempo points (the scene's); `a4`: the frequency of key 69.
pub fn write(song: &Song, bpm: f64, a4: f64) -> Result<Written, String> { write_with(song, bpm, a4, Knobs { ramp_steps: true, tuned: true }) }

pub(crate) fn write_with(song: &Song, bpm: f64, a4: f64, kn: Knobs) -> Result<Written, String> {
    let tick = |b: f64| (b * PPQ as f64).round().max(0.0) as u64;
    let solo = song.tracks.iter().any(|t| t.solo);
    let (play, out): (Vec<&Track>, Vec<&Track>) = song.tracks.iter().partition(|t| t.kind == TrackKind::Notes && !t.notes.is_empty() && if solo { t.solo } else { !t.mute });
    let mut words = vec![];
    if play.is_empty() { return Err("the song has no notes that play".into()); }
    let skipped: Vec<String> = out.iter().map(|t| format!("«{}»", t.name.get("en").cloned().unwrap_or_else(|| t.id.clone()))).collect();
    if !skipped.is_empty() { words.push(format!("left out (audio, empty, muted or not solo): {}", skipped.join(", "))); }

    // conductor: name, tempo (a ramp in steps that each last as long as the ramp there), metre
    let clock = Clock::new(&song.tempo, bpm);
    let tempo = if song.tempo.is_empty() { vec![TempoPoint { beat: 0.0, bpm, ramp: false }] } else { song.tempo.clone() };
    let end = play.iter().flat_map(|t| t.notes.iter().map(|n| tick(n.beat + n.len))).max().unwrap_or(0);
    let mut c0 = vec![(0, 0, meta(0x03, song.name.get("en").map(|s| s.as_str()).unwrap_or(&song.id).as_bytes()))];
    let us = |t0: u64, t1: u64| { let (b0, b1) = (t0 as f64 / PPQ as f64, t1 as f64 / PPQ as f64);
        let q = ((clock.sec(b1) - clock.sec(b0)) / (b1 - b0) * 1e6).round().clamp(1.0, 16_777_215.0) as u32; q.to_be_bytes()[1..].to_vec() };
    for (i, p) in tempo.iter().enumerate() {
        let a = tick(p.beat); let b = tempo.get(i + 1).map(|n| tick(n.beat)).unwrap_or(a.max(end) + 1);
        if p.ramp && kn.ramp_steps && tempo.get(i + 1).is_some() {
            let mut t = a; while t < b { let n = (t + STEP).min(b); c0.push((t, 1, meta(0x51, &us(t, n)))); t = n; }
        } else if p.ramp && tempo.get(i + 1).is_some() {
            c0.push((a, 1, meta(0x51, &((60e6 / p.bpm).round() as u32).to_be_bytes()[1..])));
        } else { c0.push((a, 1, meta(0x51, &us(a, a.max(b).max(a + 1))))); }
    }
    for m in &song.metre { c0.push((tick(m.beat), 1, meta(0x58, &[m.num as u8, m.den.trailing_zeros() as u8, 24, 8]))); }

    // channels: a track in equal temperament takes one; a tuned track (notes between keys, or bends) a pool to rotate
    let dev = |n: &Note| { let s = 12.0 * (n.hz / a4).log2() + 69.0; let k = s.round(); (k as i64, (s - k) * 100.0) };
    let tuned: Vec<bool> = play.iter().map(|t| kn.tuned && t.notes.iter().any(|n| dev(n).1.abs() > 0.01 || n.bend.iter().any(|p| p[1] != 0.0))).collect();
    let chans: Vec<u8> = (0..16).filter(|&c| c != 9).collect(); // channel 10 is drums by convention
    let plain = tuned.iter().filter(|t| !**t).count(); let ntun = tuned.len() - plain;
    let share = if ntun == 0 { 0 } else { ((chans.len().saturating_sub(plain)) / ntun).max(1) };
    let mut next = 0usize; let mut pools = vec![];
    for &tu in &tuned { let n = if tu { share } else { 1 }; pools.push((0..n).map(|i| chans[(next + i) % chans.len()]).collect::<Vec<u8>>()); next += n; }
    if next > chans.len() { words.push(format!("{} tracks share {} channels: a player that sorts by channel will mix them", play.len(), chans.len())); }
    let need = play.iter().zip(&tuned).filter(|x| *x.1).flat_map(|(t, _)| t.notes.iter().flat_map(|n| { let d = dev(n).1; std::iter::once(d.abs()).chain(n.bend.iter().map(move |p| (d + p[1]).abs())) }))
        .fold(0.0f64, f64::max);
    let range = ((need / 100.0).ceil().max(2.0)).min(24.0); // semitones
    if need > range * 100.0 { words.push(format!("bends beyond {range} semitones held at the edge")); }
    if ntun > 0 { words.push(format!("tuned notes rotate over their own channels, pitch bend range +/-{range} semitones")); }
    let bv = |cents: f64| (cents / (range * 100.0) * 8192.0).round() as i32;

    let (mut chunks, mut count) = (vec![], 0usize);
    let (mut silent, mut outside, mut shared, mut worst, mut expr, mut nested) = (0, 0, 0, 0.0f64, 0, 0);
    for ((t, pool), &tu) in play.iter().zip(&pools).zip(&tuned) {
        let mut ev = vec![(0, 0, meta(0x03, t.name.get("en").map(|s| s.as_str()).unwrap_or(&t.id).as_bytes()))];
        if tu { for &c in pool { for (n, v) in [(101u8, 0u8), (100, 0), (6, range as u8), (38, 0), (101, 127), (100, 127)] { ev.push((0, 0, vec![0xB0 | c, n, v])); } } }
        // per channel: the tick its last note ends, its bend now, when it was last taken
        let mut st: Vec<(u64, i32, u64)> = pool.iter().map(|_| (0, 0, 0)).collect();
        let mut ns: Vec<&Note> = t.notes.iter().collect(); ns.sort_by(|a, b| a.beat.total_cmp(&b.beat));
        let mut held: HashMap<(u8, i64), Vec<u64>> = HashMap::new(); // the ends of the notes sounding per channel and key
        for n in ns {
            let (key, d) = dev(n); let d = if tu { d } else { 0.0 };
            if !(0..=127).contains(&key) { outside += 1; continue; }
            let (on, off) = { let on = tick(n.beat); (on, tick(n.beat + n.len).max(on + 1)) };
            let v = (n.vel * 127.0).round().clamp(0.0, 127.0) as u8; if v == 0 { silent += 1; }
            if !n.expr.is_empty() { expr += 1; }
            let want = bv(d);
            let ci = if !tu { 0 } else {
                (0..pool.len()).filter(|&i| st[i].0 <= on).min_by_key(|&i| (st[i].1 != want, st[i].2))
                    .unwrap_or_else(|| { shared += 1; (0..pool.len()).min_by_key(|&i| st[i].0).unwrap() })
            };
            let c = pool[ci];
            if tu && st[ci].1 != want {
                if st[ci].0 > on { worst = f64::max(worst, ((want - st[ci].1) as f64 / 8192.0 * range * 100.0).abs()); }
                else { ev.push((on, 2, bend_msg(c, want))); st[ci].1 = want; }
            }
            ev.push((on, 3, vec![0x90 | c, key as u8, v.max(1)]));
            if tu {
                let mut pts: Vec<(u64, i32)> = vec![]; // one bend a tick (the last), none at or after the note's end
                for p in &n.bend { let at = tick(n.beat + p[0]).max(on); if at >= off { break; }
                    let b = bv(d + p[1]); match pts.last_mut() { Some(l) if l.0 == at => l.1 = b, _ => pts.push((at, b)) } }
                for &(at, b) in &pts { ev.push((at, 4, bend_msg(c, b))); }
                if let Some(l) = pts.last() { st[ci].1 = l.1; }
            }
            ev.push((off, 1, vec![0x80 | c, key as u8, 64]));
            let h = held.entry((c, key)).or_default(); h.retain(|&e| e > on); if h.iter().any(|&e| e > off) { nested += 1; } h.push(off);
            st[ci].0 = st[ci].0.max(off); st[ci].2 = on; count += 1;
        }
        chunks.push(chunk(ev));
    }
    if silent > 0 { words.push(format!("{silent} silent notes written at velocity 1 (0 would end the note)")); }
    if outside > 0 { words.push(format!("{outside} notes outside the 128 keys left out")); }
    if shared > 0 { words.push(format!("{shared} tuned notes shared a sounding channel: up to {worst:.1} cents off")); }
    if nested > 0 { words.push(format!("{nested} notes start and end inside a note of the same key on the same channel: a reader pairs offs first in, first out, so their lengths may swap")); }
    if expr > 0 { words.push(format!("the per-note expression of {expr} notes is not written")); }
    let mut bytes = b"MThd".to_vec();
    for x in [6u32.to_be_bytes().to_vec(), 1u16.to_be_bytes().to_vec(), ((chunks.len() + 1) as u16).to_be_bytes().to_vec(), PPQ.to_be_bytes().to_vec()] { bytes.extend(x); }
    bytes.extend(chunk(c0)); for c in chunks { bytes.extend(c); }
    words.insert(0, format!("{} tracks, {count} notes (format 1, {PPQ} ticks a beat, A4 = {a4} Hz)", play.len()));
    Ok(Written { bytes, tracks: play.len(), notes: count, words })
}

#[cfg(test)]
mod tests {
    use super::*;
    use hs_model::{Clip, TrackKind};

    fn file(format: u16, ppq: u16, tracks: &[&[u8]]) -> Vec<u8> {
        let mut b = b"MThd".to_vec(); b.extend(6u32.to_be_bytes()); b.extend(format.to_be_bytes()); b.extend((tracks.len() as u16).to_be_bytes()); b.extend(ppq.to_be_bytes());
        for t in tracks { b.extend(b"MTrk"); b.extend((t.len() as u32).to_be_bytes()); b.extend_from_slice(t); }
        b
    }
    fn cents(a: f64, b: f64) -> f64 { 1200.0 * (a / b).log2() }

    #[test]
    fn a_hand_assembled_file_reads_as_the_specification_says() {
        // format 0, 96 ticks a beat: running status, a note-on of velocity 0 as its off, a sysex, a program change,
        // a bend of +2048 (= +50 cents at the default +/-2 semitones), a 2-byte delta (0x81 0x40 = 192), a 2nd channel
        let t: &[u8] = &[0x00, 0xFF, 0x03, 4, b'L', b'e', b'a', b'd', 0x00, 0xFF, 0x51, 3, 0x07, 0xA1, 0x20, 0x00, 0xFF, 0x58, 4, 3, 2, 24, 8,
            0x00, 0x90, 60, 100, 0x00, 64, 80, 0x60, 60, 0x00, 0x00, 0xF0, 3, 1, 2, 0xF7, 0x30, 0x80, 64, 64, 0x00, 0xC0, 5,
            0x00, 0xE0, 0x00, 0x50, 0x00, 0x90, 67, 127, 0x81, 0x40, 0x80, 67, 0, 0x00, 0x91, 48, 64, 0x60, 0x81, 48, 0, 0x00, 0xFF, 0x2F, 0];
        let m = read(&file(0, 96, &[t]), 440.0).unwrap();
        assert_eq!(m.tempo, vec![TempoPoint { beat: 0.0, bpm: 120.0, ramp: false }]);
        assert_eq!(m.metre, vec![MetrePoint { beat: 0.0, num: 3, den: 4 }]);
        assert_eq!(m.tracks.len(), 2); assert_eq!(m.notes, 4);
        assert_eq!(m.tracks[0].name["en"], "Lead (ch 1)"); assert_eq!(m.tracks[1].name["en"], "Lead (ch 2)");
        let n = &m.tracks[0].notes;
        let hz = |k: f64, c: f64| 440.0 * ((k - 69.0) / 12.0 + c / 1200.0).exp2();
        let want = [(0.0, 1.0, hz(60.0, 0.0), 100), (0.0, 1.5, hz(64.0, 0.0), 80), (1.5, 2.0, hz(67.0, 50.0), 127)];
        for (n, w) in n.iter().zip(want) {
            assert_eq!((n.beat, n.len, n.vel), (w.0, w.1, w.3 as f32 / 127.0)); assert!(cents(n.hz, w.2).abs() < 1e-9, "{} vs {}", n.hz, w.2);
        }
        let c2 = &m.tracks[1].notes[0]; assert_eq!((c2.beat, c2.len), (3.5, 1.0)); assert!(cents(c2.hz, hz(48.0, 50.0)).abs() > 49.0, "a bend on channel 1 must not reach channel 2");
        assert!(cents(c2.hz, hz(48.0, 0.0)).abs() < 1e-9);
        assert!(m.words.iter().any(|w| w.contains("1 program change") && w.contains("1 system exclusive")), "{:?}", m.words);
    }

    #[test]
    fn a_broken_file_is_refused_in_words() {
        let ok: &[u8] = &[0x00, 0x90, 60, 100, 0x10, 0x80, 60, 0];
        assert!(read(b"RIFF....", 440.0).unwrap_err().contains("not a MIDI file"));
        assert!(read(&file(2, 96, &[ok]), 440.0).unwrap_err().contains("format 2"));
        let mut cut = file(1, 96, &[ok]); cut.truncate(cut.len() - 3);
        assert!(read(&cut, 440.0).unwrap_err().contains("ends inside"));
        assert!(read(&file(1, 96, &[&[0x00, 60, 100]]), 440.0).unwrap_err().contains("without a status byte"));
        assert!(read(&file(1, 96, &[&[0xFF, 0xFF, 0xFF, 0xFF, 0x7F, 0x90, 60, 100]]), 440.0).unwrap_err().contains("longer than 4 bytes"));
        assert!(read(&file(1, 96, &[&[0x00, 0x90, 60, 0x90]]), 440.0).unwrap_err().contains("where a data byte belongs"));
        assert!(read(&file(1, 96, &[&[0x00, 0xF2, 0, 0]]), 440.0).unwrap_err().contains("does not belong"));
        assert!(read(&file(1, 96, &[&[0x00, 0xFF, 0x2F, 0]]), 440.0).unwrap_err().contains("no notes"));
        assert!(read(&file(1, 96, &[ok]), 440.0).is_ok(), "CONTROL: the same file whole reads");
    }

    fn song() -> Song {
        let names = |s: &str| [("en".to_string(), s.to_string())].into_iter().collect();
        let n = |id: usize, beat: f64, len: f64, hz: f64, v: u8| Note { id: format!("n{id}"), beat, len, hz, vel: v as f32 / 127.0, ..Default::default() };
        let et = |k: f64| 440.0 * ((k - 69.0) / 12.0).exp2();
        let edo = |k: f64| 261.625565 * (k / 31.0).exp2();
        // 12-note keys, a key struck again while it still sounds
        let keys = vec![n(1, 0.0, 2.0, et(60.0), 100), n(2, 1.0, 1.5, et(60.0), 64), n(3, 1.25, 3.0, et(67.0), 127), n(4, 9.0, 1.0, et(72.0), 1)];
        // 31 to the octave, four at once, one bending
        let mut tuned = vec![];
        for (i, k) in [0.0, 10.0, 18.0, 31.0, 3.0, 13.0, 21.0, 28.0].iter().enumerate() { tuned.push(n(i + 1, (i / 4) as f64 * 4.0 + 0.5 * (i % 4) as f64, 3.0, edo(*k), 90)); }
        tuned[2].bend = vec![[0.5, 30.0], [1.0, -20.0], [1.0625, -21.5]];
        let tr = |id: &str, notes: Vec<Note>| Track { id: id.into(), name: names(id), set: "main".into(), notes, ..Default::default() };
        let mut muted = tr("muted", vec![n(1, 0.0, 1.0, et(50.0), 90)]); muted.mute = true;
        let audio = Track { id: "a1".into(), kind: TrackKind::Audio, clips: vec![Clip { id: "c1".into(), media: "x.wav".into(), ..Default::default() }], ..Default::default() };
        Song { id: "s".into(), name: names("Round trip"),
            tempo: vec![TempoPoint { beat: 0.0, bpm: 100.0, ramp: true }, TempoPoint { beat: 8.0, bpm: 140.0, ramp: false }],
            metre: vec![MetrePoint { beat: 0.0, num: 4, den: 4 }, MetrePoint { beat: 8.0, num: 3, den: 4 }],
            tracks: vec![tr("keys", keys), tr("tuned", tuned), muted, audio], ..Default::default() }
    }

    /// The worst timing (s) and pitch (cents) differences between the song and the file read back.
    fn compare(s: &Song, m: &Imported) -> (f64, f64, f64) {
        let (c0, c1) = (Clock::new(&s.tempo, 120.0), Clock::new(&m.tempo, 120.0));
        let (mut t, mut p, mut b) = (0.0f64, 0.0f64, 0.0f64);
        for (a, r) in s.tracks.iter().filter(|t| t.id == "keys" || t.id == "tuned").zip(&m.tracks) {
            assert_eq!(a.notes.len(), r.notes.len());
            let mut x: Vec<&Note> = a.notes.iter().collect(); x.sort_by(|p, q| (p.beat, p.hz).partial_cmp(&(q.beat, q.hz)).unwrap());
            let mut y: Vec<&Note> = r.notes.iter().collect(); y.sort_by(|p, q| (p.beat, p.hz).partial_cmp(&(q.beat, q.hz)).unwrap());
            for (a, r) in x.iter().zip(&y) {
                assert_eq!((a.beat, a.len), (r.beat, r.len), "beats on ticks come back exactly");
                assert_eq!((a.vel * 127.0).round().max(1.0), (r.vel * 127.0).round());
                // the allowance per note: every tempo step rounds to a whole microsecond a beat (0.5 us/beat at most)
                t = t.max((c1.sec(a.beat) - c0.sec(a.beat)).abs() - 0.5e-6 * a.beat);
                p = p.max(cents(r.hz, a.hz).abs());
                assert_eq!(a.bend.len(), r.bend.len());
                for (u, v) in a.bend.iter().zip(&r.bend) { assert_eq!(u[0], v[0]); b = b.max((u[1] - v[1]).abs()); }
            }
        }
        (t, p, b)
    }

    #[test]
    fn a_song_comes_back_from_its_file_within_the_formats_steps() {
        let s = song(); s.check().unwrap();
        let w = write(&s, 120.0, 440.0).unwrap();
        assert_eq!((w.tracks, w.notes), (2, 12));
        assert!(w.words.iter().any(|x| x.contains("«muted»") && x.contains("«a1»")), "{:?}", w.words);
        assert!(w.words.iter().any(|x| x.contains("+/-2 semitones")), "{:?}", w.words);
        let m = read(&w.bytes, 440.0).unwrap();
        assert_eq!(m.metre, s.metre); assert_eq!(m.tracks.len(), 2);
        assert_eq!(m.tracks[1].name["en"], "tuned");
        let (t, p, b) = compare(&s, &m);
        // pitch: half a bend step at +/-2 semitones = 200/16384 cents; a bend inside a note: two roundings
        let step = 200.0 / 8192.0;
        eprintln!("[smf] timing beyond the allowance {t:e} s, pitch {p:.5} cents (allowed {:.5}), bend {b:.5} (allowed {step:.5})", step / 2.0);
        assert!(t <= 1e-9, "timing beyond the microsecond rounding by {t} s");
        assert!(p <= step / 2.0 + 1e-9, "pitch {p} cents");
        assert!(b <= step + 1e-9, "bend {b} cents");
        // CONTROLS: a ramp written as one tempo, and tuned notes snapped to keys, must both be caught
        let r = read(&write_with(&s, 120.0, 440.0, Knobs { ramp_steps: false, tuned: true }).unwrap().bytes, 440.0).unwrap();
        let ct = compare(&s, &r).0; eprintln!("[smf] CONTROL ramp as one tempo: {ct:.4} s off"); assert!(ct > 1e-3, "CONTROL: the ramp's timing went unnoticed");
        let mut s2 = s.clone(); for t in &mut s2.tracks { for n in &mut t.notes { n.bend.clear(); } }
        let r = read(&write_with(&s2, 120.0, 440.0, Knobs { ramp_steps: true, tuned: false }).unwrap().bytes, 440.0).unwrap();
        let cp = compare(&s2, &r).1; eprintln!("[smf] CONTROL tuning dropped: {cp:.2} cents off"); assert!(cp > 10.0, "CONTROL: the tuning went unnoticed");
        // more notes at once than the tuned track has channels: written, and said
        let mut s3 = s.clone(); let t = &mut s3.tracks[1];
        for i in 0..20 { t.notes.push(Note { id: format!("x{i}"), beat: 20.0, len: 1.0, hz: 300.0 + 7.3 * i as f64, ..Default::default() }); }
        let w3 = write(&s3, 120.0, 440.0).unwrap();
        assert!(w3.words.iter().any(|x| x.contains("shared a sounding channel")), "{:?}", w3.words);
        // a key struck again inside its own note, ending first: MIDI can't say which off is whose - said in words
        assert!(!w.words.iter().any(|x| x.contains("lengths may swap")), "CONTROL: the plain overlap is no warning");
        let mut s4 = s.clone(); s4.tracks[0].notes[1].len = 0.5;
        assert!(write(&s4, 120.0, 440.0).unwrap().words.iter().any(|x| x.contains("1 notes start and end inside")));
    }
}
