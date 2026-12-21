# Online connector

See README.md for installation, source selection and limitations.

The JSON endpoints are `GET /api/status`, `POST /api/list`, `POST /api/catalog`, `POST /api/download`, and `POST /api/favicon`. POST requests require a local origin and the per-process token. Source listings produce opaque chapter keys and a session; only eligible listed chapters are accepted. The desktop wrapper instead calls equivalent Rust IPC commands directly, with the same listing and chapter selection model. CLI behavior follows v29.0.0 docs: https://github.com/elboletaire/manga-downloader/blob/v29.0.0/docs/cli.md

The desktop launcher compiles Tauri/Rust on first run. No Electron is installed. Source websites and MangaDex catalogue data are live external dependencies. No payment/paywall or bot protection bypass.
