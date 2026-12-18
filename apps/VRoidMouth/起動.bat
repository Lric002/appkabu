@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem AivisSpeech が動いていなければ起動して待つ
curl -s -o nul --max-time 2 http://127.0.0.1:10101/version
if errorlevel 1 (
  echo AivisSpeech を起動しています...
  if exist "%LOCALAPPDATA%\Programs\AivisSpeech\AivisSpeech.exe" start "" "%LOCALAPPDATA%\Programs\AivisSpeech\AivisSpeech.exe"
  if exist "%ProgramFiles%\AivisSpeech\AivisSpeech.exe" start "" "%ProgramFiles%\AivisSpeech\AivisSpeech.exe"
  for /l %%i in (1,1,90) do (
    curl -s -o nul --max-time 2 http://127.0.0.1:10101/version && goto ready
    timeout /t 1 >nul
  )
)
:ready
where py >nul 2>nul && (py serve.py & goto end)
python serve.py
:end
pause
