@echo off
rem Handsong Space - the stand launcher: full screen, starts by itself, opens again after a crash.
:again
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --noerrdialogs --autoplay-policy=no-user-gesture-required --user-data-dir="%LOCALAPPDATA%\HandsongStand" --no-first-run "https://space.handsong.app/?autostart"
timeout /t 5
goto again
