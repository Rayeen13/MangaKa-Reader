@echo off
setlocal
cd /d "%~dp0"
set "MANGAKA_ROOT=%CD%"
set "CARGO_TARGET_DIR=%CD%\desktop\src-tauri\target"
where cargo >nul 2>&1 || goto :failed
where rustup >nul 2>&1 || goto :failed
where node >nul 2>&1 || goto :failed
for /f "delims=" %%V in ('node -p "require('./desktop/src-tauri/tauri.conf.json').version"') do set "VERSION=%%V"
if not defined VERSION goto :failed
set "OUT=%CD%\release-builds\v%VERSION%"
if not exist "%OUT%" mkdir "%OUT%"
if errorlevel 1 goto :failed
rustup target add x86_64-pc-windows-msvc i686-pc-windows-msvc
if errorlevel 1 goto :failed
node desktop\prepare.cjs
if errorlevel 1 goto :failed
for %%T in (x86_64-pc-windows-msvc i686-pc-windows-msvc) do (
  echo Building %%T...
  cargo build --release --manifest-path desktop\src-tauri\Cargo.toml --target %%T
  if errorlevel 1 goto :failed
)
node desktop\tests\verify-windows-pe.cjs "%CARGO_TARGET_DIR%\x86_64-pc-windows-msvc\release\mangaka-reader.exe" x64
if errorlevel 1 goto :failed
node desktop\tests\verify-windows-pe.cjs "%CARGO_TARGET_DIR%\i686-pc-windows-msvc\release\mangaka-reader.exe" x86
if errorlevel 1 goto :failed
copy /y "%CARGO_TARGET_DIR%\x86_64-pc-windows-msvc\release\mangaka-reader.exe" "%OUT%\MangaKa-Reader-windows-x64.exe" >nul
if errorlevel 1 goto :failed
copy /y "%CARGO_TARGET_DIR%\i686-pc-windows-msvc\release\mangaka-reader.exe" "%OUT%\MangaKa-Reader-windows-x86.exe" >nul
if errorlevel 1 goto :failed
echo Both architectures built and PE headers verified in "%OUT%".
echo Native runtime QA is separate; do not publish untested builds.
exit /b 0
:failed
echo Release build failed. Review the error above.
exit /b 1
