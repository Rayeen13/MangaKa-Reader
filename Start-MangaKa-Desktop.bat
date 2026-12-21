@echo off
setlocal
cd /d "%~dp0"
set "MANGAKA_ROOT=%CD%"
if not exist "MangaKa-Reader.exe" (
  call Build-MangaKa-Desktop.bat
  if errorlevel 1 exit /b 1
)
start "" "%CD%\MangaKa-Reader.exe"
