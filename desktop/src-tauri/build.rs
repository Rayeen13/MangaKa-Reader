fn main() {
    let attributes = tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "import_pick", "import_read",
            "connector_status", "connector_list", "connector_download",
            "connector_catalog", "connector_favicon", "guest_open",
            "guest_close", "guest_bounds", "guest_navigate", "guest_back",
            "guest_reload", "guest_url", "guest_visibility",
            "library_status", "library_all", "library_metadata", "library_write_page", "library_read_page", "library_delete_chapter", "library_delete_series", "library_state_get", "library_state_put", "library_reveal",
        ]),
    );
    tauri_build::try_build(attributes).expect("failed to build MangaKa Tauri context");
}
