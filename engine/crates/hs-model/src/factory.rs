//! The factory records compiled into the program (the plugin and the window run without the engine folder).
//! A test checks this list against the files in engine/factory, so a new file can't be left out.
use crate::{ChainPreset, Scene, Timbre};

pub const TIMBRES: &[&str] = &[
    include_str!("../../../factory/timbres/air.breath.json"),
    include_str!("../../../factory/timbres/bass.acid.json"),
    include_str!("../../../factory/timbres/bass.fm.json"),
    include_str!("../../../factory/timbres/bass.pluck.json"),
    include_str!("../../../factory/timbres/bass.round.json"),
    include_str!("../../../factory/timbres/bell.fm.json"),
    include_str!("../../../factory/timbres/bell.kalimba.json"),
    include_str!("../../../factory/timbres/keys.fm-tine.json"),
    include_str!("../../../factory/timbres/keys.organ-table.json"),
    include_str!("../../../factory/timbres/keys.soft.json"),
    include_str!("../../../factory/timbres/lead.saw.json"),
    include_str!("../../../factory/timbres/lead.soft.json"),
    include_str!("../../../factory/timbres/lead.supersaw.json"),
    include_str!("../../../factory/timbres/pad.glass.json"),
    include_str!("../../../factory/timbres/pad.vowel.json"),
    include_str!("../../../factory/timbres/pad.warm.json"),
    include_str!("../../../factory/timbres/pluck.glass.json"),
    include_str!("../../../factory/timbres/strings.nylon.json"),
    include_str!("../../../factory/timbres/strings.wide.json"),
    include_str!("../../../factory/timbres/winds.brass.json"),
    include_str!("../../../factory/timbres/winds.flute.json"),
    include_str!("../../../factory/timbres/winds.reed.json"),
];
pub const SCENES: &[&str] = &[
    include_str!("../../../factory/scenes/demo.bass-lead.json"),
    include_str!("../../../factory/scenes/demo.fm-duck.json"),
    include_str!("../../../factory/scenes/demo.fx-more.json"),
    include_str!("../../../factory/scenes/demo.fx-tour.json"),
    include_str!("../../../factory/scenes/demo.layers.json"),
    include_str!("../../../factory/scenes/demo.song.json"),
    include_str!("../../../factory/scenes/demo.strings.json"),
    include_str!("../../../factory/scenes/demo.tables.json"),
    include_str!("../../../factory/scenes/demo.tunings.json"),
    include_str!("../../../factory/scenes/scene.player.json"),
    include_str!("../../../factory/scenes/scene.three-octaves.json"),
    include_str!("../../../factory/scenes/scene.light.json"),
    include_str!("../../../factory/scenes/scene.light-two.json"),
];

pub const CHAINS: &[&str] = &[
    include_str!("../../../factory/chains/chain.clean-and-drive.json"),
    include_str!("../../../factory/chains/chain.glue.json"),
    include_str!("../../../factory/chains/chain.tape-echo.json"),
    include_str!("../../../factory/chains/chain.wide-space.json"),
];

pub fn timbres() -> Vec<Timbre> { TIMBRES.iter().map(|j| Timbre::from_json(j).expect("factory timbre")).collect() }
pub fn scenes() -> Vec<Scene> { SCENES.iter().map(|j| Scene::from_json(j).expect("factory scene")).collect() }
pub fn scene(id: &str) -> Option<Scene> { scenes().into_iter().find(|s| s.id == id) }
pub fn chains() -> Vec<ChainPreset> { CHAINS.iter().map(|j| ChainPreset::from_json(j).expect("factory chain preset")).collect() }

#[cfg(test)]
mod tests {
    #[test]
    fn the_compiled_list_matches_the_factory_folder() {
        let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../factory");
        for (sub, n, ids) in [("timbres", super::TIMBRES.len(), super::timbres().into_iter().map(|t| t.id).collect::<Vec<_>>()),
                              ("scenes", super::SCENES.len(), super::scenes().into_iter().map(|s| s.id).collect()),
                              ("chains", super::CHAINS.len(), super::chains().into_iter().map(|c| c.id).collect())] {
            let files: Vec<String> = std::fs::read_dir(dir.join(sub)).unwrap().filter_map(|e| e.ok()).map(|e| e.file_name().to_string_lossy().into_owned())
                .filter(|f| f.ends_with(".json")).collect();
            assert_eq!(files.len(), n, "{sub}: a file is missing from factory.rs");
            for f in files { let id = f.trim_end_matches(".json"); assert!(ids.iter().any(|i| i == id), "{sub}/{f}: its id must be its file name"); }
        }
    }

    #[test]
    fn a_chain_preset_carries_no_side_chain_key_and_round_trips() {
        let fx = crate::FxRec { kind: "compressor".into(), key: "solo".into(), ..Default::default() };
        let split = crate::FxRec { kind: "split".into(), branches: vec![vec![fx.clone()]], ..Default::default() };
        let p = crate::ChainPreset::of("u.x", crate::Names::new(), &[fx, split]);
        assert!(p.chain[0].key.is_empty() && p.chain[1].branches[0][0].key.is_empty(), "keys removed, in branches too");
        let back = crate::ChainPreset::from_json(&p.to_json()).unwrap(); assert_eq!(back.chain.len(), 2);
        let mut bad = p.clone(); bad.chain[1].branches[0][0].key = "solo".into();
        assert!(crate::ChainPreset::from_json(&bad.to_json()).unwrap_err().0.contains("side-chain"), "the control: a key inside a branch is refused");
        let mut empty = p; empty.chain.clear(); assert!(crate::ChainPreset::from_json(&empty.to_json()).is_err());
    }
}
