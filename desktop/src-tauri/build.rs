use std::{env, path::PathBuf, process::Command};

fn prepare_frontend() {
    let manifest = PathBuf::from(env::var_os("CARGO_MANIFEST_DIR").expect("missing Cargo manifest directory"));
    let desktop = manifest.parent().expect("missing desktop directory");
    let root = desktop.parent().expect("missing repository root");
    // Cargo must regenerate the ignored frontend when any source input changes.
    for file in [
        "index.html", "manifest.webmanifest", "sw.js", "icons",
        "web/file-size.js", "shared/liquid-glass.css", "shared/glass-material.js", "shared/motion.css", "shared/motion-settings.js", "shared/reading-controls.css", "shared/reading-controls.js", "shared/bookmark-state.js", "shared/inset-shell.css", "shared/inset-shell.js", "shared/library-dashboard.js", "shared/library-dashboard.css", "shared/dashboard-patches.cjs", "desktop/prepare.cjs", "desktop/desktop-patches.cjs",
        "desktop/content-filter.js", "desktop/source-policy.js", "desktop/import-order.js", "desktop/desktop-ui.js", "desktop/chapter-selection.js",
        "desktop/desktop-ui.css", "desktop/theme-variants.css", "desktop/profile.css", "desktop/theme-art.css", "desktop/theme-art.js", "desktop/theme-art", "desktop/onboarding.js", "desktop/host-bridge.js", "desktop/navigation.js", "desktop/cover-loader.js", "desktop/tooltips.js",
    ] {
        println!("cargo:rerun-if-changed={}", root.join(file).display());
    }
    println!("cargo:rerun-if-changed=../frontend");
    let result = Command::new("node")
        .arg(desktop.join("prepare.cjs"))
        .current_dir(root)
        .status()
        .expect("Could not run Node.js to prepare the desktop frontend. Install Node.js and retry.");
    assert!(result.success(), "Could not prepare desktop frontend; run node desktop/prepare.cjs for details.");
}

fn main() {
    prepare_frontend();
    let attributes = tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "import_pick", "import_read",
            "connector_status", "connector_list", "connector_download",
            "connector_catalog", "connector_favicon", "connector_cover", "guest_open",
            "guest_close", "guest_close_tab", "guest_bounds", "guest_navigate", "guest_back",
            "guest_reload", "guest_url", "guest_visibility", "guest_tool", "guest_filter",
            "library_status", "library_all", "library_metadata", "library_write_page", "library_read_page", "library_delete_chapter", "library_delete_series", "library_state_get", "library_state_put", "library_reveal",
        ]),
    );
    tauri_build::try_build(attributes).expect("failed to build MangaKa Tauri context");
}
