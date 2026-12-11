@echo off
rem Handsong Space - the stand launcher: full screen, starts by itself, opens again after a crash.
rem Your key from Handsong: the letters after ?k= in your personal link, for example  set KEY=ABCD-EFGH-JKMN
set KEY=
:again
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --noerrdialogs --autoplay-policy=no-user-gesture-required --user-data-dir="%LOCALAPPDATA%\HandsongStand" --no-first-run "https://space.handsong.app/?autostart&k=%KEY%"
timeout /t 5
goto again
