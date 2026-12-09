# Handsong Space — the operator's guide

For the person who sets up and looks after the stand at an event. Russian: `OPERATOR.ru.md`.

## What you need
- A computer with Google Chrome (Windows, macOS or ChromeOS). A laptop from the last 6–8 years is enough.
- A webcam: built in, or USB (720p or better). It stands at the screen, facing the players.
- A big screen (HDMI), at eye level. Speakers or the screen's own sound.
- Light on the players' hands **from the front**. No bright window or lamp behind them.
- Internet only for the first opening. After that the stand works without it.

## Setup (about 15 minutes)
1. Put the screen at eye level. Put the camera at the middle of the screen, above or below it, looking at the players.
2. Leave free floor in front: the player stands about 1–2 m from the camera, with both hands in view.
3. Turn off the computer's sleep, screen saver and notifications (see «The computer» below).
4. Open **https://space.handsong.app** in Chrome. Allow the camera when Chrome asks.
5. Press **Start the stand**. The screen now waits for a player.
6. Play it yourself: raise a hand, touch the thumb to each finger. Check the sound level.
7. Open the stand settings (below) and choose the room, the sound, the music level, the language and your logo.

## The stand settings (the operator's panel)
**Press and hold the top-left corner of the screen for 2 seconds** (a mouse button or a finger). Guests never see this panel.
Five tabs:
- **Stand** — **Look**: Beam (amber) or Gallery (white, quiet). **Background**: Room (the live room, the default) or Simple (a plain light,
  lighter for a slow computer; the room is still heard). **Room**: Forest or Rain. **Client logo** — **Choose a picture** (PNG with a
  transparent background, 800 px wide or more); it shows top-right, large while the stand waits, smaller in play; **Remove** takes it away;
  it stays on this computer. **Language**. **Quality**: Detailed, Standard or Light. **Full screen**.
- **Sound** — the instrument; **A new mood, sound and music for each player** (on: each new player gets the next of each, in a shuffled circle, never the same twice in a row; off: everything stays as you set it); **Mood**; **Music** (off or its three levels); **Music level** (while nobody
  is there it plays at about a third of it); **Room sounds**; **Music answers my notes**; **Notes stay in place**.
- **Guests** — **Demo play when nobody is there** (once a minute a drawn hand plays a short tune); **A short lesson for each player** (six
  steps over the first minute) and **Busy hours** (three steps); **Hands on screen** (fingertips or all points); **Show the full note field**.
- **Hands** — **Set up** the hand (once per camera), **Camera** (when there are two or more), **Hand travel**, **Effects sensitivity**,
  **Reset hand settings**.
- **Report** — today's players, minutes played, the longest play. **Save the report** puts a file into Downloads (open it in Excel or
  Google Sheets: one table by day, one by hour). **Clear the counts** — press twice — before a new event. Licences; Write to us.
- The panel closes by itself after a minute, or with **Done** / the Escape key.

## How the stand behaves
- Nobody there: the waiting screen — «Play music with your hands», three steps, a showing hand. Once a minute the demo plays.
- A hand comes: the screen clears and the person plays. Up to four hands play at once — two people side by side can play together; people
  far behind do not.
- The first hand in view plays the notes (left or right, either one); the same person's second hand shapes the sound, another person's hand plays notes too. The depth (moving the hand away from
  the screen) starts from each player's own nearest reach, so it works wherever they stand.
- No hand for 3 seconds: the waiting screen comes back. After 15 seconds the next person is a new player (new mood, sound and music, new lesson).
- Every 10 minutes with nobody there the words fade away for 20 seconds, and they drift a little all the time. This protects
  the screen from burn-in.
- Nothing leaves the computer: no picture, no sound, no data about people. The counts are numbers only.

## The computer
**Windows**
- Settings → System → Power: screen and sleep «Never» (when plugged in). Plug the charger in.
- Settings → System → Notifications: off (or «Do not disturb»). Settings → Windows Update: set active hours to the event hours.
- **The stand launcher** (full screen, starts by itself, opens again after a crash). Save this as `stand.bat` (a ready copy: `docs/space/stand.bat`):
  ```
  @echo off
  :again
  "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --noerrdialogs --autoplay-policy=no-user-gesture-required --user-data-dir="%LOCALAPPDATA%\HandsongStand" --no-first-run "https://space.handsong.app/?autostart"
  timeout /t 5
  goto again
  ```
  Double-click it. The first time, allow the camera in its window. To leave: Alt+F4 (the launcher opens it again after 5 s — close the
  black launcher window first).
- **Start with the computer:** press Win+R, type `shell:startup`, put `stand.bat` (or a shortcut to it) into that folder.
- With the launcher the stand **starts by itself**: no one needs to press Start after a restart or a power cut. `?autostart` asks for it, the
  flag `--autoplay-policy=no-user-gesture-required` lets this one browser window play sound without a press (its own profile, `HandsongStand`;
  your everyday Chrome is not changed). Without the launcher the start card waits for a press, as before.
- With the launcher the stand also **starts fresh once a night**: after about 20 hours of running, between 3 and 6 a.m., when nobody has
  played for 10 minutes, it reloads and starts again by itself (a few seconds). A stand that never has such an hour does it after 48 hours.
**macOS**
- System Settings → Lock Screen / Displays: never turn off; Battery: prevent sleep when plugged in. Focus: Do Not Disturb.
- Kiosk: `open -na "Google Chrome" --args --kiosk --autoplay-policy=no-user-gesture-required --user-data-dir="$HOME/HandsongStand" "https://space.handsong.app/?autostart"`;
  put it in an Automator app and add that to Login Items to start with the Mac.

⚠️ Opened another way (a plain browser, a bookmark), the stand waits: someone presses **Start the stand** once — browsers allow sound only
after a person's press.

## If something goes wrong
| What you see | What to do |
|---|---|
| Hands do nothing | Check the light (from the front), that the camera sees the player, that nothing covers it. Settings → Hands → Camera: the right camera. Reload the page (F5) and press Start. |
| The start card is back | The page reloaded. With the launcher (`stand.bat`) it starts by itself in a few seconds; otherwise press **Start the stand**. |
| No sound | The computer's and the speakers' volume; the panel's music level; press Start after a reload. |
| Someone behind plays | Only the nearest person plays; keep the queue 2 m behind the player. |
| The picture is slow or jerky | Settings → Stand → Quality: Standard or Light, or Background: Simple. Close other programs. |
| Wrong language | The panel → Language. |
| The panel does not open | Hold 2 seconds inside the very corner (top-left). With a mouse: press and hold the button. |
| The screen goes dark | The computer's sleep or screen saver — see «The computer». |
| The logo is small or blurred | A PNG with a transparent background, 800 px wide or more. |
| The camera light is off after a while | Reload the page; check the USB cable; another program may have taken the camera. |

## Before and after the event
- Before: open the page once with internet (it then works offline), set up, **Clear the counts**.
- Each evening: **Save the report**.
- After: **Save the report**; send the file to your client if they asked for it.
