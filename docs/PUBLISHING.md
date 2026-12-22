# Publishing MangaKa

## GitHub Pages (one-time owner setup)

Under repository Settings → Pages → Build and deployment → Source, choose GitHub Actions.
Alternatively, authenticated repository owners can use GitHub CLI:

```bash
gh api -X POST repos/Rayeen13/MangaKa-Reader/pages -f build_type=workflow
gh workflow run pages.yml --repo Rayeen13/MangaKa-Reader --ref main
```

If Pages already exists, change the source to GitHub Actions in Settings rather than creating another site. The site URL will be reported by the deploy job. Add it to the repository About website field after verifying it.

The workflow generates only the allowlisted shell, icons, original SVGs, licenses and actual automated screenshots. It does not publish the repository directory, local manga library, source test archives, connector, credentials or binaries. It tests the base path and offline worker before deployment. The gallery and sample library use exclusively original generated art.

## Portable beta releases

On main, the QA workflow stages the **production** Windows x64 executable before building the isolated QA feature executable. It packages the production executable, required browser extensions and licenses into a ZIP and generates a SHA-256 file. The Windows archive is a QA artifact. A release job publishes a prerelease for the version in `desktop/src-tauri/tauri.conf.json`. It does not overwrite an existing release. Use a new beta version for changes.

The Linux job builds and unit-tests on Ubuntu 24.04, checks that the real GTK window launches, and packages a portable x86_64 tar.gz with SHA-256. The release job waits for all three jobs and publishes the Linux archive. Windows x64 CI ZIP remains available as a QA artifact; Riyan supplies the Windows x86/x64 release files. Upload the signed/unsigned packages with clearly stated architecture and matching checksums using the existing release:

```bash
gh release upload v2.5.0-beta.3 <windows-x86-package> <windows-x64-package> <checksum-files>
```

Do not upload private libraries or credentials. For portable Windows packages include the original browser-extension directory and notices. The optional upstream downloader is not redistributed. Linux has no full WebView2 extension parity and the startup test is not a complete Linux UI test.
