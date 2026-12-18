# Copies the test VST3 plugin into the system VST3 folder (run elevated by install-plugin.bat).
$src = Join-Path $PSScriptRoot 'target\plugins\HandsongEngine.vst3'
$dst = 'C:\Program Files\Common Files\VST3'
New-Item -ItemType Directory -Force $dst | Out-Null
Copy-Item -Recurse -Force $src $dst
