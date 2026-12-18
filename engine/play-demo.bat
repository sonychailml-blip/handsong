@echo off
rem Handsong engine: plays a short demo through the speakers for 30 seconds (three timbres on one trigger + a bass).
rem With a MIDI keyboard connected: run it without --demo and play.
cd /d "%~dp0"
if not exist target\release\hs-play.exe (echo The player is not built yet. & pause & exit /b 1)
target\release\hs-play.exe --demo --secs 30
pause
