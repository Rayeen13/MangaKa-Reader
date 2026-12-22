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

## Build both Windows executables locally

From the repository root on Windows, run `./Build-MangaKa-Release.bat`. It installs the required Rust targets, builds both explicit MSVC architectures and verifies their PE headers. Outputs are in `release-builds/v<version>/`. Both architectures require the corresponding MSVC build tools. The command neither uploads nor modifies your library.

## Portable beta releases

On every main push, QA builds and tests the Windows x86/x64 and Linux x86_64 portable packages automatically. It stages production Windows executables before compiling the isolated QA variant, checks native launches, and includes licenses, extensions where supported, and SHA-256 checksums. Ordinary pushes, pull requests, and manual QA runs **never publish** a desktop release.

## Approval gate

Riyan reviews the app and explicitly approves a specific beta version before publishing. The release operator (ChatGPT or a maintainer) then creates a version-specific release branch from the approved source commit. The branch triggers fresh QA and publishes all three verified native packages together only if every required job passes. The branch must match the beta version in the Tauri configuration exactly.

For a maintainer-operated fallback, after approval only:

```bash
git push origin <approved-commit>:refs/heads/release/v<approved-beta-version>
```

Existing releases are never replaced by the workflow. A new beta version is required for changed binaries. GitHub Pages continues to deploy its separate, hosted offline PWA from main. Additional platforms must pass their own native build and launch tests before being added to the release set.

Do not upload private libraries or credentials. For portable Windows packages include the original browser-extension directory and notices. The optional upstream downloader is not redistributed. Linux has no full WebView2 extension parity and the startup test is not a complete Linux UI test.
