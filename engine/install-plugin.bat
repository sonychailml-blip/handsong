@echo off
rem Installs the test plugin for Ableton Live (VST3) into the system VST3 folder. Windows asks for permission: press Yes.
cd /d "%~dp0"
if not exist target\plugins\HandsongEngine.vst3 (echo The plugin is not built yet. & pause & exit /b 1)
powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File \"%~dp0install-plugin.ps1\"'"
if exist "C:\Program Files\Common Files\VST3\HandsongEngine.vst3" (echo Installed. In Ableton: Options - Preferences - Plug-ins - turn on "Use VST3 Plug-in System Folders" - Rescan. Then Plug-ins - Handsong - "Handsong Engine (test)".) else (echo Not installed.)
pause
