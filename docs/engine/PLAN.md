# ENGINE — the new audio engine and the constructor architecture (PLAN ONLY, ENGINE-0, 2026-12-18)

Written for: the founder (the Russian summary right below) and every later session of the ENGINE track (the rest, in English).
No code was changed by this plan. Every decision marked ⛳ was the founder's (2026-12-18); every one marked ▶ is this plan's
recommendation, open to the founder's veto. Facts checked on the web on 2026-12-18 are marked (web).

## Коротко для основателя (по-русски)

- **Что строим.** Новый звуковой движок и новую основу программы-конструктора. Человек сам собирает тембры, цепочки эффектов в
  любом порядке и на что угодно (слой, тембр, группу, мастер), вешает на один жест сколько угодно тембров, каждый со своей октавой,
  и связывает любое движение руки с любой ручкой. Плюс лупер, запись звука, аудиодорожки с редактором, MIDI и проекты-файлы,
  к которым можно вернуться.
- **Главное решение.** Движок — одна библиотека на **Rust**. Работает в трёх оболочках: программа для компьютера (главная),
  плагин для Ableton и других (VST3 и CLAP), браузер (облегчённая сборка того же кода — если не мешает качеству).
  Почему Rust, а не C++: компилятор Rust сам ловит ошибки памяти и потоков, а в звуковом коде, который пишет ИИ, именно такие
  ошибки дают редкие щелчки и падения программы внутри Ableton. Скорость одинаковая. Я пишу на обоих; для этой задачи Rust надёжнее.
- **Интерфейс один на всех.** Наш веб-интерфейс (как сегодня) показывается внутри окна программы, внутри плагина и в браузере.
  Камера и руки работают так же, как сейчас (тот же код распознавания), а звук считает новый движок.
- **Скорость.** Все ядра процессора, ускоряющие команды процессора с выбором на лету (ваш i5-3210M без AVX2 — тоже работает),
  ничего лишнего во время игры, только звучащие голоса. Цель: ваш ноутбук держит живую игру с запасом.
- **Качество.** Генераторы без «грязи» на высоких нотах в любом строе, фильтры уровня лучших аналоговых моделей, перегруз
  с повышенной частотой расчёта, плавные ручки без щелчков. Со старым звуком не сравниваем (ваше решение): меряем качество
  объективно и сравниваем новый движок с самим собой, чтобы не испортить то, что уже хорошо.
- **Этапы** (каждый даёт рабочую вещь): E0 инструменты и проверки рисков → E1 основа обработки звука → E2 голоса и первые
  отличные тембры → E3 цепочки эффектов, шины, микшер → E4 проект, файлы, пресеты → E5 программа для компьютера, руки и
  назначения → E6 конструктор тембров → E7 песня: лупер, запись, MIDI → E8 аудиодорожки и редактор → E9 плагин → E10 браузер
  → E11 установщики и выпуск.
- **Нужно от вас** (§14): решение про ASIO (драйвер Steinberg для минимальной задержки на Windows: бесплатная лицензия Steinberg,
  но не наша обычная MIT); есть ли у вас Ableton для проверки плагина; позже — Mac и подпись программы (платные).
- Full, Night, Light и Space эта работа не меняет. Всё новое — в своих папках (`engine/`, `apps/studio/`).

---

## 0. Where we start from (facts, 2026-12-18)

- **Today's engine** = Web Audio inside the browser (`core/audio.js` + its render copy, stateless timbre and effect modules in
  `core/modules/**`, our own worklets: KS string, dynamics, freeze reader). It works and stays for Full, Night, Light and Space.
- **What the old plans decided** (kept, reused here): the foundation plan of 2026-10-14 (`archive/HANDOFF-history.md` «STAGE 3 —
  FOUNDATION PLAN»): §4 contracts (effect passport, timbre engine type + timbre record, engine commands with explicit time, mapping
  source → destination, gesture layer, hand source, input/output devices, track types, clock, commands, file envelope), §5 engine
  strategy (Rust → WASM, effects first, deterministic, the same code live and offline), §5.5 published methods; the timbre builder
  idea (`docs/full/BACKLOG.md` §7.13), own versioned timbre format (`docs/core/BACKLOG.md` §7.3, §7.4), effect chains per track /
  timbre / finger (§7.14), the Dynamics rules (own code, zero lookahead, deterministic).
- **What changes now** (⛳ the founder, 2026-12-18): native first (not browser-bound; the browser is one host if it does not cap
  quality); a desktop app AND a DAW plugin (Ableton) AND the browser; speed first, a big engine is fine; **no A/B against today's
  sound** — the old engine is not a reference; the audio-track editor, files and projects are part of the base from day one.
  REVIEW-1 (`docs/review/4-strategy.md`) had shelved the Rust core; this is the founder's new decision over it.
- **The founder's laptop** (the development machine and the speed floor): Intel Core i5-3210M (Ivy Bridge, 2012), 2 cores /
  4 threads, SSE4.2 + AVX, **no AVX2, no FMA**; 16 GB RAM; Windows 10; Intel HD 4000. No Rust toolchain yet; a Visual Studio
  Installer is present, no build tools. Disk: C 165 GB free, D 115 GB free.

## 1. Goals and non-goals

**Goals (in order).** G1 Flexibility: everything is a user-built structure (timbres, layers, chains, buses, mappings), changed
while playing without clicks. G2 Sound quality at the level of the best commercial synths and effects. G3 Speed: the lowest CPU
per voice and per effect we can reach; a heavy binary is acceptable. G4 One engine in every host (desktop app, VST3/CLAP plugin,
browser), the same sound in each. G5 A working instrument: projects saved and reopened, audio tracks, recording, MIDI, export.
G6 Every feature Full has or plans plugs into this base without rework (§12 maps them).

**Non-goals for now.** Phones (⛳ not a target for this product); body pose; co-play; a server; third-party code plug-ins.
The sampler, granular, convolution and physical models are designed for (their sockets exist from E2/E3) but built later.

## 2. The decision: Rust (▶)

| | Rust | C++ |
|---|---|---|
| Real-time safety | data races and use-after-free stopped by the compiler; `unsafe` only in small audited spots | undefined behaviour shows up as rare clicks or a crash inside the person's DAW |
| Speed / SIMD | LLVM, equal; explicit SIMD with runtime dispatch | equal |
| Build | `rustup` + `cargo`: one tool for native, WASM, tests, benchmarks | CMake + per-platform toolchains; Emscripten for the web |
| Browser | `wasm32-unknown-unknown` first-class, no glue library | Emscripten (large; its worklet mode wants SharedArrayBuffer) |
| Plugin | VST3 via the MIT `vst3` bindings (coupler-rs) over the now-MIT SDK (web); CLAP via `clap-sys` (MIT/Apache); our own thin wrapper (no GPL `vst3-sys`, web: nih-plug's VST3 export is GPL through it) | native SDKs; JUCE only with a paid licence (rule #32); iPlug2 permissive |
| Desktop shell | Tauri (MIT/Apache) — our web UI in the system webview, Rust behind it | a webview or a native toolkit |
| Licences of the ecosystem | mostly MIT/Apache (cpal, midir, wry, Tauri, hound) | mixed |

**Why Rust, in one line:** the riskiest bugs in this kind of software (threads, memory on the audio thread) are the ones Rust's
compiler stops before they reach a player, and that matters most when an AI writes most of the code. Which one I write better:
I write both well; Rust's checks make my mistakes visible at build time instead of in a concert. **C++ is allowed only for small
permissive third-party pieces** linked through `cc` (e.g. a header-only time-stretch library, the MTS-ESP client), each in the
licence register.

**Facts behind it (web, 2026-12-18).** The VST3 SDK is MIT since 3.8 (Oct 2025; the GPL and proprietary options are gone).
The `vst3` crate (coupler-rs) is MIT/Apache and needs the SDK supplied separately; `vst3-sys` is GPLv3 → not used. Ableton Live 12
loads VST3 (Windows, macOS) and AU (macOS); no official CLAP support found → **VST3 is the format for Ableton**, CLAP for Bitwig,
Reaper and others. The ASIO SDK is GPLv3 or Steinberg's proprietary licence (since Oct 2025) → a founder decision (§14). Ableton
Link is GPL-2+ or a separate licence from Ableton → later, by request. MTS-ESP (the cross-plugin microtuning standard) is 0BSD
(repo label; verify the file at E9). Signalsmith Stretch (time-stretch / pitch-shift, header-only C++) is MIT.

## 3. The architecture in plain words

Seven parts; dependencies point down only.

```
 UI (one web UI: browser · desktop webview · plugin webview)      hands (MediaPipe in the UI, today's code)
        │ commands, intents ▼                ▲ meters, scopes, state
 HOST LAYER  (per shell: desktop app · plugin · browser worklet)   — devices, threads, files, IPC
        │
 SESSION (Rust): project model · transport & song player · recorder · mapping resolver · undo/journal
        │ engine commands (explicit sample time)
 ENGINE (Rust): voice engine · graph runtime (chains, buses, mixer) · media player (clips) · safety
        │
 DSP KERNELS (Rust, no allocation, SIMD): oscillators · filters · envelopes · effects · resamplers · analysis
        │
 MODEL (Rust + JSON formats): ids, passports, timbre/chain/layer/mapping/project records, tunings, migrations
```

1. **Model** — the data: every record a person can make (timbre, chain, layer set, mapping, tuning, mode, project) as a versioned
   file with a permanent id (rule #37). Pure: no threads, no audio. Shared by every layer; the UI reads the same JSON.
2. **DSP kernels** — the sound-making building blocks. Pure functions over preallocated state; no allocation, no locks, no I/O.
3. **Engine** — runs a COMPILED graph per audio block: voices, chains, buses, mixer, clips, master safety. Knows sample time only.
4. **Session** — the musician's world above the engine: the project, transport and tempo map, the song player (tracks → engine
   commands, sample-accurate), the recorder, the mapping resolver (hands/MIDI → notes and parameter values), undo and the journal.
   Runs in Rust beside the engine (not in the UI), so playback is sample-accurate and identical when rendered offline.
5. **Host layer** — one per shell: the audio device and MIDI (desktop), the DAW's callbacks (plugin), the AudioWorklet (browser);
   threads; files; the bridge to the UI.
6. **UI** — one web UI for all three shells, plus the hand tracker (today's MediaPipe code) which turns hands into intents.
7. **Tests and tools** — kernel measurements, golden renders, benchmarks, fuzzing, plugin validators (§11).

## 4. The constructor model (what a person builds)

Everything below is DATA in the model; the engine only executes it. One document → the screen, the saved file, live playing,
offline render and export.

**4.1 Timbre** = a VOICE GRAPH + a timbre-level part.
- Voice graph (duplicated per sounding note): sources (VA oscillators with unison, wavetable, FM operators, noise, later KS /
  waveguide / modal / sampler / granular) → shapers → up to two filters (serial / parallel / split) → amp; modulators per voice
  (≥ 4 envelopes, ≥ 3 LFOs, key / velocity / per-note expression, random per note); a modulation matrix (any source → any
  parameter, depth, curve, via-source).
- Timbre-level part (one per timbre, after its voices are summed): its own effect chain (optional), global LFOs, macros (8
  «character» knobs, §7.13 level 1).
- Metadata: id, version, name per language, author, licence, tags, golden render reference.

**4.2 Layer** = a timbre placed somewhere: timbre id + transpose (octaves, semitones, or tuning steps) + fine cents + level + pan
+ key/velocity range + its own optional chain + its sends. A **layer set** is several layers sounding together.

**4.3 Trigger → layer set.** Any trigger (a pinch thumb+little finger of the left hand, a zone, a MIDI note range, a MIDI channel)
plays a layer set — e.g. three timbres, each in its octave. Layer sets are reusable and named.

**4.4 Chains, buses and routing.** A chain = an ordered list of effect modules, any order, any length; it can sit on a layer, a
timbre, a GROUP (a bus several layers / timbres / tracks feed), a track, a return (send effects: one shared reverb with per-source
send amounts), or the master. Buses feed buses (groups of groups). Side-chain inputs (ducking: the backing yields to the solo
hand). Parallel branches inside a chain (dry/wet split, multiband) as a «split» node. The resolver policy of §7.14 (a live chain
bound to the timbre OR to the finger) is a field of the layer set.

**4.5 Parameters and modulation.** Every parameter of every module has a passport (id, unit, range, curve, default, smoothing,
scope voice/timbre/chain, cost) — today's `FX_FACTORY` shape, generalised. Values are normalised 0..1 at every boundary (UI,
mappings, automation, files). A parameter's value = its BASE (one writer at a time: the hand, a recording, automation or the fixed
value — rule #29 carries over) + the sum of MODULATIONS (depth × source). Smoothing per passport; no zipper noise.

**4.6 Mappings** (the foundation plan §4.5, kept): sources (hand features per finger and per hand, expression channels, MIDI CC,
MPE dimensions, audio follower, LFOs, macros) → destinations (any parameter path, a layer's level, a send, a macro) with mode
abs / rel / mod, range, curve, invert, smoothing, gate. Gestures → ACTIONS (play a layer set, switch a preset, looper commands,
transport, arm, undo). Mappings are setup data (presets), not song data.

**4.7 The song** (project): tempo and metre maps; tracks of three kinds — NOTE tracks (events with per-note values and the layer
set that played them), AUDIO tracks (clips over media files), AUTOMATION (lanes per parameter path); takes; sections; the mixer
(tracks → groups → master, sends, returns); the arrangement. Note events store pitch as (tuning view id, step, octave) AND the
resolved frequency for the engine (rule #7's frozen view principle, rule #2).

## 5. The engine (runtime design)

**5.1 One process call, sample-accurate.** `process(block, events, transport)`: the host's buffer (any size) is cut into fixed
internal sub-blocks (▶ 32 frames) and at every event's exact frame. Control signals (envelopes, LFOs, smoothing) are computed
per sub-block and interpolated per sample; audio-rate modulation where a parameter declares it (FM, filter FM, pitch).

**5.2 Compiled graphs, swapped live.** The person's structure (voice graphs, chains, buses) is compiled OFF the audio thread
into a flat program: nodes in topological order, every buffer preallocated, every parameter resolved to a slot. The new program
is handed over through a lock-free queue and swapped at a block boundary; structural changes crossfade (▶ 10–20 ms) so nothing
clicks; parameter changes never recompile. The old program is freed off the audio thread. Feedback loops are legal only through
an explicit delay node (compile refuses others) — the guard against user graphs that explode.

**5.3 Voices.** Per-timbre voice pools, preallocated (▶ default 32 per timbre, adjustable; a global cap with fair stealing).
Only SOUNDING voices are processed (today's native pools compute in silence — gone). Modes: poly, mono, legato, glide, unison
(up to 16 per note, detune/spread/phase). **Voices are processed in SIMD lanes** (4 voices per AVX/SSE register, 8 with AVX2):
the voice graph runs on 4–8 voices at once — the biggest single speed win for polyphony. Every note has a NOTE ID and per-note
expression (pitch bend, pressure, timbre, plus our hand dimensions) from its first sample — MPE-native.

**5.4 Pitch.** Frequencies are f64 Hz computed by the model's tuning layer (port of `core/pure` + `scales.js` pricing, proven
bit-exact against the JS by a data row, §11); oscillator phase accumulators f64 → exact intonation in any tuning; no MIDI-note
assumption anywhere (rule #2 holds). MTS-ESP client in the plugin (follow a host-wide tuning) and Scala `.scl`/`.kbm`.

**5.5 Threads.** Native: one real-time audio thread + a real-time worker pool (▶ cores − 1) that renders independent branches
(timbres, tracks, buses) in parallel and joins before the mix; no allocation, no locks, no syscalls inside; work is split only
when it pays (on 2 cores the pool mostly idles). Non-real-time threads: the graph compiler, disk streaming (prefetch), recording
writer, analysis for the UI, offline renders (freeze, bounce, export — faster than real time on all cores). Browser: one audio
thread (no pool) — the browser edition is the light tier (§9).

**5.6 Numerics and SIMD.** f32 audio; f64 where error accumulates (phases, coefficient design, long delays, time). Flush-to-zero /
denormals-are-zero on the audio thread. SIMD with RUNTIME DISPATCH: SSE4.2 baseline, AVX (the founder's laptop), AVX2+FMA (most
machines since 2015), NEON (Apple silicon); WASM SIMD128 in the browser. One scalar reference path per kernel for tests.

**5.7 Master safety (always on).** Per-bus NaN/Inf guard (a bad node is reset, the event logged), DC blocker, the master limiter
(true-peak with oversampling, ceiling −1 dBTP; our own, zero added latency in the live path — rule #4's spirit), start-up fade,
panic (all notes off, tails cut), a feedback-loop guard. Protects ears and speakers whatever a person builds.

**5.8 Latency.** The engine adds zero latency in the live path; a module with lookahead declares it and the mixer compensates
(plugin-delay compensation, PDC) for tracks; live monitoring never waits. Desktop audio: WASAPI (shared low-latency and exclusive)
from E0; ASIO by the founder's decision (§14); CoreAudio on macOS. Target: 64–128-frame buffers at 48 kHz on the founder's laptop.

**5.9 Engine ↔ outside.** Commands in (note on/set/off with note id and values, parameter base, modulation depth, program swap,
clip play, transport) through a lock-free single-producer ring; telemetry out (meters, scopes, voice activity, CPU per module,
limiter reduction) through another, read by the UI at frame rate. The same message set in every host (native: shared memory;
browser: MessagePort, or a SharedArrayBuffer ring when cross-origin isolated).

## 6. Sound quality (the methods; all written by us from published work — rule #32)

- **Oscillators.** VA: PolyBLEP/PolyBLAMP for saw, square, PWM, triangle; minBLEP for hard sync; through-zero FM. Wavetables:
  mip-mapped band-limited tables per octave, crossfaded, morph across frames without clicks. FM: 4–6 operators, any algorithm,
  feedback, oversampled 2× where indexes are high. Noise: white/pink/brown, seeded per note. Alias-free in any tuning and pitch.
- **Filters.** Zero-delay-feedback (TPT) state-variable (LP/BP/HP/notch/peak/shelf, morph), ladder 2/4-pole with in-loop
  saturation (2× oversampled), diode / Sallen-Key characters later, comb, formant. Audio-rate cutoff modulation without zipper.
- **Nonlinear stages** (drive, saturation, wavefolder, waveshaper): antiderivative anti-aliasing (ADAA) + 2×–8× polyphase
  oversampling (half-band IIR/FIR) per module quality setting.
- **Envelopes and LFOs.** Curved segments (any curve, not only exponential), loopable multi-stage envelopes, tempo-synced LFOs
  with phase per note or free, smooth random.
- **Effects, first batch.** Reverb: FDN (Jot), plate (Dattorro) — both modulated, both deterministic; delays (tempo-sync,
  ping-pong, tape-style modulation and saturation, filtered feedback); chorus / ensemble / flanger / phaser; EQ (parametric,
  shelves, cut filters; linear-phase as an option with declared latency); dynamics (compressor with side-chain, limiter, gate,
  transient shaper — today's Dynamics rules: own code, zero lookahead where possible, deterministic); saturation / distortion;
  stereo tools. Later: convolution (partitioned FFT), pitch shifter, granular delay, vocoder, multiband.
- **Resampling and media.** Polyphase windowed-sinc sample-rate conversion (clips, sampler); time-stretch / pitch-shift for
  audio clips via Signalsmith Stretch (MIT) first, our own later if needed.
- **Determinism.** Fixed summing order, seeded randomness per note and per lane → the same project renders the same samples
  live, offline, in the plugin and in the browser (the browser within its tier).
- **Quality is MEASURED** (§11): aliasing level, noise floor, THD, frequency response, pitch accuracy in cents, envelope timing,
  CPU. ⛳ No comparison with today's engine.

## 7. Session: song, recording, audio tracks, files

**7.1 Transport and time.** The engine has no clock; time is given by the host: in the desktop app our transport (tempo and metre
maps, loop brace), in the plugin the DAW's. One clock module converts beats ↔ samples (rule #35's single door carries over).
Sync: host transport (plugin), MIDI Clock in/out (desktop), Ableton Link later (licence, §14).

**7.2 Song player.** Runs in Rust on the audio thread's schedule: note tracks → engine note commands, automation lanes →
parameter bases, audio tracks → clip playback; chase (notes that started before the play point), loop/brace seams without cuts
(rule #20's spirit). Offline render = the same player driven faster than real time on worker threads → freeze, bounce in place,
stems, export.

**7.3 Recording.** Hands and MIDI produce intents with a capture timestamp; the recorder places them by the clock minus the
measured input latency (tap-along test, Q11 of 2026-10-14); a take merges into an armed track or makes a new one; values, not
movements (Q12). Audio recording: the input stream → a lock-free ring → a disk writer thread (WAV/FLAC), monitoring with zero
added latency, punch in/out, loop takes and comping.

**7.4 Audio tracks and the editor.** Non-destructive: a clip = (media file id, source range, position, gain, fades, stretch,
pitch, reverse) — edits are instructions, media files are never rewritten. Disk streaming with prefetch (large files never fully
in RAM); waveform peak files built in the background and cached; sample-rate conversion on the fly; crossfades between clips;
consolidate/bounce creates a new media file. The note editor (today's piano roll + automation) works on the same model.

**7.5 The project on disk.** A project is a FOLDER: `project.hsong` (JSON, versioned, ids, stable key order), `media/` (imported
and recorded audio), `cache/` (peaks, frozen renders — deletable, rebuilt), `history/` (the command journal + periodic
snapshots). Every change is a COMMAND (foundation plan §4.13): undo/redo that survives a restart, autosave from the journal,
crash recovery on the next open, versions («save as version»). Missing media → relink dialog; «collect and save» copies outside
media in. Readers MIGRATE older versions and REFUSE newer ones in words. A project carries COPIES of the timbres, tunings, modes
and mappings it uses (Q10) — it opens anywhere.

**7.6 Libraries.** Timbres, chains, layer sets and mappings live in a user library (folder) + the factory library + packs (data
only, Q17). Tags, search, favourites, A/B compare of two versions of a timbre, «save as new».

**7.7 Export and exchange.** Audio: WAV/FLAC 16/24/32-float, stems per track or bus, with dither and loudness readout (LUFS,
true peak). MIDI files (12-TET + pitch bend per note / MPE, or MTS SysEx for microtonal). Scala `.scl`/`.kbm` beside. Timbre
export as multisamples per note or per tuning step (§7.13 item 6: WAV folders, SFZ, Decent Sampler, SF2 later).

## 8. The timbre builder and generator (the founder's idea, §7.13 — what the base gives it)

- **Three levels** on one structure: 8 character macros → the 48-address grid (2 hands × 4 fingers × 3 axes × 2 banks: a pinch
  grabs three parameters, release freezes them; motion relative to the pinch point; precision by hand speed; coarse values on
  depth) → full modules and the modulation matrix. The grid's addresses are mapping destinations into the timbre's passport.
- **A–D morph by hand** = interpolation of four timbre snapshots (every parameter normalised → a straight blend; discrete
  parameters switch at the midpoint, declared in the passport).
- **The generator**: «random in a character» (randomise within declared musical ranges per parameter and per macro), «mutate»
  (small steps around a liked sound), «cross» (blend two timbres' recipes), «sound like this» later (search by the sound portrait).
- **The sound portrait**: the analysis thread renders the timbre offline and measures brightness, harmonic richness, noise,
  inharmonicity, attack, decay, motion, stereo width + oscilloscope, spectrum, envelope (the GOLD feature extractor's idea).
- **A listening loop** while editing (a phrase repeats through the edited timbre).

## 9. The three shells

**9.1 Desktop app (the main one).** Tauri: the Rust session + engine in the app process; our web UI in the system webview
(WebView2 on Windows — present on Windows 10/11; WKWebView on macOS). The hand tracker runs in the webview exactly as today
(MediaPipe WASM, camera via getUserMedia; images never leave the device — rule #33). UI → Rust by Tauri IPC (≈ 1 ms, small next
to the camera's ≈ 100 ms). Audio and MIDI devices native (cpal: WASAPI/ASIO/CoreAudio; midir). Files: the real file system.

**9.2 Plugin (VST3 for Ableton, CLAP for others; AU on macOS later via the SDK's wrapper).** The same session+engine crate behind
our own thin wrapper over `vst3` (MIT) and `clap-sys` (MIT/Apache). What the plugin is: an INSTRUMENT (our timbres, layers, chains
inside the DAW) and an EFFECT (our chains on any DAW track). The DAW owns transport, tempo, sample rate, buffer size, automation,
the project file: our state is one versioned blob (the same JSON as a project's instrument part; media by reference). DAWs
automate a FIXED list of parameters → ▶ 128 assignable macro slots, each bound by the person to any parameter path inside, plus a
few fixed ones (level, the 8 character macros). Hands in the DAW: the desktop app acts as a CONTROLLER — a «companion link»
(local socket on this computer) carries notes with per-note expression straight into the plugin instance, no virtual MIDI driver;
plain MIDI/MPE out for other instruments. The plugin's editor = our web UI in an embedded webview (wry); ⚠️ the riskiest part
(webviews inside DAW child windows are fragile on Windows, web) → spiked in E0; the fallback: a small native editor + «open in
Handsong» which edits the plugin's state through the companion link.

**9.3 Browser.** The same engine crate compiled to WASM (SIMD128) in an AudioWorklet, one thread, MessagePort commands; the light
tier: fewer voices, cheaper reverb, lower oversampling — ⛳ never limiting the native product; if a quality feature cannot run
there, the browser edition simply lacks it. Offline renders in a Worker with the same `.wasm` (no OfflineAudioContext leak).
Decided after the E0 spike: viable → E10; not → the browser keeps today's engine for Night/Light/Space and the web demo.

**9.4 One UI.** HTML/CSS/JS/canvas/WebGL as today (our design tokens, icons, i18n). It talks to «the session» through one
interface with three transports (Tauri IPC, the plugin's webview bridge, a worklet port). The UI never computes sound or pitch;
it renders state and sends commands.

## 10. Speed budget (the founder's laptop is the floor)

- **Targets on the i5-3210M (AVX, 2 cores), 48 kHz, 128-frame buffer, live:** ≥ 32 voices of a two-oscillator VA patch with
  2× unison and one ZDF filter, + 2 reverbs + 4 delays + a compressor and the master limiter, at ≤ 60 % of one core; E1–E3
  measure and fix the real numbers per module (a CPU table per kernel: ns per sample per voice, scalar vs SSE vs AVX).
- **Means:** SIMD voices (§5.3); only sounding voices; cheap smoothing (per sub-block); no virtual calls in inner loops (compiled
  program of monomorphised kernels); cache-friendly buffer layout (structure-of-arrays); oversampling only where a nonlinearity
  needs it; per-module quality setting; idle effects bypassed after their tail ends (silence detection); a CPU meter per module
  in the UI so a person sees what costs.
- **Quality tiers** apply to the browser and as an optional «eco» switch; ⛳ live and render stay the same by default (a person
  may opt into «export at higher quality», declared on the export).

## 11. How we prove it works (checks)

- **Kernel tests** (cargo test, in node-free Rust): frequency response vs the analogue prototype, aliasing below a named level
  (e.g. −90 dBFS for a saw at 10 kHz), THD, noise floor, pitch error < 0.01 cent at any frequency, filter stability under
  audio-rate modulation, envelope timing ±1 sample, no NaN/denormal under fuzzed parameters.
- **Golden renders of the new engine itself** (factory timbres and effects at fixed notes): a later change must match within its
  measured repeatability or be renewed by a declared decision (the GOLD idea, now self-referenced).
- **Real-time safety:** an allocation tracker on the audio thread fails a test on any allocation; a lock detector; a «long block»
  watchdog in debug builds.
- **Graph fuzzing:** random user graphs (any order, nested buses, feedback through delays) never produce NaN or runaway level.
- **Determinism:** live render (driven block by block) = offline render = plugin render, sample for sample.
- **Tuning parity:** the Rust tuning layer prices every built-in mode/tuning/view exactly like `core/pure` + `scales.js` (a data
  row in `tools/probe-data.mjs` compares JSON dumps).
- **Benchmarks** on the founder's laptop per module and the §10 scene; a regression budget.
- **Plugin validators:** Steinberg's VST3 validator (in the MIT SDK), clap-validator (MIT); a DAW smoke test by hand (§14).
- **Licences:** `tools/check-licences.mjs` learns `Cargo.lock` (every crate: version, licence, class) like it reads npm today;
  rule #32 lists apply; GPL crates fail.
- Our existing static check, data runner and browser runner keep guarding the web UI and the four web apps.

## 12. Full's features → where they live

| Full today | New base |
|---|---|
| roles solo / chords / bass / drums | factory LAYER SETS (a role = a preset of layers + policies); bass and solo merge as one instrument with different timbres (the old decision) |
| 74 modes, 18 tunings, palettes, keys, views | the model's tuning layer (Rust port, bit-exact) + the same JSON data |
| timbres (40+ records) | rebuilt as new-engine timbre records (new sound; ids kept where the name fits — rule #37) |
| effect chains, live vs track isolation (rule #31) | chains on layers / timbres / tracks; live and track networks stay separate |
| expression hand (four axes) | mapping sources + per-note expression |
| looper hand, recorder, takes, undo | session recorder + gestures → actions; commands with a journal |
| track editor (piano roll, automation) | the same UI on the new model |
| arrangements / backing | generated note tracks (session) |
| auto-freeze | offline render on worker threads (faster, no browser leak) |
| tutorial / lessons | UI layer, last (the founder's rule) |
| hearing the room (Jam) | an analysis module on the audio input (later) |
| PWA, offline | the desktop app is offline by nature; the browser edition keeps the PWA |

## 13. Stages (each ends with something the founder can play or use)

| Stage | What | Ends with |
|---|---|---|
| **E0** toolchain + spikes (S/M) | Rust + VS Build Tools on the laptop; `engine/` cargo workspace; cpal output; a tone through the compiled-graph skeleton; the CPU meter; licence check for Cargo; SPIKES: (a) Tauri app with our web UI + camera + IPC latency, (b) a VST3+CLAP plugin skeleton with a webview editor loading in a host, (c) the engine in an AudioWorklet (WASM SIMD) — CPU vs native | a sound from the new engine on the laptop; three spike verdicts; the measured CPU baseline |
| **E1** DSP foundation (M×4) | oscillators, filters, envelopes, LFOs, oversampling, smoothing, SIMD dispatch; kernel tests + benchmarks | a test page/app that plays one great VA voice with knobs |
| **E2** voice engine (M×3) | voice graphs, pools, SIMD voices, unison, mono/legato/glide, note ids + per-note expression, mod matrix, wavetable + FM | 5–10 factory timbres you play from the keyboard / MIDI |
| **E3** graph runtime (M×4) | chains in any order, splits, buses, sends/returns, side-chain, mixer, PDC, master safety; effects batch 1 | layer sets + chains you build and hear |
| **E4** model and files (M×3) | the formats (timbre, chain, layer set, mapping, project), commands + journal, undo, autosave, recovery, libraries | save, close, reopen, undo after a restart |
| **E5** desktop app + hands (M×3) | Tauri shell, the UI bridge, the hand tracker → intents, mapping resolver, tunings in Rust (parity row) | play the new engine with hands in the desktop app |
| **E6** timbre builder (M×4) | macros, the 48-address grid, modules + matrix view, A–D morph, generator, portrait, listening loop | build your own timbre by hand |
| **E7** song (M×4) | transport, tempo map, song player, recorder, looper gestures, note editor on the new model, MIDI in/out, clock, export | record, edit, export a song |
| **E8** audio tracks (M×4) | audio recording, clips, streaming, SRC, stretch, fades, comping, freeze/bounce | an audio track edited and mixed |
| **E9** plugin (M×3) | VST3 + CLAP instrument and effect, macros, state, host sync, companion link, validators | the instrument inside Ableton, hands via the app |
| **E10** browser (M×2, if E0c says viable) | WASM host, tiers, the web edition | the same instrument in a browser |
| **E11** release (M×2) | installers, signing, updates, licence keys (Space's system), crash reports (local, sent by the person) | an installable app |

Later sockets, already in the design: sampler (SFZ / Decent Sampler import), granular, convolution, physical models, AU, Linux,
Ableton Link, MIDI 2.0, OSC, hearing the room.

## 14. What I need from the founder

1. ✅ Rust and Windows build tools — given (2026-12-18). E0 installs `rustup` (stable, MSVC target) and the Visual Studio 2022
   Build Tools (C++ workload; dev-only; the Visual Studio Community/Build Tools terms allow an individual's own paid apps — to be
   recorded in the register as dev-only).
2. **ASIO** (decide before E5): (a) WASAPI only first (no licence question; ≈ 10 ms on many machines), (b) also ASIO under
   Steinberg's free proprietary ASIO licence (needs signing their agreement; not one of our usual MIT/BSD terms — rule #32 asks you).
   ▶ (a) now, (b) when a tester's interface needs it.
3. **A DAW for the plugin** (by E9): do you have Ableton Live (which edition)? A trial works for tests; REAPER's evaluation too.
4. **A Mac** (by E9–E11) for macOS builds, AU and notarisation — and an Apple Developer account (paid yearly). Windows code
   signing certificate (paid) by E11. Not needed earlier.
5. **Your ear** at the end of E1, E2, E3 and E6: is this the quality you want? (Listening, not comparing with the old engine.)
6. **Names**: the new app's folder and code id (▶ `apps/studio/`, «Handsong Studio») and the track name (▶ `ENGINE-n`).

## 15. Risks

| Risk | Answer |
|---|---|
| A webview inside DAW windows misbehaves (Windows) | spike in E0; fallback editor via the desktop app |
| The founder's 2-core laptop limits parallelism | SIMD voices and only-sounding voices matter more than threads; per-module CPU meter; eco tier |
| Scope (≈ 12 stages, many months) | every stage ends playable; the order puts sound first, files early, plugin late |
| Rust plugin ecosystem younger than C++ | our own thin wrapper over the official (MIT) SDK bindings; validators from day one |
| Hand latency (camera ≈ 100 ms) dominates | the engine adds none; latency compensation for recording; pinch prediction stays optional |
| Time-stretch quality / licences | Signalsmith Stretch (MIT) first; GPL libraries (Rubber Band) excluded |
| Two engines in the house (Web Audio for the four web apps, Rust for Studio) | they share data formats and tunings, not code; the web apps move only if the browser edition proves itself (founder's decision then) |
| AI-written DSP sounding «correct but dull» | the founder's ear at E1/E2/E3/E6; factory sound design as real work, not an afterthought |

## 16. Working rules for this track (proposed for CLAUDE.md, ENGINE track)

- Code lives in `engine/` (the cargo workspace: `model`, `dsp`, `engine`, `session`, `host-native`, `host-wasm`, `plugin`,
  `app`) and `apps/studio/` (the web UI). Full, Night, Light, Space and `core/` are not changed by ENGINE runs; a needed core
  change is its own CORE run (core rule 5). Shared data (`core/data/`) is read, never forked.
- Claude Code may install and run the Rust toolchain and the build tools, run `cargo build / test / bench / clippy`, run the
  desktop app and the plugin validators for checks (the founder's permission, 2026-12-18).
- Every ENGINE run: `cargo test` + `cargo clippy` clean + the benchmarks it touches + our static/data checks; the report quotes
  them. A kernel's quality numbers are written in its doc comment and checked by its test.
- Rule #32 for every crate (the register learns `Cargo.lock`); our DSP from published methods, never ported from another
  project's source; `unsafe` only in small, commented blocks.
- Rule #33: images, sound and hand data never leave the device — the desktop app and plugin send nothing (update checks and
  licence checks only, numbers only, as Space does today).
