@echo off
rem Handsong Studio test window: the new engine behind our web page. Keys A-K play three timbres at once.
cd /d "%~dp0"
if not exist target\release\hs-studio.exe (echo The window is not built yet. & pause & exit /b 1)
start "" target\release\hs-studio.exe
