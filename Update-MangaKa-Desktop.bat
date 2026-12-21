@echo off
setlocal
cd /d "%~dp0"
where git >nul 2>&1 || (
  echo Git is required. Install Git for Windows and try again.
  pause
  exit /b 1
)
set "BRANCH="
for /f "delims=" %%B in ('git branch --show-current 2^>nul') do set "BRANCH=%%B"
if /i not "%BRANCH%"=="main" (
  echo Open the MangaKa Reader Git checkout on the main branch first.
  pause
  exit /b 1
)
echo Updating MangaKa Reader from origin/main...
git pull --ff-only origin main
if errorlevel 1 (
  echo Update failed. Resolve Git errors before rebuilding. No changes were forced.
  pause
  exit /b 1
)
echo Rebuilding desktop app...
call "%~dp0Build-MangaKa-Desktop.bat"
exit /b %errorlevel%
