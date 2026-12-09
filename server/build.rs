use std::{env, path::PathBuf, process::Command};
fn main() {
    for file in [
        "habitats.mjs",
        "../public/habitat.js",
        "../public/world.json",
        "../public/terrain.js",
        "../public/passage-terrain.js",
        "../public/prisma.js",
    ] {
        println!("cargo:rerun-if-changed={file}");
    }
    for file in [
        "journeys.mjs",
        "../public/dock-schedule.js",
        "../public/civic-routes.js",
        "../public/schedules.js",
        "../public/world-clock.js",
        "../public/schedules.json",
        "../public/routines.json",
    ] {
        println!("cargo:rerun-if-changed={file}");
    }
    let journeys = PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("journeys.json");
    assert!(Command::new("node")
        .arg("journeys.mjs")
        .arg(journeys)
        .status()
        .expect("Jadwal perjalanan Kaldera")
        .success());
    let output = PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("habitats.json");
    assert!(Command::new("node")
        .arg("habitats.mjs")
        .arg(output)
        .status()
        .expect("Node.js diperlukan untuk atlas habitat")
        .success());
}
