//! Licence check of every third-party crate (rule #32). Reads `cargo metadata`, walks the dependency graph from our
//! crates: crates linked into a program are SHIPPED; crates only run while building (proc macros, build scripts) are
//! BUILD-ONLY. A shipped crate must have a licence expression satisfied by the allowed list (an OR passes if one
//! side does, an AND needs both). GPL/AGPL/LGPL anywhere fails. Writes engine/THIRD-PARTY-CRATES.md.
//! Checked per platform we ship (today the Windows desktop; the browser and macOS join when their stages start).
//! Usage: cargo run -p hs-tools --bin licences [-- --write]
use serde_json::Value;
use std::collections::{BTreeMap, HashMap, HashSet};

const ALLOWED: &[&str] = &["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "Zlib", "0BSD", "Apache-2.0 WITH LLVM-exception", "MIT-0"];
const REFUSED: &[&str] = &["GPL", "AGPL", "LGPL"];
/// Decided one crate at a time (rule #32: «any other licence needs the founder's decision»). The founder delegated
/// these to Claude on 2026-12-18 («можешь брать и то на что как будто нужен мой ответ да … потом исправим») —
/// listed for the founder to confirm. Each: crate, licence, why, the duty it brings.
const DECIDED: &[(&str, &str, &str)] = &[
    ("option-ext", "MPL-2.0", "unmodified; Tauri → dirs → dirs-sys; MPL is per file: our code stays closed; duty: notice + link to its source"),
    ("icu_*|litemap|tinystr|writeable|yoke|zerofrom|zerotrie|zerovec|potential_utf", "Unicode-3.0", "permissive (notice only); URL handling in Tauri"),
    ("unicode-ident", "Unicode-3.0", "permissive (notice only); the Unicode tables of the identifier check"),
];
fn decided(name: &str, lic: &str) -> bool {
    DECIDED.iter().any(|(pat, l, _)| lic.contains(l) && pat.split('|').any(|p| if let Some(pre) = p.strip_suffix('*') { name.starts_with(pre) } else { p == name }))
}
/// Allowed only for build-only crates: they run while compiling on our machine and are never given to anyone, so a
/// file-level copyleft (MPL) or a notice licence asks nothing of the product. GPL stays refused even here.
const BUILD_ONLY_EXTRA: &[&str] = &["Unicode-3.0", "Unicode-DFS-2016", "MPL-2.0"];

/// Does the SPDX expression hold with these licences allowed? Handles OR, AND, brackets and «/» (old OR).
fn ok(expr: &str, allow: &dyn Fn(&str) -> bool) -> bool {
    let e = expr.replace('/', " OR ");
    let toks: Vec<String> = e.replace('(', " ( ").replace(')', " ) ").split_whitespace().map(String::from).collect();
    fn or(t: &[String], i: &mut usize, a: &dyn Fn(&str) -> bool) -> bool { let mut v = and(t, i, a); while *i < t.len() && t[*i] == "OR" { *i += 1; let r = and(t, i, a); v = v || r; } v }
    fn and(t: &[String], i: &mut usize, a: &dyn Fn(&str) -> bool) -> bool { let mut v = atom(t, i, a); while *i < t.len() && t[*i] == "AND" { *i += 1; let r = atom(t, i, a); v = v && r; } v }
    fn atom(t: &[String], i: &mut usize, a: &dyn Fn(&str) -> bool) -> bool {
        if *i >= t.len() { return false; }
        if t[*i] == "(" { *i += 1; let v = or(t, i, a); *i += 1; return v; }
        let mut id = t[*i].clone(); *i += 1;
        if *i + 1 < t.len() && t[*i] == "WITH" { id = format!("{id} WITH {}", t[*i + 1]); *i += 2; }
        a(&id)
    }
    let mut i = 0; or(&toks, &mut i, allow)
}

fn main() {
    let dir = hs_tools::engine_dir();
    let out = std::process::Command::new("cargo").args(["metadata", "--format-version", "1", "--locked", "--filter-platform", "x86_64-pc-windows-gnu", "--filter-platform", "x86_64-pc-windows-msvc"]).current_dir(&dir).output().expect("cargo metadata");
    if !out.status.success() { eprintln!("{}", String::from_utf8_lossy(&out.stderr)); std::process::exit(2); }
    let m: Value = serde_json::from_slice(&out.stdout).unwrap();
    let pkgs: HashMap<String, &Value> = m["packages"].as_array().unwrap().iter().map(|p| (p["id"].as_str().unwrap().to_string(), p)).collect();
    let members: HashSet<String> = m["workspace_members"].as_array().unwrap().iter().map(|v| v.as_str().unwrap().to_string()).collect();
    let nodes: HashMap<String, &Value> = m["resolve"]["nodes"].as_array().unwrap().iter().map(|n| (n["id"].as_str().unwrap().to_string(), n)).collect();
    // shipped = what cargo itself links into our programs: normal edges, never through a proc macro, per platform,
    // with resolver-2 features (cargo metadata unifies features and would count build-time code as shipped)
    let mut shipped_nv: HashSet<(String, String)> = HashSet::new();
    for t in ["x86_64-pc-windows-msvc", "x86_64-pc-windows-gnu"] {
        let o = std::process::Command::new("cargo").args(["tree", "--workspace", "--locked", "-e", "normal,no-proc-macro", "--target", t, "--prefix", "none", "--format", "{p}"])
            .current_dir(&dir).output().expect("cargo tree");
        for line in String::from_utf8_lossy(&o.stdout).lines() {
            let mut w = line.split_whitespace(); if let (Some(n), Some(v)) = (w.next(), w.next()) { shipped_nv.insert((n.to_string(), v.trim_start_matches('v').to_string())); }
        }
    }
    let mut rows = BTreeMap::new(); let mut bad = vec![];
    for (id, p) in &pkgs {
        if members.contains(id) || !nodes.contains_key(id) { continue; }
        let name = p["name"].as_str().unwrap(); let ver = p["version"].as_str().unwrap();
        let lic = p["license"].as_str().unwrap_or("(none)").to_string();
        let ship = shipped_nv.contains(&(name.to_string(), ver.to_string()));
        let refused = REFUSED.iter().any(|r| lic.split(|c: char| !c.is_ascii_alphanumeric() && c != '-' && c != '.').any(|w| w.starts_with(r)))
            && !ok(&lic, &|x| ALLOWED.contains(&x));
        let pass = !refused && (ok(&lic, &|x| ALLOWED.contains(&x) || (!ship && BUILD_ONLY_EXTRA.contains(&x))) || decided(name, &lic));
        if !pass {
            bad.push(format!("{name} {ver}: «{lic}» ({}) — see `cargo tree -e normal -i {name}`", if ship { "shipped" } else { "build-only" }));
        }
        rows.insert((name.to_string(), ver.to_string()), (lic, ship, p["repository"].as_str().unwrap_or("").to_string()));
    }
    let n_ship = rows.values().filter(|r| r.1).count();
    if std::env::args().any(|a| a == "--write") {
        let mut md = String::from("# Third-party Rust crates of the engine (GENERATED by `cargo run -p hs-tools --bin licences -- --write`; never by hand)\n\n");
        md += "Rule #32: shipped crates only under MIT, Apache-2.0, BSD-2/3-Clause, ISC, Zlib, 0BSD (an OR choice counts as any allowed side). ";
        md += "Build-only crates run while compiling and are not part of any program. Platforms: Windows x86_64.\n\n";
        md += "Decided one crate at a time (to be confirmed by the founder):\n\n";
        for (p, l, w) in DECIDED { md += &format!("- `{p}` — {l}: {w}\n"); }
        md += "\n| crate | version | licence | use | source |\n|---|---|---|---|---|\n";
        for ((n, v), (l, s, r)) in &rows { md += &format!("| {n} | {v} | {l} | {} | {r} |\n", if *s { "shipped" } else { "build-only" }); }
        std::fs::write(dir.join("THIRD-PARTY-CRATES.md"), md).unwrap();
    }
    if bad.is_empty() { println!("[licences] PASS — {} third-party crates ({} shipped, {} build-only), every licence allowed", rows.len(), n_ship, rows.len() - n_ship); }
    else { for b in &bad { println!("  refused or unknown: {b}"); } println!("[licences] NOT A PASS — {} crate(s) need a decision", bad.len()); std::process::exit(1); }
}

#[cfg(test)]
mod tests {
    use super::{decided, ok};
    #[test]
    fn decisions_are_per_crate() {
        assert!(decided("option-ext", "MPL-2.0") && decided("icu_properties", "Unicode-3.0"));
        assert!(!decided("cssparser", "MPL-2.0"), "CONTROL: another MPL crate needs its own decision");
        assert!(!decided("icu_properties", "GPL-3.0"), "CONTROL: a decision covers its licence only");
    }
    #[test]
    fn spdx_expressions() {
        let a = |x: &str| ["MIT", "Apache-2.0"].contains(&x);
        assert!(ok("MIT OR Apache-2.0", &a)); assert!(ok("MIT/Apache-2.0", &a)); assert!(ok("(MIT OR Apache-2.0) AND MIT", &a));
        assert!(!ok("GPL-3.0", &a), "CONTROL: GPL refused"); assert!(!ok("(MIT OR Apache-2.0) AND Unicode-3.0", &a), "CONTROL: AND needs both");
        assert!(ok("Apache-2.0 OR LGPL-2.1-or-later OR MIT", &a)); assert!(!ok("MPL-2.0", &a), "CONTROL: MPL needs a decision");
    }
}
