@echo off
rem Handsong engine: the same 30-second demo in WASAPI exclusive mode (3 ms instead of 10 ms; other programs fall silent meanwhile).
cd /d "%~dp0"
if not exist target\release\hs-play.exe (echo The player is not built yet. & pause & exit /b 1)
target\release\hs-play.exe --demo --secs 30 --exclusive
pause
