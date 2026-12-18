//! The factory records compiled into the program (the plugin and the window run without the engine folder).
//! A test checks this list against the files in engine/factory, so a new file can't be left out.
use crate::{Scene, Timbre};

pub const TIMBRES: &[&str] = &[
    include_str!("../../../factory/timbres/air.breath.json"),
    include_str!("../../../factory/timbres/bass.acid.json"),
    include_str!("../../../factory/timbres/bass.fm.json"),
    include_str!("../../../factory/timbres/bass.round.json"),
    include_str!("../../../factory/timbres/bell.fm.json"),
    include_str!("../../../factory/timbres/keys.fm-tine.json"),
    include_str!("../../../factory/timbres/keys.organ-table.json"),
    include_str!("../../../factory/timbres/keys.soft.json"),
    include_str!("../../../factory/timbres/lead.saw.json"),
    include_str!("../../../factory/timbres/pad.vowel.json"),
    include_str!("../../../factory/timbres/pad.warm.json"),
    include_str!("../../../factory/timbres/pluck.glass.json"),
    include_str!("../../../factory/timbres/strings.wide.json"),
];
pub const SCENES: &[&str] = &[
    include_str!("../../../factory/scenes/demo.bass-lead.json"),
    include_str!("../../../factory/scenes/demo.fm-duck.json"),
    include_str!("../../../factory/scenes/demo.fx-more.json"),
    include_str!("../../../factory/scenes/demo.fx-tour.json"),
    include_str!("../../../factory/scenes/demo.layers.json"),
    include_str!("../../../factory/scenes/demo.strings.json"),
    include_str!("../../../factory/scenes/demo.tables.json"),
    include_str!("../../../factory/scenes/demo.tunings.json"),
    include_str!("../../../factory/scenes/scene.player.json"),
    include_str!("../../../factory/scenes/scene.three-octaves.json"),
];

pub fn timbres() -> Vec<Timbre> { TIMBRES.iter().map(|j| Timbre::from_json(j).expect("factory timbre")).collect() }
pub fn scenes() -> Vec<Scene> { SCENES.iter().map(|j| Scene::from_json(j).expect("factory scene")).collect() }
pub fn scene(id: &str) -> Option<Scene> { scenes().into_iter().find(|s| s.id == id) }

#[cfg(test)]
mod tests {
    #[test]
    fn the_compiled_list_matches_the_factory_folder() {
        let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../factory");
        for (sub, n, ids) in [("timbres", super::TIMBRES.len(), super::timbres().into_iter().map(|t| t.id).collect::<Vec<_>>()),
                              ("scenes", super::SCENES.len(), super::scenes().into_iter().map(|s| s.id).collect())] {
            let files: Vec<String> = std::fs::read_dir(dir.join(sub)).unwrap().filter_map(|e| e.ok()).map(|e| e.file_name().to_string_lossy().into_owned())
                .filter(|f| f.ends_with(".json")).collect();
            assert_eq!(files.len(), n, "{sub}: a file is missing from factory.rs");
            for f in files { let id = f.trim_end_matches(".json"); assert!(ids.iter().any(|i| i == id), "{sub}/{f}: its id must be its file name"); }
        }
    }
}
