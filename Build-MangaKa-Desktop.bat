@echo off
setlocal
cd /d "%~dp0"
set "MANGAKA_ROOT=%CD%"
set "CARGO_TARGET_DIR=%CD%\desktop\src-tauri\target"
where cargo >nul 2>&1 || (
  echo Rust and Cargo are required to build the desktop executable.
  pause
  exit /b 1
)
where node >nul 2>&1 || (
  echo Node.js is required to prepare the desktop frontend.
  pause
  exit /b 1
)
echo Preparing MangaKa Reader 2.6.0-beta.10 desktop assets...
node desktop\prepare.cjs
if errorlevel 1 goto :failed
echo Building Tauri 2 desktop app. First build downloads Rust dependencies.
cargo build --release --manifest-path "desktop\src-tauri\Cargo.toml"
if errorlevel 1 goto :failed
copy /y "%CARGO_TARGET_DIR%\release\mangaka-reader.exe" "%CD%\MangaKa-Reader.exe" >nul
if errorlevel 1 goto :failed
echo MangaKa-Reader.exe is ready. No Electron, Node.js or Python is needed at runtime.
exit /b 0
:failed
echo Build failed. Keep this window open and copy the error.
pause
exit /b 1
