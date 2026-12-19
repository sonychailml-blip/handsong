// Light's 19 modes (LIGHT-13b, apps/light/data/light.json «moods», in Light's order) with Full's menu groups and names
// (core/data/modes/*.json, core/data/menu.json): generated once at ENGINE-22; English and Russian as there.
export const LIGHT_MODES = Object.freeze([
  { id: "minor-penta", group: "pentaBlues", en: "Minor pentatonic", ru: "Минорная пентатоника" },
  { id: "major", group: "diatonic", en: "Major (Ionian)", ru: "Мажор (ионийский)" },
  { id: "natural-minor", group: "diatonic", en: "Natural minor (Aeolian)", ru: "Минор натуральный (эолийский)" },
  { id: "harmonic-minor", group: "diatonic", en: "Harmonic minor", ru: "Гармонический минор" },
  { id: "melodic-minor", group: "diatonic", en: "Melodic minor", ru: "Мелодический минор" },
  { id: "dorian", group: "modes", en: "Dorian", ru: "Дорийский" },
  { id: "phrygian", group: "modes", en: "Phrygian", ru: "Фригийский" },
  { id: "lydian", group: "modes", en: "Lydian", ru: "Лидийский" },
  { id: "mixolydian", group: "modes", en: "Mixolydian", ru: "Миксолидийский" },
  { id: "locrian", group: "modes", en: "Locrian", ru: "Локрийский" },
  { id: "hungarian-minor", group: "ethnic", en: "Hungarian minor", ru: "Венгерский минор" },
  { id: "major-penta", group: "pentaBlues", en: "Major pentatonic", ru: "Мажорная пентатоника" },
  { id: "blues", group: "pentaBlues", en: "Blues (with ♭5)", ru: "Блюз (с ♭5)" },
  { id: "chromatic", group: "chromatic", en: "Chromatic (12 notes)", ru: "Хроматика (12 нот)" },
  { id: "harmonic-major", group: "diatonic", en: "Harmonic major", ru: "Гармонический мажор" },
  { id: "melodic-major", group: "diatonic", en: "Melodic major", ru: "Мелодический мажор" },
  { id: "whole-tone", group: "symmetric", en: "Whole-tone", ru: "Целотоновая" },
  { id: "phrygian-dominant", group: "exotic", en: "Phrygian dominant", ru: "Фригийский доминантный" },
  { id: "double-harmonic", group: "exotic", en: "Double harmonic", ru: "Двойной гармонический" },
]);
export const LIGHT_GROUPS = Object.freeze([
  { id: "diatonic", en: "Diatonic", ru: "Диатоника" },
  { id: "modes", en: "Modes", ru: "Лады (моды)" },
  { id: "ethnic", en: "Ethnic", ru: "Этнические" },
  { id: "pentaBlues", en: "Pentatonic / blues", ru: "Пентатоника / блюз" },
  { id: "chromatic", en: "Chromatic", ru: "Хроматика" },
  { id: "symmetric", en: "Symmetric", ru: "Симметричные" },
  { id: "exotic", en: "Exotic", ru: "Экзотические" },
]);
